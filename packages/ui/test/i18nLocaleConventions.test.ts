import { describe, expect, it } from "vitest";
import { resolveHourDigits } from "@/v4/messageTimeLabel.js";
import { resolveTaskTimelineGroupKey } from "@/lib/taskTimelineGroups.js";

/**
 * i18n I3 的地区习惯：周起点与 12/24 小时制。
 * 这两条是「按语言改变行为」而非改文案，因此单列回归，避免后续重构悄悄回退。
 */
describe("地区习惯：周起点", () => {
  // 2026-11-19 是周四；2026-11-15 是周日。
  const now = new Date(2026, 10, 19, 12, 0, 0).getTime();
  const sunday = new Date(2026, 10, 15, 9, 0, 0).getTime();

  it("英/日/韩以周日为一周起点：上周日算本周", () => {
    for (const locale of ["en-US", "ja-JP", "ko-KR"] as const) {
      expect(resolveTaskTimelineGroupKey(sunday, now, locale)).toEqual({ kind: "thisWeek" });
    }
  });

  it("中/俄以周一为一周起点：上周日算上一周", () => {
    for (const locale of ["zh-CN", "ru-RU"] as const) {
      expect(resolveTaskTimelineGroupKey(sunday, now, locale).kind).not.toBe("thisWeek");
    }
  });
});

describe("地区习惯：小时位补零", () => {
  it("24 小时制语言补零", () => {
    for (const locale of ["zh-CN", "ja-JP", "ru-RU"]) {
      expect(resolveHourDigits(locale)).toBe("2-digit");
    }
  });

  it("12 小时制语言不补零", () => {
    for (const locale of ["en-US", "ko-KR"]) {
      expect(resolveHourDigits(locale)).toBe("numeric");
    }
  });

  it("非法 locale 维持补零（不影响可读性）", () => {
    expect(resolveHourDigits("not a locale")).toBe("2-digit");
  });
});
