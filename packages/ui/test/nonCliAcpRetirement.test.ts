import assert from "node:assert/strict";
import test from "node:test";
import {
  appSettingsSchema,
  appSettingsPatchSchema,
} from "../../shared/src/validationAppSettings.js";
import { quinTaskMetaSchema } from "../../shared/src/validation.js";
import { readAskUserQuestionAnswers } from "../src/lib/askUserQuestion.js";
import {
  getAgentPrimaryText,
  getAgentKindLabel,
} from "../src/ToolCallBlocks/renderers/agentHelpers.js";
import { getToolCallErrorText } from "../src/lib/toolError.js";
import { resolveToolCallIdentity } from "../src/lib/toolIdentity.js";
import { extractStructuredDiff } from "../src/lib/toolDiffPreview.js";

/**
 * 「非 CLI Agent 退役」后的边界：历史 transcript / 旧 settings 里残留的三方 Agent 身份
 * 必须被**静默归一**成当前唯一的 Quin Work Agent，而不是让整帧解析失败或把旧身份带进 UI。
 */

const meta = {
  taskId: "session-example",
  traceId: "trace-example",
  title: "Example",
  workspacePath: "/example/workspace",
  createdAt: 1,
  updatedAt: 2,
  mode: "build",
  provider: "glm",
};

test("历史 provider 值照常解析，但一律归一成当前 Agent 身份", () => {
  assert.equal(quinTaskMetaSchema.parse(meta).provider, "glm");
  for (const provider of ["claude", "codex", "gemini", "opencode"]) {
    const parsed = quinTaskMetaSchema.safeParse({ ...meta, provider });
    assert.equal(parsed.success, true, `${provider} 作为历史值必须可解析`);
    assert.equal(
      parsed.success ? parsed.data.provider : null,
      "glm",
      `${provider} 解析后要归一成 glm，不能把旧身份带进 UI`,
    );
  }
  // 白名单之外的值仍然拒绝，归一不是「什么都收」。
  assert.equal(quinTaskMetaSchema.safeParse({ ...meta, provider: "unknown-cli" }).success, false);
});

test("旧的 Agent 设置被归一而不是整份丢弃，用户偏好照常保留", () => {
  const settings = {
    enabledBuiltinAgentCliProviders: ["claude", "codex"],
    localePreference: "en-US",
  };
  for (const schema of [appSettingsSchema, appSettingsPatchSchema]) {
    const parsed = schema.parse(settings);
    assert.equal(parsed.localePreference, "en-US");
    assert.deepEqual(
      parsed.enabledBuiltinAgentCliProviders,
      ["glm"],
      "历史列表归一成唯一的 Quin Work Agent，而不是让整个 settings 解析失败",
    );
  }
});

test("回答结果以结构化字段为准，同时兼容历史 `\"问题\"=\"答案\"` 文本", () => {
  const input = { question: "Choose", options: [{ label: "One" }, { label: "Two" }] };
  assert.deepEqual(
    readAskUserQuestionAnswers({ input, output: { type: "answered", selected: "One" } }),
    { Choose: "One" },
  );
  assert.deepEqual(
    readAskUserQuestionAnswers({ input, output: { type: "answered_custom", text: "Custom" } }),
    { Choose: "Custom" },
  );
  assert.deepEqual(readAskUserQuestionAnswers({ output: { answers: { Choose: "Two" } } }), {
    Choose: "Two",
  });
  // 历史 snapshot 覆盖实时态后，旧 transcript 里只剩 `"问题"="答案"` 文本；不兼容就会让
  // 旧会话的问答卡片变空，所以这条兼容必须留着。
  for (const output of ['"Choose"="One"', { content: [{ text: '"Choose"="One"' }] }]) {
    assert.deepEqual(readAskUserQuestionAnswers({ input, output }), { Choose: "One" });
    assert.deepEqual(readAskUserQuestionAnswers({ input, raw: { output } }), { Choose: "One" });
    assert.deepEqual(readAskUserQuestionAnswers({ input, raw: { rawOutput: output } }), {
      Choose: "One",
    });
  }
});

test("子代理卡优先展示昵称，再退回描述", () => {
  const tool = {
    id: "tool-example",
    kind: "Agent",
    title: "Agent",
    status: "completed" as const,
    input: { subagent_type: "researcher", description: "Inspect sources" },
    raw: { nickname: "retired nickname" },
  };
  // 昵称只保留在历史 transcript 里；有昵称时主文本与种类标签都用它，缺省才退回描述/子代理类型。
  assert.equal(getAgentPrimaryText(tool, "Agent"), "retired nickname");
  assert.equal(getAgentKindLabel(tool, "Agent"), "retired nickname");
  const withoutNickname = { ...tool, raw: {} };
  assert.equal(getAgentPrimaryText(withoutNickname, "Agent"), "Inspect sources");
  assert.equal(getAgentKindLabel(withoutNickname, "Agent"), "researcher");
  assert.equal(resolveToolCallIdentity({ toolName: "Task" }).family, "agent");
  // spawn_agent 是当前支持的子代理入口之一，按 agent 家族渲染（不再是退役身份的 unknown）。
  assert.equal(resolveToolCallIdentity({ kind: "spawn_agent" }).family, "agent");
});

test("工具错误文本保留 raw 状态失败时的原始输出作为兜底", () => {
  assert.equal(
    getToolCallErrorText({ status: "failed", error: "Permission denied" }),
    "Permission denied",
  );
  assert.equal(
    getToolCallErrorText({
      status: "failed",
      output: "<tool_use_error>Invalid input</tool_use_error>",
    }),
    "Invalid input",
  );
  // Write/Edit 失败时错误可能被包在 rawOutput 里，而顶层 status 仍是 completed；
  // 这条兜底就是为了不让卡片丢掉真正的失败原因。
  assert.equal(
    getToolCallErrorText({
      status: "completed",
      raw: { status: "failed", rawOutput: "legacy error" },
    }),
    "legacy error",
  );
  assert.equal(getToolCallErrorText({ status: "completed" }), undefined);
});

test("generic structured diffs still accept current tool content", () => {
  const diff = { type: "diff", path: "/example/file.ts", oldText: "before", newText: "after" };
  assert.deepEqual(extractStructuredDiff({ content: [diff] }), {
    path: diff.path,
    oldText: diff.oldText,
    newText: diff.newText,
  });
});
