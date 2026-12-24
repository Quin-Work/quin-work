/**
 * 外部导入台账单测。
 *
 * 台账是「检测/扫描只展示新增项」的依据：提交后的键不能再出现在新增里，
 * 不同来源/类目互不影响；文件损坏按空台账处理，不能拖垮整个数据导入页。
 */
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { ExternalImportProjectItem } from "@quin/shared";
import {
  commitExternalImportLedger,
  countCommittedForCategory,
  filterUncommittedItems,
  readExternalImportLedger,
} from "../src/main/externalImport/externalImportLedger.js";

const dirs: string[] = [];
async function ledgerFile(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "quin-external-ledger-"));
  dirs.push(dir);
  return join(dir, "external-import-ledger.json");
}

afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("外部导入台账", () => {
  it("提交后同一键不再出现在新增里，并按来源+类目计数", async () => {
    const filePath = await ledgerFile();
    const items: ExternalImportProjectItem[] = [
      { kind: "project", key: "d:/a", path: "D:\\a", name: "a", exists: true },
      { kind: "project", key: "d:/b", path: "D:\\b", name: "b", exists: true },
    ];
    expect(
      await commitExternalImportLedger(filePath, [
        { sourceId: "claude-code", category: "projects", keys: ["d:/a"] },
      ]),
    ).toBe(1);
    const ledger = await readExternalImportLedger(filePath);
    expect(countCommittedForCategory(ledger, "claude-code", "projects")).toBe(1);
    expect(filterUncommittedItems(items, ledger, "claude-code", "projects").map((i) => i.key)).toEqual([
      "d:/b",
    ]);
    // 不同来源互不影响
    expect(filterUncommittedItems(items, ledger, "codex", "projects")).toHaveLength(2);
  });

  it("损坏文件按空台账处理，写入前自动建目录并输出合法 JSON", async () => {
    const filePath = await ledgerFile();
    await writeFile(filePath, "{not-json", "utf-8");
    expect(await readExternalImportLedger(filePath)).toEqual({});
    await commitExternalImportLedger(filePath, [
      { sourceId: "codex", category: "memory", keys: ["m1"] },
    ]);
    const parsed = JSON.parse(await readFile(filePath, "utf-8")) as {
      version: number;
      entries: Record<string, number>;
    };
    expect(parsed.version).toBe(1);
    expect(Object.keys(parsed.entries)).toEqual(["codex:memory:m1"]);
  });

  it("同一毫秒并行提交不同键时串行合并，不丢键", async () => {
    const filePath = await ledgerFile();
    // 模拟 renderer 对多个类目并行提交：两次调用在读改写前同时进入
    const [addedA, addedB] = await Promise.all([
      commitExternalImportLedger(filePath, [
        { sourceId: "claude-code", category: "projects", keys: ["d:/a"] },
      ]),
      commitExternalImportLedger(filePath, [
        { sourceId: "claude-code", category: "projects", keys: ["d:/b"] },
      ]),
    ]);
    expect(addedA).toBe(1);
    expect(addedB).toBe(1);
    const ledger = await readExternalImportLedger(filePath);
    expect(ledger["claude-code:projects:d:/a"]).toBeTypeOf("number");
    expect(ledger["claude-code:projects:d:/b"]).toBeTypeOf("number");
    expect(countCommittedForCategory(ledger, "claude-code", "projects")).toBe(2);
  });
});
