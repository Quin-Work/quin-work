import assert from "node:assert/strict";
import test from "node:test";
import {
  CANVAS_VIDEO_REASON_MESSAGE_IDS,
  planCanvasVideoSource,
  resolveCanvasVideoUrl,
} from "../src/app-shell/canvas/toolArtifactVideoSource.js";

/**
 * 画布视频节点的取源判据（PRD-Luan-Work.md FR-20.7）。
 *
 * 这一层最该钉住的是**失败原因不被合并成一句"加载失败"**：远端会话、宿主没有预览服务、
 * 只给了内联 base64、准备过程报错，四种情况用户要采取的动作完全不同。
 */

test("第一步：只有本地路径才继续准备；远端分块与取不到来源各自归因", () => {
  assert.deepEqual(
    planCanvasVideoSource({ kind: "local_path", mediaType: "video/mp4", path: "/tmp/a.mp4" }),
    { kind: "prepare", path: "/tmp/a.mp4" },
  );
  // 远端会话只能分块读：视频不整段下载，因此这里就停下。
  assert.deepEqual(planCanvasVideoSource({ kind: "chunked" }), {
    kind: "unavailable",
    reason: "not_local",
  });
  // 取来源这一步没成功（没有服务，或调用被拒）。
  assert.deepEqual(planCanvasVideoSource(null), { kind: "unavailable", reason: "no_service" });
});

test("第二步：local-url 与 host-range-url 都能播；inline 与失败各有归因", () => {
  assert.deepEqual(
    resolveCanvasVideoUrl({
      kind: "local-url",
      mediaType: "video/mp4",
      path: "/tmp/a.mp4",
      size: 10,
      url: "luan-media://local/preview?path=%2Ftmp%2Fa.mp4",
    }),
    { kind: "ready", url: "luan-media://local/preview?path=%2Ftmp%2Fa.mp4" },
  );
  assert.deepEqual(
    resolveCanvasVideoUrl({
      kind: "host-range-url",
      mediaType: "video/mp4",
      path: "/tmp/a.mp4",
      previewId: "pv_1",
      size: 10,
      url: "http://127.0.0.1/preview/pv_1",
      urlExpiresAt: 0,
    }),
    { kind: "ready", url: "http://127.0.0.1/preview/pv_1" },
  );
  // 内联 base64 对视频没有意义（几百 MB 的 base64 不该塞进 DOM）。
  assert.deepEqual(
    resolveCanvasVideoUrl({ dataBase64: "AA", kind: "inline", mediaType: "video/mp4", path: "p", size: 1 }),
    { kind: "unavailable", reason: "inline_only" },
  );
  assert.deepEqual(resolveCanvasVideoUrl({ kind: "failed" }), {
    kind: "unavailable",
    reason: "prepare_failed",
  });
});

test("四种不可用原因各有各的文案键（不允许合并成一句）", () => {
  const ids = Object.values(CANVAS_VIDEO_REASON_MESSAGE_IDS);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.length, 4);
  for (const id of ids) assert.match(id, /^canvas\.video\.unavailable\./u);
});
