import assert from "node:assert/strict";
import { test } from "vitest";
import { previewModeFor } from "../src/app-shell/workflow-artifacts/WorkflowArtifactTilePreview.js";

/**
 * 产物瓦片的"该画成什么"判据（PRD-Quin-Work.md FR-20.7 与瓦片预览的既有规则）。
 *
 * 这一层原来只认 markdown / csv / text / image，视频落到了**纸页字形**那一支——
 * 于是画布上的视频永远是一张纸。加上 video 之后要钉住的是：视频**不看字节上限**
 * （它由播放器按 Range 流式取），而其他类型仍然照旧受上限保护。
 */

test("视频按 content type 判定，不受字节上限影响（它走流式，不整段读）", () => {
  assert.equal(
    previewModeFor({ bytes: 512 * 1024 * 1024, contentType: "video/mp4", kind: "file" }),
    "video",
  );
  assert.equal(
    previewModeFor({ bytes: 1, contentType: "video/webm; codecs=vp9", kind: "file" }),
    "video",
  );
  assert.equal(
    previewModeFor({ contentType: "video/quicktime", kind: "file" }),
    "video",
    "没有 bytes 也算视频：判据只看类型",
  );
});

test("HTML 有自己的一档上限：2 MiB 以内渲染整页，超过就退回纸页字形", () => {
  assert.equal(previewModeFor({ bytes: 2048, contentType: "text/html", kind: "file" }), "html");
  assert.equal(
    previewModeFor({ bytes: 1024 * 1024, contentType: "text/html; charset=utf-8", kind: "file" }),
    "html",
    "content type 带参数也要认",
  );
  assert.equal(
    previewModeFor({ bytes: 4 * 1024 * 1024, contentType: "text/html", kind: "file" }),
    undefined,
    "超过 2 MiB 不在框里渲染（画布上可能同时铺几张）",
  );
});

test("其他类型照旧：图片与文本受字节上限保护，超了就不预览", () => {
  assert.equal(previewModeFor({ bytes: 1024, contentType: "image/png", kind: "file" }), "image");
  assert.equal(
    previewModeFor({ bytes: 8 * 1024 * 1024, contentType: "image/png", kind: "file" }),
    undefined,
    "超过 4 MiB 的图不预览（与既有行为一致）",
  );
  assert.equal(previewModeFor({ bytes: 1024, contentType: "text/csv", kind: "file" }), "csv");
  assert.equal(
    previewModeFor({ bytes: 1024, contentType: "application/pdf", kind: "file" }),
    undefined,
    "PDF 仍画纸页字形（由别处渲染）",
  );
});
