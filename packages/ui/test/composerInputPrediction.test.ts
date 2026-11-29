// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { INPUT_PREDICTION_MAX_DRAFT_CHARS } from "@quin/shared/quin-protocol-v4";
import {
  buildComposerInputPredictionParams,
  resolveComposerGhostText,
  resolveComposerInputPredictionDraft,
  resolveComposerInputPredictionRequestKey,
  shouldAdoptInputPredictionResult,
} from "@/v4/composer/composerInputPrediction.js";
import { resolveComposerGhostHintPosition } from "@/prompt-editor/ComposerGhostHint.js";

const context = { sessionId: "s-1", revision: 7, requestId: "prediction-1" };

describe("resolveComposerInputPredictionDraft", () => {
  it("空白草稿视为「预测下一条输入」，不传 draft", () => {
    expect(resolveComposerInputPredictionDraft("")).toBeUndefined();
    expect(resolveComposerInputPredictionDraft("   \n\t")).toBeUndefined();
  });

  it("保留原始草稿（续写可能依赖首尾空白）", () => {
    expect(resolveComposerInputPredictionDraft(" 跑一遍")).toBe(" 跑一遍");
  });

  it("超长草稿在手机侧先截断，避免服务端整包拒绝", () => {
    const long = "a".repeat(INPUT_PREDICTION_MAX_DRAFT_CHARS + 100);
    expect(resolveComposerInputPredictionDraft(long)).toHaveLength(INPUT_PREDICTION_MAX_DRAFT_CHARS);
  });
});

describe("shouldAdoptInputPredictionResult", () => {
  const showResult = {
    decision: "show" as const,
    candidates: [{ text: " 再跑一次", confidence: 0.9 }],
    topConfidence: 0.9,
    requestId: "prediction-1",
  };

  it("show 且 requestId / revision 都还是最新时采纳", () => {
    expect(
      shouldAdoptInputPredictionResult(showResult, { ...context, currentRevision: context.revision }),
    ).toBe(true);
  });

  it("非 show 决策一律不采纳", () => {
    for (const decision of [
      "suppress_below_threshold",
      "suppress_no_context",
      "unavailable",
      "cancelled",
    ] as const) {
      expect(
        shouldAdoptInputPredictionResult(
          { ...showResult, decision, candidates: [] },
          { ...context, currentRevision: context.revision },
        ),
      ).toBe(false);
    }
  });

  it("requestId 过期（更晚的请求已发出）时丢弃", () => {
    expect(
      shouldAdoptInputPredictionResult(
        { ...showResult, requestId: "prediction-0" },
        { ...context, currentRevision: context.revision },
      ),
    ).toBe(false);
  });

  it("本地 revision 已前进时丢弃", () => {
    expect(shouldAdoptInputPredictionResult(showResult, { ...context, currentRevision: 8 })).toBe(
      false,
    );
  });

  it("没有候选的 show 不采纳", () => {
    expect(
      shouldAdoptInputPredictionResult(
        { ...showResult, candidates: [] },
        { ...context, currentRevision: context.revision },
      ),
    ).toBe(false);
  });
});

describe("resolveComposerGhostText", () => {
  it("只取 top 候选，且不 trim（英文续写可以以空格开头）", () => {
    expect(
      resolveComposerGhostText({
        decision: "show",
        candidates: [
          { text: " running the tests", confidence: 0.9 },
          { text: " again", confidence: 0.4 },
        ],
        topConfidence: 0.9,
      }),
    ).toBe(" running the tests");
  });

  it("没有候选时返回 null", () => {
    expect(
      resolveComposerGhostText({ decision: "suppress_no_context", candidates: [], topConfidence: 0 }),
    ).toBeNull();
  });
});

describe("buildComposerInputPredictionParams", () => {
  it("草稿为空时省略 draft 字段（服务端按缺省处理）", () => {
    expect(buildComposerInputPredictionParams(context, undefined)).toEqual({
      sessionId: "s-1",
      revision: 7,
      requestId: "prediction-1",
    });
  });

  it("草稿非空时原样带上 draft", () => {
    expect(buildComposerInputPredictionParams(context, " 跑")).toEqual({
      sessionId: "s-1",
      revision: 7,
      requestId: "prediction-1",
      draft: " 跑",
    });
  });
});

describe("resolveComposerInputPredictionRequestKey", () => {
  it("会话、revision、草稿任一不同即视为不同请求", () => {
    const base = resolveComposerInputPredictionRequestKey("s-1", 1, "a");
    expect(resolveComposerInputPredictionRequestKey("s-2", 1, "a")).not.toBe(base);
    expect(resolveComposerInputPredictionRequestKey("s-1", 2, "a")).not.toBe(base);
    expect(resolveComposerInputPredictionRequestKey("s-1", 1, "b")).not.toBe(base);
    expect(resolveComposerInputPredictionRequestKey("s-1", 1, undefined)).not.toBe(base);
  });
});

describe("resolveComposerGhostHintPosition", () => {
  it("量不出 caret 时退回编辑区左上角（无布局环境下不抛错）", () => {
    const root = document.createElement("div");
    document.body.appendChild(root);
    expect(resolveComposerGhostHintPosition(root)).toEqual({
      left: root.offsetLeft,
      top: root.offsetTop,
    });
    root.remove();
  });
});
