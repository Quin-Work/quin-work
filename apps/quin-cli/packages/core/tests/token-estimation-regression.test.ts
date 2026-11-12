import { describe, expect, it } from "vitest";
import { ESTIMATED_TOKEN_CHAR_DIVISOR } from "@quin/shared";
import { estimateMessageTokens, shouldAutoCompact } from "../src/compact/index.js";
import { estimateTokens } from "../src/context/utils.js";
import { buildPostCompactReadStateReminderEntries } from "../src/runtime/helpers/compact-post-reminders.js";
import { createReadFileStatePathKey } from "../src/tool/read-file-state.js";
import type { ReadFileStateMap } from "../src/tool/types.js";

describe("token estimation regression", () => {
  it("uses the shared three-character divisor for text and model messages", () => {
    const text = "x".repeat(10);

    expect(ESTIMATED_TOKEN_CHAR_DIVISOR).toBe(3);
    expect(estimateTokens(text)).toBe(4);
    // 口径切换：estimateMessageTokens 改用 Kimi 口径（ASCII 4:1），10 个 ASCII 字符 = ceil(10/4) = 3。
    expect(estimateMessageTokens([{ role: "user", content: text }])).toBe(3);
  });

  it("counts each tool call name and serialized input without counting its id", () => {
    const content = "assistant text";
    const toolCalls = [
      {
        id: "tool-id-must-not-be-counted-" + "x".repeat(120),
        name: "Read",
        input: {
          file_path: "/tmp/" + "nested/".repeat(12) + "large-input.txt",
          limit: 2_000,
        },
      },
      {
        id: "undefined-input",
        name: "Bash",
        input: undefined,
      },
    ];
    // 口径切换：Kimi 口径（ASCII 4:1）下 content 与每个 toolCall 分段估算后再求和。
    const estimatedTokens =
      Math.ceil(content.length / 4) +
      toolCalls.reduce(
        (total, toolCall) =>
          total + Math.ceil((toolCall.name + JSON.stringify(toolCall.input ?? {})).length / 4),
        0,
      );

    expect(
      estimateMessageTokens([
        {
          role: "assistant",
          content,
          toolCalls,
        },
      ]),
    ).toBe(estimatedTokens);
  });

  it("falls back to an empty object for non-JSON-safe tool call inputs", () => {
    const circularInput: Record<string, unknown> = {};
    circularInput.self = circularInput;
    const toolCalls = [
      { id: "bigint-input", name: "BigIntTool", input: 1n },
      { id: "circular-input", name: "CircularTool", input: circularInput },
    ];
    // 口径切换：Kimi 口径（ASCII 4:1）下每个 toolCall 分段估算后再求和。
    const estimatedTokens = toolCalls.reduce(
      (total, toolCall) => total + Math.ceil(`${toolCall.name}{}`.length / 4),
      0,
    );

    expect(
      estimateMessageTokens([
        {
          role: "assistant",
          content: "",
          toolCalls,
        },
      ]),
    ).toBe(estimatedTokens);
  });

  it("uses tool call inputs in local auto-compact decisions", () => {
    const toolCall = {
      name: "Bash",
      // 口径切换：Kimi 口径（ASCII 4:1）下 300 字符不再越过旧阈值，加长到 400；
      // 阈值口径切换（Kimi 双条件）：85% 线变为 floor(199 * 0.85) = 169，再加长到 800 以保留触发意图。
      input: { command: "x".repeat(800) },
    };
    const messages = [
      { role: "user", content: "old context" },
      { role: "assistant", content: "", toolCalls: [toolCall] },
    ];
    // 口径切换：Kimi 口径（ASCII 4:1）分段估算，ceil(11/4) + ceil(818/4) = 3 + 205 = 208 ≥ 阈值 169。
    const estimatedTokenCount =
      Math.ceil(messages[0]!.content.length / 4) +
      Math.ceil(
        (toolCall.name + JSON.stringify(toolCall.input)).length / 4,
      );

    expect(
      shouldAutoCompact({
        config: {
          bufferTokens: 100,
          contextWindow: 200,
          maxOutputTokens: 1,
        },
        messages,
      }),
    ).toMatchObject({
      estimatedTokenCount,
      reason: "above_threshold",
      shouldCompact: true,
      tokenCount: estimatedTokenCount,
      tokenSource: "estimate",
    });
  });

  it("uses the shared divisor when deciding whether to inline post-compact read content", () => {
    const filePath = "/tmp/quin-compact-three-char-divisor.txt";
    const content = "x".repeat(31);
    const readFileState: ReadFileStateMap = new Map();
    // 现行契约按文件路径一条记录（src/tool/read-file-state.ts:11-19），不再带 offset/limit。
    readFileState.set(createReadFileStatePathKey(filePath), {
      content,
      isPartialView: false,
      path: filePath,
      readAt: new Date(5_000),
    });

    const reminderText = JSON.stringify(
      buildPostCompactReadStateReminderEntries({
        maxFileApproxTokens: 10,
        readFileState,
      }),
    );

    expect(reminderText).toContain(`Note: ${filePath} was read before`);
    expect(reminderText).not.toContain(content);
  });
});
