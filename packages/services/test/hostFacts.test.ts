import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  COMFY_IMAGE_WORKFLOW_FILE_NAME,
  COMFY_VIDEO_WORKFLOW_FILE_NAME,
  COMFY_WORKFLOW_RELATIVE_DIRECTORY,
  SANDBOX_COPIES_DEFAULT_TTL_MS,
  SANDBOX_COPIES_RELATIVE_DIRECTORY,
} from "@luan/shared";
import { readHostFacts } from "../src/host-facts.js";

/**
 * 宿主事实的只读读取（给界面用）。
 *
 * 这层存在的理由只有一个：界面要显示"沙箱副本有几份/多少空间""本地工作流模板放哪了"，
 * 而这两件事只有本机进程读得到。**路径与默认期限来自 `@luan/shared` 的同一份约定**——
 * 这条用例顺带把"两边字符串一致"钉住（约定本身在 shared 的 cli-paths.ts）。
 */

const DAY = 24 * 60 * 60 * 1000;

function makeRoot(): string {
  return mkdtempSync(join(tmpdir(), "luan-host-facts-"));
}

test("沙箱副本：只统计符合命名规则的目录，过期数按 shared 的默认期限算", () => {
  const root = makeRoot();
  try {
    const sandboxDir = join(root, ...SANDBOX_COPIES_RELATIVE_DIRECTORY.split("/"));
    const fresh = join(sandboxDir, "repo-12345678");
    const stale = join(sandboxDir, "old-abcdef01");
    mkdirSync(join(fresh, "src"), { recursive: true });
    mkdirSync(join(stale, "src"), { recursive: true });
    writeFileSync(join(fresh, "src", "a.ts"), "x".repeat(100));
    writeFileSync(join(stale, "src", "b.ts"), "y".repeat(50));
    // 与 CLI 侧的"过期"同一判据：目录 mtime 早于保留期。
    const old = new Date(Date.now() - SANDBOX_COPIES_DEFAULT_TTL_MS - DAY);
    utimesSync(stale, old, old);
    // 不是副本的东西不能被算进去。
    mkdirSync(join(sandboxDir, "not-a-copy"), { recursive: true });
    writeFileSync(join(sandboxDir, "keep.json"), "[]");

    const facts = readHostFacts({ storageRoot: root });
    assert.equal(facts.sandboxCopies.count, 2);
    assert.equal(facts.sandboxCopies.staleCount, 1);
    assert.equal(facts.sandboxCopies.totalBytes, 150);
    assert.equal(facts.sandboxCopies.rootDir, sandboxDir);
  } finally {
    rmSync(root, { force: true, recursive: true });
  }
});

test("沙箱副本：符号链接不算副本也不跟随（跟随会把别人的体积算进来）", () => {
  const root = makeRoot();
  const outside = makeRoot();
  try {
    const sandboxDir = join(root, ...SANDBOX_COPIES_RELATIVE_DIRECTORY.split("/"));
    mkdirSync(sandboxDir, { recursive: true });
    writeFileSync(join(outside, "big.bin"), "z".repeat(4096));
    symlinkSync(outside, join(sandboxDir, "linked-12345678"), process.platform === "win32" ? "junction" : "dir");
    const facts = readHostFacts({ storageRoot: root });
    assert.equal(facts.sandboxCopies.count, 0);
    assert.equal(facts.sandboxCopies.totalBytes, 0);
  } finally {
    rmSync(root, { force: true, recursive: true });
    rmSync(outside, { force: true, recursive: true });
  }
});

test("本地工作流：路径来自 shared 的约定，存在性与视频/图像各自独立", () => {
  const root = makeRoot();
  try {
    const comfyDir = join(root, ...COMFY_WORKFLOW_RELATIVE_DIRECTORY.split("/"));
    mkdirSync(comfyDir, { recursive: true });
    writeFileSync(join(comfyDir, COMFY_IMAGE_WORKFLOW_FILE_NAME), "{}");

    const facts = readHostFacts({ storageRoot: root });
    assert.equal(facts.workflows.image.exists, true);
    assert.equal(facts.workflows.image.path, join(comfyDir, COMFY_IMAGE_WORKFLOW_FILE_NAME));
    assert.equal(facts.workflows.video.exists, false);
    assert.equal(facts.workflows.video.path, join(comfyDir, COMFY_VIDEO_WORKFLOW_FILE_NAME));
  } finally {
    rmSync(root, { force: true, recursive: true });
  }
});

test("没有存储根时不猜路径：返回零值而不是抛错（界面不该因为读不到就崩）", () => {
  const facts = readHostFacts({});
  assert.deepEqual(facts.sandboxCopies, { count: 0, rootDir: "", staleCount: 0, totalBytes: 0 });
  assert.equal(facts.workflows.image.exists, false);
  assert.equal(facts.workflows.image.path, "");
});

test("存储根不存在（还没初始化过）：同样是零值，不抛", () => {
  const facts = readHostFacts({ storageRoot: join(tmpdir(), "luan-host-facts-missing-root") });
  assert.equal(facts.sandboxCopies.count, 0);
  assert.equal(facts.workflows.video.exists, false);
});
