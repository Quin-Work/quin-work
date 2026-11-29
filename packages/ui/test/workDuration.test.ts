/**
 * 时长文案：完成耗时（`formatWorkDuration`）与运行中耗时（`formatRunningWorkDuration`）必须一字不差地
 * 复用同一套单位与分隔规则，否则同一段时长在轮头与完成卡里会写成两种样子。
 *
 * 运行中耗时单独覆盖的关键点：**按已完整经过的秒向下取整**——过去用十分之一秒会让同一秒内文字跳动，
 * 还会出现「1 分 60.0 秒」这种取整越界。
 */

import { describe, expect, it } from "vitest";
import {
  formatRunningWorkDuration,
  formatWorkDuration,
  workDurationUnitSeparator,
} from "@/lib/workDuration.js";

const ZH_UNITS: Record<string, string> = {
  "chat.history.duration.day": "天",
  "chat.history.duration.hour": "时",
  "chat.history.duration.minute": "分",
  "chat.history.duration.second": "秒",
};

const EN_UNITS: Record<string, string> = {
  "chat.history.duration.day": "d",
  "chat.history.duration.hour": "h",
  "chat.history.duration.minute": "m",
  "chat.history.duration.second": "s",
};

const zh = (descriptor: { id: string }) => ZH_UNITS[descriptor.id] ?? descriptor.id;
const en = (descriptor: { id: string }) => EN_UNITS[descriptor.id] ?? descriptor.id;

describe("workDurationUnitSeparator", () => {
  it("中文单位前留空格，英文缩写紧贴数字", () => {
    expect(workDurationUnitSeparator("zh-CN")).toBe(" ");
    expect(workDurationUnitSeparator("en-US")).toBe("");
  });
});

describe("formatRunningWorkDuration", () => {
  it("按完整经过的秒向下取整，不出现小数", () => {
    expect(formatRunningWorkDuration(0, zh, "zh-CN")).toBe("0 秒");
    expect(formatRunningWorkDuration(999, zh, "zh-CN")).toBe("0 秒");
    expect(formatRunningWorkDuration(1_999, zh, "zh-CN")).toBe("1 秒");
  });

  it("有分钟时同时写分与秒，有小时时写时分秒", () => {
    expect(formatRunningWorkDuration(61_000, zh, "zh-CN")).toBe("1 分 1 秒");
    expect(formatRunningWorkDuration(3_600_000, zh, "zh-CN")).toBe("1 时 0 分 0 秒");
  });

  it("英文单位紧贴数字", () => {
    expect(formatRunningWorkDuration(61_000, en, "en-US")).toBe("1m 1s");
  });

  it("负数按 0 处理，不会出现负时长", () => {
    expect(formatRunningWorkDuration(-5_000, zh, "zh-CN")).toBe("0 秒");
  });
});

describe("formatWorkDuration", () => {
  it("未定义时返回 null，秒向最近取整且至少 1 秒", () => {
    expect(formatWorkDuration(undefined, zh, "zh-CN")).toBeNull();
    expect(formatWorkDuration(400, zh, "zh-CN")).toBe("1 秒");
  });

  it("最多两段，且不写零值段", () => {
    expect(formatWorkDuration(3_600_000 + 60_000, zh, "zh-CN")).toBe("1 时 1 分");
  });
});
