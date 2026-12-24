import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  mapReasonixSchedule,
  scanReasonixAutomations,
} from "../src/main/externalImport/reasonixScheduleMapper.js";
import { scanReasonixAutomations as scanProvider } from "../src/main/externalImport/reasonixAutomationsProvider.js";

const NOW = new Date(2026, 11, 23, 10, 0, 0).getTime();

describe("Reasonix 定时任务映射", () => {
  it("at → 一次性 trigger（未过期）", () => {
    const { item } = mapReasonixSchedule(
      { id: "s1", label: "提醒", prompt: "p", target: { workspace: "D:/w" }, trigger: { kind: "at", at: new Date(NOW + 3600_000).toISOString() }, grant: { x: 1 }, confirmed: true, budget: { y: 2 } },
      NOW,
    );
    expect(item).toEqual({
      kind: "automation",
      key: "schedules:s1",
      title: "提醒",
      prompt: "p",
      workspacePath: "D:/w",
      trigger: { kind: "once", atMs: NOW + 3600_000 },
    });
  });

  it("at 过期/非法跳过；every < 60 秒跳过；60/61/90 秒向上取整到分钟", () => {
    expect(mapReasonixSchedule({ id: "a", prompt: "p", trigger: { kind: "at", at: new Date(NOW).toISOString() } }, NOW).skipReason).toBe("expired");
    expect(mapReasonixSchedule({ id: "a", prompt: "p", trigger: { kind: "at", at: "bad" } }, NOW).skipReason).toBe("invalid_at");
    expect(mapReasonixSchedule({ id: "a", prompt: "p", trigger: { kind: "every", everySec: 59 } }, NOW).skipReason).toBe("interval_under_60s");
    expect(mapReasonixSchedule({ id: "a", prompt: "p", trigger: { kind: "every", everySec: 60 } }, NOW).item?.trigger).toEqual({ kind: "interval", intervalMinutes: 1 });
    expect(mapReasonixSchedule({ id: "a", prompt: "p", trigger: { kind: "every", everySec: 61 } }, NOW).item?.trigger).toEqual({ kind: "interval", intervalMinutes: 2 });
    expect(mapReasonixSchedule({ id: "a", prompt: "p", trigger: { kind: "every", everySec: 90 } }, NOW).item?.trigger).toEqual({ kind: "interval", intervalMinutes: 2 });
  });

  it("缺 id/prompt 跳过；无 label 时用 prompt 首行生成标题（截断 60 字符）", () => {
    expect(mapReasonixSchedule({ prompt: "p", trigger: { kind: "every", everySec: 60 } }, NOW).skipReason).toBe("missing_id");
    expect(mapReasonixSchedule({ id: "a", trigger: { kind: "every", everySec: 60 } }, NOW).skipReason).toBe("missing_prompt");
    const veryLong = "第一行标题\n第二行";
    const result = mapReasonixSchedule({ id: "a", prompt: veryLong, trigger: { kind: "every", everySec: 60 } }, NOW);
    expect(result.item?.title).toBe("第一行标题");
  });

  it("provider 读取 schedules.json：不迁移 grant/confirmed/budget，runs 只计数不进 items", async () => {
    const state = await mkdtemp(join(tmpdir(), "quin-reasonix-sched-"));
    try {
      await mkdir(join(state, "schedules"), { recursive: true });
      await writeFile(
        join(state, "schedules", "schedules.json"),
        JSON.stringify({
          schemaVersion: 1,
          revision: 3,
          pausedAll: true,
          schedules: [
            { id: "s1", label: "每小时", prompt: "总结", trigger: { kind: "every", everySec: 3600 }, grant: { a: 1 }, confirmed: true, budget: 10 },
            { id: "s2", prompt: "太快", trigger: { kind: "every", everySec: 10 } },
            { id: "s3", prompt: "已过期", trigger: { kind: "at", at: new Date(NOW - 1000).toISOString() } },
          ],
          runs: [{ triggerId: "s1" }, { triggerId: "s1" }],
        }),
        "utf-8",
      );
      const result = await scanProvider({ state, nowMs: NOW });
      expect(result.items).toHaveLength(1);
      expect(result.items[0]).not.toHaveProperty("grant");
      expect(result.items[0]).not.toHaveProperty("confirmed");
      expect(result.items[0]).not.toHaveProperty("budget");
      expect(result.skipped).toBe(2);
      expect(result.breakdown).toEqual({ runs: 2 });
      expect(await scanReasonixAutomations({ state, nowMs: NOW })).toEqual(result);
    } finally {
      await rm(state, { recursive: true, force: true });
    }
  });
});
