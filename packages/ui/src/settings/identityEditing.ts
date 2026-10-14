import type {
  IdentityFilePatch,
  IdentitySoulPatch,
  IdentityUserPatch,
  IdentityView,
} from "@quin/services";
import type { EffectiveBehavior, IdentitySnapshot } from "@quin/services";

/**
 * 「称呼与身份」设置页的草稿与补丁换算（PRD-Quin-Work.md FR-19.8 / 19.24 / 19.25）。
 *
 * 抽成纯函数有两个理由，都不是为了好看：
 *
 * 1. **可测**：设置页的组件测试要渲染整页设置才能真正跑起来，而这里要守的规则
 *    （「空输入 = 清掉这一项，不是写一个空字符串」「没改的字段不发补丁」）全是纯逻辑；
 * 2. **单一真相**：界面显示的"当前生效值"与保存时的换算必须基于同一份 view，
 *    否则会出现"界面看着是 A、存下去是 B"这种最难查的错。
 */

export interface IdentityDraft {
  assistantName: string;
  userAddress: string;
  soulName: string;
  soulPrompt: string;
  relationship: string;
  addressStyle: string;
}

export const EMPTY_IDENTITY_DRAFT: IdentityDraft = {
  addressStyle: "",
  assistantName: "",
  relationship: "",
  soulName: "",
  soulPrompt: "",
  userAddress: "",
};

/**
 * 从视图取草稿。
 *
 * 注意取的是**文件里的值**（`view.files`）而不是解析后的生效值：
 * 设置页写回去的是文件，如果拿生效值（可能来自设置页覆盖）填进输入框，
 * 用户一按保存就把别的来源的值抄进了文件。
 */
export function draftFromIdentityView(view: IdentityView | undefined): IdentityDraft {
  if (!view) return EMPTY_IDENTITY_DRAFT;
  const snapshot = view.snapshot;
  return {
    addressStyle: snapshot.addressStyle ?? "",
    assistantName: snapshot.assistantNameSource === "file" ? snapshot.assistantName : "",
    relationship: snapshot.relationship?.id ?? "",
    soulName: snapshot.soul?.name ?? "",
    soulPrompt: snapshot.soul?.prompt ?? "",
    userAddress: snapshot.userAddressSource === "file" ? (snapshot.userAddress ?? "") : "",
  };
}

export function isIdentityDraftDirty(
  draft: IdentityDraft,
  view: IdentityView | undefined,
): boolean {
  const baseline = draftFromIdentityView(view);
  return (
    draft.assistantName.trim() !== baseline.assistantName.trim() ||
    draft.userAddress.trim() !== baseline.userAddress.trim() ||
    draft.soulName.trim() !== baseline.soulName.trim() ||
    draft.soulPrompt.trim() !== baseline.soulPrompt.trim() ||
    draft.relationship !== baseline.relationship ||
    draft.addressStyle !== baseline.addressStyle
  );
}

export interface IdentityPatches {
  identity?: IdentityFilePatch;
  soul?: IdentitySoulPatch;
  user?: IdentityUserPatch;
}

/**
 * 把草稿换算成三个文件的补丁。
 *
 * 两条规则：
 * - **只发改过的字段**：`undefined` 在服务层表示"保持原样"，
 *   把整份草稿都发过去会把用户同时在编辑器里改的内容覆盖掉；
 * - **清空 = null**：输入框清空要表达"这一项不要了"（删键），
 *   而不是写一个空字符串进 frontmatter——空字符串会被解析成"配置了一个空名字"。
 */
