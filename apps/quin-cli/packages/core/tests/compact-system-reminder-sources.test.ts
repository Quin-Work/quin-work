import { describe, expect, it } from "vitest";
import {
  SYSTEM_REMINDER_PERSISTED_SOURCES,
  getSystemReminderDescriptor,
  wrapSystemReminderForSource,
} from "../src/system-reminder/source.js";

describe("compaction 注入源", () => {
  it("两个新源已注册且可持久化（冷恢复后仍在）", () => {
    expect(SYSTEM_REMINDER_PERSISTED_SOURCES).toContain("compaction_elision");
    expect(SYSTEM_REMINDER_PERSISTED_SOURCES).toContain("compaction_continuation");
  });

  it("描述符齐全且 provider 可见", () => {
    for (const source of ["compaction_elision", "compaction_continuation"] as const) {
      const descriptor = getSystemReminderDescriptor(source);
      expect(descriptor.providerVisibility).toBe("provider_visible");
      expect(descriptor.isMeta).toBe(true);
      expect(descriptor.evidenceLabel.length).toBeGreaterThan(0);
    }
  });

  it("wrapSystemReminderForSource 可正常包裹两个新源", () => {
    expect(wrapSystemReminderForSource("compaction_elision", "omitted")).toContain(
      "<system-reminder>",
    );
  });
});
