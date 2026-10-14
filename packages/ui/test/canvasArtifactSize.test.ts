import assert from "node:assert/strict";
import test from "node:test";
import {
  CANVAS_DEFAULT_ARTIFACT_SIZE,
  CANVAS_HTML_ARTIFACT_SIZE,
  isHtmlArtifact,
  resolveCanvasArtifactSize,
} from "../src/app-shell/canvas/canvasArtifactSize.js";

/**
 * 画布条目的尺寸档位（PRD-Luan-Work.md FR-20 / FR-20.8）。
 *
 * 这一层要钉住的是"HTML 单独一档且更高"：它是要在框里读的页面，按文件卡那档给
 * （260×380）会窄到只能看个标题——而尺寸档位又是跨会话稳定的相对关系，不能随手改。
 */

test("按种类给档位：认识的种类各有各的框，不认识的回落到默认", () => {
  assert.deepEqual(resolveCanvasArtifactSize({ kind: "table" }), { height: 320, width: 460 });
  assert.deepEqual(resolveCanvasArtifactSize({ kind: "board" }), { height: 360, width: 520 });
  assert.deepEqual(resolveCanvasArtifactSize({ kind: "没见过的种类" }), CANVAS_DEFAULT_ARTIFACT_SIZE);
});

test("HTML 单独一档：比文件卡更宽更高，且 content type 带参数也认", () => {
  assert.deepEqual(resolveCanvasArtifactSize({ contentType: "text/html", kind: "file" }), CANVAS_HTML_ARTIFACT_SIZE);
  assert.deepEqual(
    resolveCanvasArtifactSize({ contentType: "TEXT/HTML; charset=utf-8", kind: "file" }),
    CANVAS_HTML_ARTIFACT_SIZE,
  );
  assert.ok(CANVAS_HTML_ARTIFACT_SIZE.height > CANVAS_DEFAULT_ARTIFACT_SIZE.height);
  assert.ok(CANVAS_HTML_ARTIFACT_SIZE.width > CANVAS_DEFAULT_ARTIFACT_SIZE.width);
  assert.equal(isHtmlArtifact("text/html"), true);
  assert.equal(isHtmlArtifact("text/plain"), false);
  assert.equal(isHtmlArtifact(undefined), false);
});

test("非 HTML 的 content type 不改变档位（图片仍按文件/图片那一档）", () => {
  assert.deepEqual(
    resolveCanvasArtifactSize({ contentType: "image/png", kind: "file" }),
    CANVAS_DEFAULT_ARTIFACT_SIZE,
  );
  assert.deepEqual(resolveCanvasArtifactSize({ contentType: "text/csv", kind: "table" }), {
    height: 320,
    width: 460,
  });
});
