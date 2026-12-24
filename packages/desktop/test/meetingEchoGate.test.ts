import { describe, expect, it } from "vitest";
import {
  ECHO_MIN_CHARS,
  ECHO_SIMILARITY_THRESHOLD,
  ECHO_TIME_WINDOW_MS,
  findRecentEcho,
  isEchoDuplicate,
} from "../src/main/meeting/meetingEchoGate.js";

describe("回声门 meetingEchoGate", () => {
  it("常量阈值正确", () => {
    expect(ECHO_SIMILARITY_THRESHOLD).toBe(0.6);
    expect(ECHO_TIME_WINDOW_MS).toBe(15_000);
    expect(ECHO_MIN_CHARS).toBe(4);
  });

  it("同一句话仅标点不同视为回声", () => {
    expect(isEchoDuplicate("今天下午三点开会", "今天下午三点开会！")).toBe(true);
  });

  it("过短句不判重，避免误杀应答", () => {
    expect(isEchoDuplicate("好的", "好的")).toBe(false);
  });

  it("内容完全不同的句子不是回声", () => {
    expect(isEchoDuplicate("今天下午三点开会", "请把项目进度发我一下")).toBe(false);
  });

  it("忽略大小写与空白差异", () => {
    expect(isEchoDuplicate("Hello World 测试", "hello world 测试。")).toBe(true);
  });

  it("时间窗内命中近期回声则判重", () => {
    const recent = [{ text: "今天下午三点开会", startMs: 10_000 }];
    expect(findRecentEcho("今天下午三点开会！", recent, 12_000)).toBe(true);
  });

  it("超出 15 秒时间窗不判重", () => {
    const recent = [{ text: "今天下午三点开会", startMs: 10_000 }];
    expect(findRecentEcho("今天下午三点开会！", recent, 26_000)).toBe(false);
  });

  it("时间窗内但文本不同不判重", () => {
    const recent = [{ text: "今天下午三点开会", startMs: 10_000 }];
    expect(findRecentEcho("请把项目进度发我一下", recent, 12_000)).toBe(false);
  });

  it("近期列表为空不判重", () => {
    expect(findRecentEcho("今天下午三点开会", [], 0)).toBe(false);
  });
});
