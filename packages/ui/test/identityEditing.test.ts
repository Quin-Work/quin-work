import assert from "node:assert/strict";
import test from "node:test";
import type { IdentitySnapshot, IdentityView } from "@quin/services";
import {
  buildBehaviorVisibility,
  draftFromIdentityView,
  EMPTY_IDENTITY_DRAFT,
  hasIdentityPatches,
  identityPatchesFromDraft,
  isIdentityDraftDirty,
  resolveOutputStyleSelection,
} from "../src/settings/identityEditing.js";

/**
 * 「称呼与身份」设置页的纯逻辑（PRD-Quin-Work.md FR-19.8 / 19.25）。
 *
 * 组件测试要渲染整页设置才能跑起来，而这里要守的规则全是纯换算，
 * 所以单独测它们——尤其是「清空 = 删键，不是写空字符串」这条：
 * 写进去一个空字符串，解析回来会变成"配置了一个空名字"，比没配更糟。
 */

function snapshot(overrides: Partial<IdentitySnapshot> = {}): IdentitySnapshot {
  return {
    allowAssistantToAddressUser: true,
    assistantName: "小囊",
    assistantNameSource: "default",
    autonomySource: "unset",
    behavior: {
      autoRunTestsBypassesSandbox: false,
      destructiveStillRequiresApproval: true,
      planModeStillReadOnly: true,
    },
    behaviorClamped: [],
    behaviorDropped: [],
    persona: { assistantName: "小囊" },
    scanHits: [],
    userAddressSource: "unset",
    warnings: [],
    ...overrides,
  };
}

function view(overrides: Partial<IdentitySnapshot> = {}): IdentityView {
  return {
    directory: "/data/identity",
    files: { identity: null, soul: null, user: null },
    snapshot: snapshot(overrides),
  };
}

test("空视图给空草稿，不编造任何默认值", () => {
  assert.deepEqual(draftFromIdentityView(undefined), EMPTY_IDENTITY_DRAFT);
  assert.deepEqual(draftFromIdentityView(view()), EMPTY_IDENTITY_DRAFT);
});

test("草稿取的是文件里的值，不把设置页覆盖值抄进文件", () => {
  const fromFile = draftFromIdentityView(
    view({
      assistantName: "文件名字",
      assistantNameSource: "file",
      userAddress: "文件称呼",
      userAddressSource: "file",
      relationship: {
        addressStyle: "casual",
        guidance: "…",
        id: "colleague",
        label: "同事",
        tone: "neutral",
      },
      soul: { name: "深夜模式", prompt: "少寒暄。" },
      addressStyle: "casual",
    }),
  );
  assert.equal(fromFile.assistantName, "文件名字");
  assert.equal(fromFile.userAddress, "文件称呼");
  assert.equal(fromFile.soulName, "深夜模式");
  assert.equal(fromFile.soulPrompt, "少寒暄。");
  assert.equal(fromFile.relationship, "colleague");
  assert.equal(fromFile.addressStyle, "casual");

  // 名字来自设置页时，输入框是空的——把覆盖值填进去会让用户一保存就把设置页的值写进文件。
  const overridden = draftFromIdentityView(
    view({ assistantName: "设置名字", assistantNameSource: "setting" }),
  );
  assert.equal(overridden.assistantName, "");
});

test("脏检查：什么都没改就是干净的", () => {
  const target = view({ assistantName: "文件名字", assistantNameSource: "file" });
  const draft = draftFromIdentityView(target);

  assert.equal(isIdentityDraftDirty(draft, target), false);
  assert.equal(identityPatchesFromDraft(draft, target).identity, undefined);
  assert.equal(hasIdentityPatches(identityPatchesFromDraft(draft, target)), false);

  assert.equal(isIdentityDraftDirty({ ...draft, assistantName: "改过了" }, target), true);
});

