import { mkdtemp, mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import { mapCodexAutomationRow, parseCwds, parseRruleTrigger } from "../src/main/externalImport/rruleSchedule.js";
import { scanCodexAutomations } from "../src/main/externalImport/codexAutomationsProvider.js";

const dirs: string[] = [];
afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("Codex 定时任务", () => {
  it("rrule 支持 MINUTELY/HOURLY/DAILY/WEEKLY，其余返回 null", () => {
    expect(parseRruleTrigger("RRULE:FREQ=MINUTELY;INTERVAL=15")).toEqual({ kind: "interval", intervalMinutes: 15 });
    expect(parseRruleTrigger("FREQ=HOURLY;INTERVAL=2")).toEqual({ kind: "interval", intervalMinutes: 120 });
    expect(parseRruleTrigger("FREQ=DAILY;BYHOUR=9;BYMINUTE=30")).toEqual({ kind: "daily", hour: 9, minute: 30 });
    expect(parseRruleTrigger("FREQ=WEEKLY;BYDAY=MO,FR;BYHOUR=8;BYMINUTE=0")).toEqual({
      kind: "weekly",
      weekdays: [1, 5],
      hour: 8,
      minute: 0,
    });
    expect(parseRruleTrigger("FREQ=YEARLY")).toBeNull();
    expect(parseRruleTrigger("")).toBeNull();
  });

  it("DAILY/WEEKLY 的 INTERVAL 非 1 或非法时返回 null（不静默近似）", () => {
    // Quin 的 daily/weekly 触发不带 interval：INTERVAL>1 无法表达，必须交给调用方跳过计数。
    expect(parseRruleTrigger("FREQ=DAILY;INTERVAL=2")).toBeNull();
    expect(parseRruleTrigger("FREQ=WEEKLY;INTERVAL=2;BYDAY=MO")).toBeNull();
    expect(parseRruleTrigger("FREQ=DAILY;INTERVAL=0")).toBeNull();
    expect(parseRruleTrigger("FREQ=WEEKLY;INTERVAL=1.5;BYDAY=MO")).toBeNull();
    // INTERVAL 缺省或为 1 仍正常映射。
    expect(parseRruleTrigger("FREQ=DAILY;INTERVAL=1;BYHOUR=7;BYMINUTE=5")).toEqual({
      kind: "daily",
      hour: 7,
      minute: 5,
    });
    expect(parseRruleTrigger("FREQ=WEEKLY;INTERVAL=1;BYDAY=MO")).toEqual({
      kind: "weekly",
      weekdays: [1],
      hour: 0,
      minute: 0,
    });
    // 行映射把无法表达触发的任务记为 unsupported_rrule，由扫描计入 skipped。
    expect(
      mapCodexAutomationRow({ id: "x", prompt: "p", rrule: "FREQ=DAILY;INTERVAL=2" }),
    ).toEqual({ skipReason: "unsupported_rrule" });
  });

  it("cwds 支持 JSON 数组、逗号分隔与换行分隔", () => {
    expect(parseCwds('["D:/a","D:/b"]')).toEqual(["D:/a", "D:/b"]);
    expect(parseCwds("D:/a, D:/b")).toEqual(["D:/a", "D:/b"]);
    expect(parseCwds("D:/a\nD:/b")).toEqual(["D:/a", "D:/b"]);
  });

  it("行映射：缺 prompt、无法解析 rrule 计入 skipped；运行记录数进 breakdown.runs", async () => {
    const home = await mkdtemp(join(tmpdir(), "quin-codex-auto-"));
    dirs.push(home);
    await mkdir(join(home, ".codex", "sqlite"), { recursive: true });
    const db = new DatabaseSync(join(home, ".codex", "sqlite", "codex.db"));
    db.exec("CREATE TABLE automations (id TEXT PRIMARY KEY, name TEXT, prompt TEXT, status TEXT, cwds TEXT, rrule TEXT)");
    db.exec("CREATE TABLE automation_runs (thread_id TEXT, automation_id TEXT)");
    const insert = db.prepare("INSERT INTO automations (id, name, prompt, status, cwds, rrule) VALUES (?, ?, ?, ?, ?, ?)");
    insert.run("a1", "每天", "做件事", "active", '["D:/w"]', "FREQ=DAILY;BYHOUR=9;BYMINUTE=0");
    insert.run("a2", "", "太快", "paused", "D:/w", "FREQ=SECONDLY");
    insert.run("a3", "", "", "active", "D:/w", "FREQ=HOURLY");
    db.prepare("INSERT INTO automation_runs (thread_id, automation_id) VALUES (?, ?)").run("t1", "a1");
    db.close();
    const result = await scanCodexAutomations({ home, nowMs: Date.now() });
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      kind: "automation",
      key: "codex-automations:a1",
      title: "每天",
      prompt: "做件事",
      workspacePath: "D:/w",
      trigger: { kind: "daily", hour: 9, minute: 0 },
    });
    expect(result.skipped).toBe(2);
    expect(result.breakdown).toEqual({ runs: 1 });
    expect(mapCodexAutomationRow({ id: "x", prompt: "p", rrule: "FREQ=YEARLY" })).toEqual({ skipReason: "unsupported_rrule" });
  });
});
