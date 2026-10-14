import assert from "node:assert/strict";
import test from "node:test";
import {
  readToolArtifactBytes,
  TOOL_ARTIFACT_READ_MAX_BYTES,
  type ToolArtifactChunk,
} from "../src/app-shell/canvas/toolArtifactBytes.js";

/**
 * 分块读回产物字节（FR-20 画布要画工具产物）。
 *
 * 断言集中在**边界**上，因为循环本身没什么可错的：
 * 1. 多块拼接必须与原字节一致（按块追加最常见的错是顺序或长度算错）；
 * 2. 超限要**在第一块就止损**（视频产物几百 MB，读完再判断等于把窗口拖死）；
 * 3. `nextOffset` 不前进时要能停下来（协议被破坏时不能无限循环）。
 */

function bytesOf(text: string): string {
  return Buffer.from(text, "utf8").toString("base64");
}

test("单块：直接返回字节与服务端给的 MIME", async () => {
  const result = await readToolArtifactBytes(
    async () => ({
      dataBase64: bytesOf("PNG"),
      mediaType: "image/png",
      nextOffset: null,
      totalBytes: 3,
    }),
    { limit: 1024, uri: "quin-artifact://s/a" },
  );

  assert.equal(result.ok, true);
  assert.equal(result.ok && result.mediaType, "image/png");
  assert.equal(result.ok && new TextDecoder().decode(result.bytes), "PNG");
});

test("多块：按 offset 顺序拼接，总字节与原内容一致", async () => {
  const source = "abcdefghij";
  const calls: number[] = [];
  const result = await readToolArtifactBytes(
    async ({ limit, offset }): Promise<ToolArtifactChunk> => {
      calls.push(offset);
      const slice = source.slice(offset, offset + limit);
      const nextOffset = offset + limit < source.length ? offset + limit : null;
      return {
        dataBase64: bytesOf(slice),
        mediaType: "image/png",
        nextOffset,
        totalBytes: source.length,
      };
    },
    { limit: 4, uri: "quin-artifact://s/a" },
  );

  assert.equal(result.ok, true);
  assert.equal(result.ok && new TextDecoder().decode(result.bytes), source);
  assert.deepEqual(calls, [0, 4, 8]);
});

test("超限：第一块就返回 too_large，不继续读", async () => {
  let reads = 0;
  const result = await readToolArtifactBytes(
    async () => {
      reads += 1;
      return {
        dataBase64: bytesOf("x"),
        mediaType: "video/mp4",
        nextOffset: 512,
        totalBytes: TOOL_ARTIFACT_READ_MAX_BYTES + 1,
      };
    },
    { limit: 512, uri: "quin-artifact://s/v" },
  );

  assert.deepEqual(result, {
    ok: false,
    reason: "too_large",
    totalBytes: TOOL_ARTIFACT_READ_MAX_BYTES + 1,
  });
  assert.equal(reads, 1);
});

test("nextOffset 不前进：停下并返回已读到的部分（不无限循环）", async () => {
  let reads = 0;
  const result = await readToolArtifactBytes(
    async () => {
      reads += 1;
      return {
        dataBase64: bytesOf("ab"),
        mediaType: "image/png",
        nextOffset: 0,
        totalBytes: 10,
      };
    },
    { limit: 2, uri: "quin-artifact://s/a" },
  );

  assert.equal(result.ok, true);
  assert.equal(reads, 1);
  assert.equal(result.ok && new TextDecoder().decode(result.bytes), "ab");
});
