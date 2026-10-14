import type { ToolArtifactListItem } from "@luan/shared";
import { CANVAS_HTML_ARTIFACT_SIZE, isHtmlArtifact } from "@/app-shell/canvas/canvasArtifactSize.js";

/**
 * 工具产物 → 画布条目元数据（PRD-Luan-Work.md FR-20 的"产物清单"）。
 *
 * 画布上现在有两类东西：**workflow 产物**（脚本经 `artifact.*` 发布，走会话投影那份清单）
 * 与**工具产物**（`generate_image` / `generate_video` / TTS 等落在 CLI 产物目录里的字节）。
 * 它们各自的 id 空间不同，所以这里做三件事：
 *
 * 1. **加前缀**（`tool:`）：两类 id 会在同一个画布坐标空间里共存，不加前缀迟早撞车
 *    （撞了的表现是拖动一张图，另一张跟着动）；
 * 2. **按种类给固定尺寸档位**：与 workflow 产物同一套理由——画布上的"大"与"小"是相对的，
 *    按种类定档比按字节数缩放稳定，否则同一张图在两次运行里大小不同，用户每次都要重新整理；
 * 3. **只给元数据，不给渲染**：读取字节的链路（附件读）由调用方注入，
 *    这样这一层是纯函数、可断言，而"怎么读"仍留在渲染层那一处。
 *
 * 标题也**不在这一层拼**：它要 i18n 与时间格式化，交给组件用 `kind` + `mtimeMs` 去说。
 */

/** 画布条目 id 前缀：工具产物专用，避免与 workflow 产物撞车。 */
export const TOOL_ARTIFACT_CANVAS_ID_PREFIX = "tool:";

export type ToolArtifactCanvasKind = "image" | "video" | "file";

export interface ToolArtifactCanvasMeta {
  /** 画布条目 id（带前缀）。 */
  id: string;
  /** 原始产物 id（读取字节时用它）。 */
  artifactId: string;
  /** 产出它的会话（FR-20.17 的"按来源会话选择"用）。 */
  sessionId: string;
  uri: string;
  contentType: string;
  kind: ToolArtifactCanvasKind;
  bytes: number;
  mtimeMs: number;
  width: number;
  height: number;
}

const IMAGE_SIZE = { height: 280, width: 380 };
const VIDEO_SIZE = { height: 260, width: 420 };
const FILE_SIZE = { height: 200, width: 320 };

function sizeFor(kind: ToolArtifactCanvasKind, contentType: string): { height: number; width: number } {
  if (kind === "image") return IMAGE_SIZE;
  if (kind === "video") return VIDEO_SIZE;
  // HTML 单独一档（FR-20.8）：它要在框里渲染整页，按文件卡那档给只能看个标题。
  return isHtmlArtifact(contentType) ? CANVAS_HTML_ARTIFACT_SIZE : FILE_SIZE;
}

export function resolveToolArtifactCanvasKind(contentType: string): ToolArtifactCanvasKind {
  const mime = contentType.split(";")[0]?.trim().toLowerCase() ?? "";
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  return "file";
}

export function toToolArtifactCanvasItems(
  artifacts: readonly ToolArtifactListItem[],
): ToolArtifactCanvasMeta[] {
  return artifacts.map((artifact) => {
    const kind = resolveToolArtifactCanvasKind(artifact.contentType);
    const size = sizeFor(kind, artifact.contentType);
    return {
      artifactId: artifact.id,
      bytes: artifact.bytes,
      contentType: artifact.contentType,
      height: size.height,
      id: `${TOOL_ARTIFACT_CANVAS_ID_PREFIX}${artifact.id}`,
      kind,
      sessionId: artifact.sessionId,
      mtimeMs: artifact.mtimeMs,
      uri: artifact.uri,
      width: size.width,
    };
  });
}
