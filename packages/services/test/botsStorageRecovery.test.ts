/**
 * Bots 存储损坏恢复：只有「解析/校验失败」才是可恢复快照；恢复必须先备份并核对指纹，
 * 数据在确认框打开期间变化时不能覆盖用户后来的修改。
 */

import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { BotsRepo } from "../src/bots/repo.js";
import { setDataBaseDir } from "../src/paths.js";

const CONFIG_FILE = "bot-config.v3.json";
const STATE_FILE = "bot-state.v3.json";

describe("BotsRepo 存储恢复", () => {
  let tempDir: string;
  let configDir: string;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), "quin-bots-recovery-"));
    setDataBaseDir(tempDir);
    configDir = join(tempDir, ".quin", "v2");
    mkdirSync(configDir, { recursive: true });
  });

  afterEach(() => {
    setDataBaseDir(null);
    rmSync(tempDir, { recursive: true, force: true });
  });

  it("损坏的配置文件给出可恢复快照", async () => {
    writeFileSync(join(configDir, CONFIG_FILE), "{not-json");

    const issues = await new BotsRepo().getStorageIssues();

    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ kind: "config", filename: CONFIG_FILE });
    expect(issues[0]?.fingerprint).toMatch(/^[a-f0-9]{64}$/);
  });

  it("损坏的状态文件给出可恢复快照", async () => {
    writeFileSync(join(configDir, STATE_FILE), JSON.stringify({ version: 3, bots: "nope" }));

    const issues = await new BotsRepo().getStorageIssues();

    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ kind: "state", filename: STATE_FILE });
  });

  it("IO 失败不能当成数据损坏", async () => {
    // 用目录冒充文件：读取抛 EISDIR，不属于「解析/校验失败」，不能给重建入口。
    mkdirSync(join(configDir, CONFIG_FILE));

    await expect(new BotsRepo().getStorageIssues()).rejects.toBeTruthy();
  });

  it("确认后先备份再重建，原件保留为备份", async () => {
    writeFileSync(join(configDir, CONFIG_FILE), "{not-json");
    const repo = new BotsRepo();
    const issues = await repo.getStorageIssues();
    const before = readdirSync(configDir).length;

    await repo.recoverStorage(issues);

    // 备份落在同一目录，重建后主文件回到默认配置。
    expect(readdirSync(configDir).length).toBe(before + 1);
    expect(JSON.parse(readFileSync(join(configDir, CONFIG_FILE), "utf8"))).toEqual({
      version: 3,
      bots: [],
    });
  });

  it("指纹变化时拒绝恢复并保留用户后来的修改", async () => {
    const configPath = join(configDir, CONFIG_FILE);
    writeFileSync(configPath, "{not-json");
    const repo = new BotsRepo();
    const issues = await repo.getStorageIssues();
    writeFileSync(configPath, "{changed-while-confirming");

    await expect(repo.recoverStorage(issues)).rejects.toThrow(/Bot data changed/);
    expect(readFileSync(configPath, "utf8")).toBe("{changed-while-confirming");
  });

  it("拒绝空列表、重复 kind 与非法条目", async () => {
    const repo = new BotsRepo();
    await expect(repo.recoverStorage([])).rejects.toThrow(/Invalid Bot recovery request/);
    await expect(
      repo.recoverStorage([
        { kind: "config", filename: CONFIG_FILE, fingerprint: "a" },
        { kind: "config", filename: CONFIG_FILE, fingerprint: "b" },
      ]),
    ).rejects.toThrow(/Invalid Bot recovery request/);
  });
});