export function identityPatchesFromDraft(
  draft: IdentityDraft,
  view: IdentityView | undefined,
): IdentityPatches {
  const baseline = draftFromIdentityView(view);
  const patches: IdentityPatches = {};

  const assistantName = draft.assistantName.trim();
  if (assistantName !== baseline.assistantName.trim()) {
    patches.identity = { assistantName: assistantName.length === 0 ? null : assistantName };
  }

  const soulName = draft.soulName.trim();
  const soulPrompt = draft.soulPrompt.trim();
  const soulPatch: IdentitySoulPatch = {};
  if (soulName !== baseline.soulName.trim()) {
    soulPatch.name = soulName.length === 0 ? null : soulName;
  }
  if (soulPrompt !== baseline.soulPrompt.trim()) {
    soulPatch.prompt = soulPrompt.length === 0 ? null : draft.soulPrompt;
  }
  if (Object.keys(soulPatch).length > 0) patches.soul = soulPatch;

  const userAddress = draft.userAddress.trim();
  const userPatch: IdentityUserPatch = {};
  if (userAddress !== baseline.userAddress.trim()) {
    userPatch.address = userAddress.length === 0 ? null : userAddress;
  }
  if (draft.relationship !== baseline.relationship) {
    userPatch.relationship = draft.relationship.length === 0 ? null : draft.relationship;
  }
  if (draft.addressStyle !== baseline.addressStyle) {
    userPatch.addressStyle = draft.addressStyle.length === 0 ? null : draft.addressStyle;
  }
  if (Object.keys(userPatch).length > 0) patches.user = userPatch;

  return patches;
}

export function hasIdentityPatches(patches: IdentityPatches): boolean {
  return patches.identity !== undefined || patches.soul !== undefined || patches.user !== undefined;
}

/** 行为策略的可见行（FR-19.24）：生效值、被钳制的、被丢弃的，三样都要能看见。 */
export interface BehaviorVisibility {
  readonly effective: readonly { readonly knob: string; readonly value: string }[];
  readonly clamped: readonly {
    readonly knob: string;
    readonly from: string;
    readonly to: string;
  }[];
  readonly dropped: readonly {
    readonly knob: string;
    readonly reason: string;
    readonly detail: string;
  }[];
}

const BEHAVIOR_KNOB_KEYS = [
  "proactiveness",
  "verbosity",
  "askBeforeNonDestructiveEdit",
  "autoRunTests",
  "planFirst",
  "optionsCount",
  "languageStyle",
  "preferredToolOrder",
] as const satisfies readonly (keyof EffectiveBehavior)[];

export function buildBehaviorVisibility(
  snapshot: IdentitySnapshot | undefined,
): BehaviorVisibility {
  if (!snapshot) return { clamped: [], dropped: [], effective: [] };
  const behavior = snapshot.behavior;
  const effective: { knob: string; value: string }[] = [];
  for (const knob of BEHAVIOR_KNOB_KEYS) {
    const value = behavior[knob];
    if (value === undefined) continue;
    effective.push({ knob, value: Array.isArray(value) ? value.join(" → ") : String(value) });
  }
  return {
    clamped: snapshot.behaviorClamped.map((entry) => ({
      from: entry.from,
      knob: entry.key,
      to: entry.to,
    })),
    dropped: snapshot.behaviorDropped.map((entry) => ({
      detail: entry.detail,
      knob: entry.key,
      reason: entry.reason,
    })),
    effective,
  };
}

/** 「当前生效」的来源说明：默认 / 来自身份文件 / 来自设置页（FR-19.25 的可见性）。 */
export function describeIdentitySource(source: "setting" | "file" | "default" | "unset"): string {
  switch (source) {
    case "setting":
      return "setting";
    case "file":
      return "file";
    case "default":
      return "default";
    default:
      return "unset";
  }
}

/**
 * 选择器的当前值（FR-19.18）。
 *
 * 失效的引用（插件被卸载 / 改过名字）**不能**让选择器卡在一个不存在的选项上：
 * 那样用户既看不到当前状态、也回不到「跟随身份文件」——实测踩到过。
 * 这里返回空值（= 跟随身份文件）并带上 `dangling` 供界面提示。
 */
export function resolveOutputStyleSelection(input: {
  readonly ref: string | undefined;
  readonly options: readonly { readonly id: string }[];
}): { readonly value: string; readonly dangling: boolean } {
  const ref = input.ref?.trim() ?? "";
  if (ref.length === 0) return { value: "", dangling: false };
  const known = input.options.some((option) => option.id === ref);
  return known ? { value: ref, dangling: false } : { value: "", dangling: true };
}
