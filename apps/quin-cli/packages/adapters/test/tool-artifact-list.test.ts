import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { NodeToolArtifactStore } from "../src/storage/index.js";
import { parseToolArtifactFileName, TOOL_ARTIFACT_LIST_MAX } from "@quin/shared/tool-artifacts";

/**
 * 工具产物枚举（PRD-Quin-Work.md FR-20：画布的产物清单要用）。
 *
 * 两处最容易出错的都在这层：
 * 1. **从文件名反解 id**：写入是 `${toolCallId}-${artifactId}${ext}`，而 toolCallId 里可能含 `-`，
 *    所以必须从右往左取完整的 `tool-result-<uuid>`——按 `-` 分段取第几段会在真数据上崩掉；
 * 2. **"没有产物"与"读不出来"必须分开**：会话还没有产物时目录都不存在，
 *    那是空列表（正确答案），不是错误——画布据此显示空态而不是报错。
 */

test("从文件名取 id：toolCallId 自带横线时也能取对", () => {
  const id = "tool-result-3f2504e0-4f89-41d3-9a0c-0305e82c3301";
  assert.equal(parseToolArtifactFileName(`${id}.json`), id);
  assert.equal(parseToolArtifactFileName(`call-abc-123-${id}.png`), id);
  assert.equal(parseToolArtifactFileName(`generate_image_1-${id}`), id);
});

test("不是产物的文件名返回 null（目录里可能有别的文件）", () => {
  for (const name of ["README.md", "tool-result-not-a-uuid.json", ".DS_Store", ""]) {
    assert.equal(parseToolArtifactFileName(name), null, `${name} 不该被认成产物`);
  }
});

test("列出：写进去什么就能列出来什么，新→旧", async () => {
  const root = await mkdtemp(join(tmpdir(), "quin-artifact-list-"));
  try {
    const store = new NodeToolArtifactStore({
      imageCacheRootDir: join(root, "images"),
      rootDir: root,
      videoCacheRootDir: join(root, "videos"),
    });
    const first = await store.writeToolResultArtifact({
      content: '{"a":1}',
      sessionId: "session-1",
      toolCallId: "call-1",
      toolName: "generate_image",
    });
    await new Promise((resolve) => setTimeout(resolve, 5));
    const second = await store.writeToolResultBinaryArtifact({
      content: new Uint8Array([137, 80, 78, 71]),
      contentType: "image/png",
      extension: "png",
      sessionId: "session-1",
      toolCallId: "call-2",
      toolName: "generate_image",
    });

    const listed = await store.listToolResultArtifacts?.({ sessionId: "session-1" });

    assert.ok(listed);
    assert.equal(listed.artifacts.length, 2);
    // 新→旧：后写的排前面。
    assert.equal(listed.artifacts[0]?.id, second.id);
    assert.equal(listed.artifacts[1]?.id, first.id);
    assert.equal(listed.artifacts[0]?.contentType, "image/png");
    assert.equal(listed.artifacts[0]?.bytes, 4);
    assert.equal(listed.artifacts[0]?.uri, second.uri);
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

test("会话还没有产物：空列表，不是报错", async () => {
  const root = await mkdtemp(join(tmpdir(), "quin-artifact-empty-"));
  try {
    const store = new NodeToolArtifactStore({
      imageCacheRootDir: join(root, "images"),
      rootDir: root,
      videoCacheRootDir: join(root, "videos"),
    });

    const listed = await store.listToolResultArtifacts?.({ sessionId: "never-used" });

    assert.deepEqual(listed, { artifacts: [] });
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

test("limit 生效且夹在硬上限内（不能无界返回）", async () => {
  const root = await mkdtemp(join(tmpdir(), "quin-artifact-limit-"));
  try {
    const store = new NodeToolArtifactStore({
      imageCacheRootDir: join(root, "images"),
      rootDir: root,
      videoCacheRootDir: join(root, "videos"),
    });
    for (const toolCallId of ["call-1", "call-2", "call-3"]) {
      await store.writeToolResultArtifact({
        content: "{}",
        sessionId: "session-1",
        toolCallId,
        toolName: "generate_image",
      });
    }

    const limited = await store.listToolResultArtifacts?.({ limit: 2, sessionId: "session-1" });
    assert.equal(limited?.artifacts.length, 2);

    const huge = await store.listToolResultArtifacts?.({
      limit: TOOL_ARTIFACT_LIST_MAX + 1000,
      sessionId: "session-1",
    });
    assert.equal(huge?.artifacts.length, 3);
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});
