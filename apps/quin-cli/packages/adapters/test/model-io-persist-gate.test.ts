import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { writeModelIODebugRecord } from "../src/model/runner-debug.js";

/**
 * 模型 I/O 落盘总开关（PRD-Quin-Work.md FR-3.7）。
 *
 * 这条是**隐私默认值**：关闭时不该在磁盘上留下任何模型输入/输出。断言必须落在
 * "磁盘上有没有东西"上，而不是"某个布尔值传对了"——后者在重构里会静默失效。
 */

const RECORD = {
  attempt: 1,
  completedAt: "2026-01-01T00:00:00.000Z",
  durationMs: 12,
  model: { modelId: "some-local-model", providerId: "local-1" },
  requestId: "req-1",
  sessionId: "session-abc",
  type: "model_io",
};

test("总开关关闭（默认）：一个字节都不写，连目录都不建", async () => {
  const base = await mkdtemp(join(tmpdir(), "quin-model-io-off-"));
  const dir = join(base, "model-io");
  try {
    writeModelIODebugRecord(RECORD, dir, false, { persist: false });
    writeModelIODebugRecord(RECORD, dir, false, {});
    assert.equal(existsSync(dir), false, "关闭时不该创建目录");
    assert.deepEqual(readdirSync(base), []);
  } finally {
    await rm(base, { force: true, recursive: true });
  }
});

test("总开关打开：写出按 session 命名的 JSONL", async () => {
  const base = await mkdtemp(join(tmpdir(), "quin-model-io-on-"));
  const dir = join(base, "model-io");
  try {
    writeModelIODebugRecord(RECORD, dir, false, { persist: true });
    const files = readdirSync(dir);
    assert.deepEqual(files, ["model-io-session-abc.jsonl"]);
    const content = readFileSync(join(dir, files[0] as string), "utf8");
    assert.match(content, /"type":"model_io"/);
    assert.match(content, /"requestId":"req-1"/);
  } finally {
    await rm(base, { force: true, recursive: true });
  }
});

test("有界保留不需要全量开关：persist 打开即可写（两条路径都通）", async () => {
  const base = await mkdtemp(join(tmpdir(), "quin-model-io-bounded-"));
  const dir = join(base, "model-io");
  try {
    writeModelIODebugRecord(RECORD, dir, false, { persist: true, fullRetention: false });
    assert.equal(readdirSync(dir).length, 1, "有界保留同样要能写");

    // 同一个文件继续追加（一个 session 一个文件），而不是每次新建。
    writeModelIODebugRecord({ ...RECORD, requestId: "req-2" }, dir, false, {
      persist: true,
      fullRetention: true,
    });
    assert.equal(readdirSync(dir).length, 1);
    const content = readFileSync(join(dir, "model-io-session-abc.jsonl"), "utf8");
    assert.equal(content.trimEnd().split("\n").length, 2);
  } finally {
    await rm(base, { force: true, recursive: true });
  }
});
