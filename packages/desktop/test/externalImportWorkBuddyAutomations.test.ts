import { mkdtemp, mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import {
  mapWorkBuddyAutomationRow,
  scanWorkBuddyAutomations,
} from "../src/main/externalImport/workbuddyAutomationsProvider.js";

const NOW = new Date(2026, 11, 23, 10, 0, 0).getTime();
const dirs: string[] = [];
afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("WorkBuddy 定时任务", () => {
  it("rrule 优先；否则 scheduled_at 映射为一次性；过去时间与未知类型跳过", () => {
    expect(
      mapWorkBuddyAutomationRow(
        { id: "w1", name: "间隔", prompt: "p", cwds: "D:/w", rrule: "FREQ=MINUTELY;INTERVAL=30" },
        NOW,
      ).item?.trigger,
    ).toEqual({ kind: "interval", intervalMinutes: 30 });
    expect(
      mapWorkBuddyAutomationRow(
        { id: "w2", prompt: "p", scheduled_at: new Date(NOW + 3600_000).toISOString() },
        NOW,
      ).item?.trigger,
    ).toEqual({ kind: "once", atMs: NOW + 3600_000 });
    expect(
      mapWorkBuddyAutomationRow(
        { id: "w3", prompt: "p", scheduled_at: new Date(NOW - 1).toISOString() },
        NOW,
      ).skipReason,
    ).toBe("expired");
    expect(
      mapWorkBuddyAutomationRow({ id: "w4", prompt: "p", schedule_type: "weird" }, NOW).skipReason,
    ).toBe("unsupported_schedule");
    // DAILY/WEEKLY 的 INTERVAL>1 无法映射到 Quin 触发，按不支持调度跳过（不静默近似）。
    expect(
      mapWorkBuddyAutomationRow(
        { id: "w5", prompt: "p", cwds: "D:/w", rrule: "FREQ=DAILY;INTERVAL=2" },
        NOW,
      ).skipReason,
    ).toBe("unsupported_schedule");
    expect(
      mapWorkBuddyAutomationRow(
        { id: "w6", prompt: "p", cwds: "D:/w", rrule: "FREQ=WEEKLY;INTERVAL=2;BYDAY=MO" },
        NOW,
      ).skipReason,
    ).toBe("unsupported_schedule");
  });

  it("从 workbuddy.db 读取 automations 与 automation_runs 计数", async () => {
    const home = await mkdtemp(join(tmpdir(), "quin-wb-auto-"));
    dirs.push(home);
    await mkdir(join(home, ".workbuddy"), { recursive: true });
    const db = new DatabaseSync(join(home, ".workbuddy", "workbuddy.db"));
    db.exec(
      "CREATE TABLE automations (id TEXT PRIMARY KEY, name TEXT, prompt TEXT, cwds TEXT, rrule TEXT, schedule_type TEXT, scheduled_at TEXT)",
    );
    db.exec("CREATE TABLE automation_runs (id TEXT)");
    db.prepare(
      "INSERT INTO automations (id, name, prompt, cwds, rrule, schedule_type, scheduled_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    ).run("w1", "每日", "写周报", '["D:/w"]', "FREQ=DAILY;BYHOUR=9;BYMINUTE=0", null, null);
    db.prepare(
      "INSERT INTO automations (id, name, prompt, cwds, rrule, schedule_type, scheduled_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    ).run("w2", "", "未知", "D:/w", null, "weird", null);
    db.prepare("INSERT INTO automation_runs (id) VALUES (?)").run("r1");
    db.close();
    const result = await scanWorkBuddyAutomations({ home, nowMs: NOW });
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      key: "workbuddy-automations:w1",
      title: "每日",
      workspacePath: "D:/w",
      trigger: { kind: "daily", hour: 9, minute: 0 },
    });
    expect(result.skipped).toBe(1);
    expect(result.breakdown).toEqual({ runs: 1 });
  });
});
