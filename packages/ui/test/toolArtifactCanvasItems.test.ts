import assert from "node:assert/strict";
import test from "node:test";
import type { ToolArtifactListItem } from "@luan/shared";
import {
  resolveToolArtifactCanvasKind,
  toToolArtifactCanvasItems,
  TOOL_ARTIFACT_CANVAS_ID_PREFIX,
} from "../src/app-shell/canvas/toolArtifactCanvasItems.js";

/**
 * 工具产物 → 画布条目元数据（FR-20）。
 *
 * 三条断言各有各的必要性：
 * 1. **前缀**：两类产物在同一个画布坐标空间共存，id 撞车的表现是"拖一张另一张跟着动"；
 * 2. **按种类定档尺寸**：与 workflow 产物同一套理由——尺寸随种类固定，用户的手工排版才不会被冲掉；
 * 3. **原样透传**：`artifactId` 与 `uri` 必须原封不动带到渲染层（读字节时要的是它们，不是带前缀的条目 id）。
 */

function artifact(overrides: Partial<ToolArtifactListItem> = {}): ToolArtifactListItem {
  return {
    bytes: 10,
    contentType: "image/png",
    id: "tool-result-3f2504e0-4f89-41d3-9a0c-0305e82c3301",
    mtimeMs: 1,
    uri: "luan-artifact://s/1",
    ...overrides,
  };
}

test("条目 id 带前缀，originalId 与 uri 原样透传", () => {
  const [item] = toToolArtifactCanvasItems([artifact()]);

  assert.ok(item);
  assert.equal(item.id, `${TOOL_ARTIFACT_CANVAS_ID_PREFIX}${item.artifactId}`);
  assert.equal(item.artifactId, "tool-result-3f2504e0-4f89-41d3-9a0c-0305e82c3301");
  assert.equal(item.uri, "luan-artifact://s/1");
});

test("种类判定：image/ 与 video/ 前缀各归各，其余算文件", () => {
  assert.equal(resolveToolArtifactCanvasKind("image/png"), "image");
  assert.equal(resolveToolArtifactCanvasKind("image/jpeg; charset=binary"), "image");
  assert.equal(resolveToolArtifactCanvasKind("video/mp4"), "video");
  assert.equal(resolveToolArtifactCanvasKind("application/pdf"), "file");
  assert.equal(resolveToolArtifactCanvasKind(""), "file");
});

test("尺寸按种类定档：同类同尺寸、异类不同尺寸，HTML 单独更高一档", () => {
  const [image, video, file, html] = toToolArtifactCanvasItems([
    artifact({ contentType: "image/png" }),
    artifact({ contentType: "video/mp4", id: "tool-result-1" }),
    artifact({ contentType: "application/pdf", id: "tool-result-2" }),
    artifact({ contentType: "text/html; charset=utf-8", id: "tool-result-3" }),
  ]);

  assert.equal(image?.width, 380);
  assert.equal(video?.width, 420);
  assert.equal(file?.width, 320);
  // HTML 进"文件"这一类（不是图像也不是视频），但尺寸单独一档：高 420 > 文件卡 200。
  assert.equal(html?.kind, "file");
  assert.equal(html?.height, 420);
  assert.equal(html?.width, 520);
  assert.ok((image?.width ?? 0) > 0 && (image?.height ?? 0) > 0);
});

test("顺序原样保留（清单本身已按新→旧给好），空输入给空数组", () => {
  const items = toToolArtifactCanvasItems([
    artifact({ id: "tool-result-a", mtimeMs: 2 }),
    artifact({ id: "tool-result-b", mtimeMs: 1 }),
  ]);

  assert.deepEqual(
    items.map((item) => item.artifactId),
    ["tool-result-a", "tool-result-b"],
  );
  assert.deepEqual(toToolArtifactCanvasItems([]), []);
});