test("只给改过的字段发补丁（没改的字段不能被顺手重写）", () => {
  const target = view({ assistantName: "文件名字", assistantNameSource: "file" });
  const patches = identityPatchesFromDraft(
    { ...draftFromIdentityView(target), soulPrompt: "新的人设正文" },
    target,
  );

  assert.equal(patches.identity, undefined);
  assert.deepEqual(patches.soul, { prompt: "新的人设正文" });
  assert.equal(patches.user, undefined);
});

test("清空输入框表达的是删键（null），不是写空字符串", () => {
  const target = view({
    assistantName: "文件名字",
    assistantNameSource: "file",
    userAddress: "老板",
    userAddressSource: "file",
    soul: { name: "深夜模式", prompt: "少寒暄。" },
    addressStyle: "casual",
    relationship: {
      addressStyle: "casual",
      guidance: "…",
      id: "colleague",
      label: "同事",
      tone: "neutral",
    },
  });
  const patches = identityPatchesFromDraft(
    {
      addressStyle: "",
      assistantName: "   ",
      relationship: "",
      soulName: "",
      soulPrompt: "   ",
      userAddress: "",
    },
    target,
  );

  assert.deepEqual(patches.identity, { assistantName: null });
  assert.deepEqual(patches.soul, { name: null, prompt: null });
  assert.deepEqual(patches.user, { address: null, addressStyle: null, relationship: null });
});

test("人设正文保留用户输入的原文（只有比较时才去空白）", () => {
  const target = view({ soul: { name: "默认", prompt: "旧正文" } });
  const draft = { ...draftFromIdentityView(target), soulPrompt: "  第一行\n第二行  " };
  const patches = identityPatchesFromDraft(draft, target);

  assert.equal(patches.soul?.prompt, "  第一行\n第二行  ");
});

test("行为可见性：生效值、钳制、丢弃三样都能列出来", () => {
  const visibility = buildBehaviorVisibility(
    snapshot({
      behavior: {
        autoRunTestsBypassesSandbox: false,
        destructiveStillRequiresApproval: true,
        optionsCount: 5,
        planModeStillReadOnly: true,
        preferredToolOrder: ["Grep", "Read"],
        verbosity: "terse",
      },
      behaviorClamped: [{ from: "99", key: "optionsCount", to: "5" }],
      behaviorDropped: [
        { detail: "「sandbox」属于不可变更项。", key: "sandbox", reason: "hard_bottom_line" },
      ],
    }),
  );

  assert.deepEqual(visibility.effective, [
    { knob: "verbosity", value: "terse" },
    { knob: "optionsCount", value: "5" },
    { knob: "preferredToolOrder", value: "Grep → Read" },
  ]);
  assert.deepEqual(visibility.clamped, [{ from: "99", knob: "optionsCount", to: "5" }]);
  assert.equal(visibility.dropped[0]?.reason, "hard_bottom_line");
});

test("行为可见性：没有 behavior 时三样都是空的（界面据此显示空态）", () => {
  assert.deepEqual(buildBehaviorVisibility(snapshot()), {
    clamped: [],
    dropped: [],
    effective: [],
  });
  assert.deepEqual(buildBehaviorVisibility(undefined), { clamped: [], dropped: [], effective: [] });
});

test("插件人设选择：失效的引用不卡住选择器，并如实标记", () => {
  const options = [{ id: "demo@inline:深夜专注" }, { id: "demo@inline:评审者" }];

  assert.deepEqual(resolveOutputStyleSelection({ ref: undefined, options }), {
    value: "",
    dangling: false,
  });
  assert.deepEqual(resolveOutputStyleSelection({ ref: "  ", options }), {
    value: "",
    dangling: false,
  });
  assert.deepEqual(resolveOutputStyleSelection({ ref: "demo@inline:评审者", options }), {
    value: "demo@inline:评审者",
    dangling: false,
  });
  // 插件被卸载 / 改名：回到「跟随身份文件」，但不能假装用户没选过。
  assert.deepEqual(resolveOutputStyleSelection({ ref: "gone@inline:深夜专注", options }), {
    value: "",
    dangling: true,
  });
});
