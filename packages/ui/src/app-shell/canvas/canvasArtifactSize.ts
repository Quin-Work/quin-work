/**
 * 画布条目的尺寸档位（PRD-Quin-Work.md FR-20 的"按种类定档"）。
 *
 * 为什么按种类定档而不是按内容尺寸：画布上的"大"与"小"是**相对的**，而相对关系要跨会话稳定。
 * 按字节数或原始像素缩放会让同一张表在两次运行里大小不同，用户每次都要重新整理一遍
 * （这条理由原来写在 `useCanvasArtifactItems` 的注释里，抽出来是因为它现在有两个调用点）。
 *
 * HTML 单独一档、且明显更高：它是要**在框里读**的东西（一个报告页、一张小界面），
 * 按"文件卡"那档给（260×380）会窄到只能看个标题。
 */

export interface CanvasArtifactSize {
  readonly height: number;
  readonly width: number;
}

export const CANVAS_SIZE_BY_ARTIFACT_KIND: Readonly<Record<string, CanvasArtifactSize>> = {
  board: { height: 360, width: 520 },
  chart: { height: 320, width: 480 },
  file: { height: 260, width: 380 },
  image: { height: 280, width: 380 },
  markdown: { height: 300, width: 400 },
  metrics: { height: 240, width: 360 },
  table: { height: 320, width: 460 },
};

export const CANVAS_DEFAULT_ARTIFACT_SIZE: CanvasArtifactSize = { height: 260, width: 380 };

/** HTML 产物：比"文件卡"宽且高，因为它是要在框里读的页面。 */
export const CANVAS_HTML_ARTIFACT_SIZE: CanvasArtifactSize = { height: 420, width: 520 };

/** 归一化 content type：去掉参数（`text/html; charset=utf-8`）并小写。 */
function normalizeContentType(contentType: string | undefined): string {
  return contentType?.split(";")[0]?.trim().toLowerCase() ?? "";
}

export function isHtmlArtifact(contentType: string | undefined): boolean {
  return normalizeContentType(contentType) === "text/html";
}

export function resolveCanvasArtifactSize(input: {
  readonly kind: string;
  readonly contentType?: string | undefined;
}): CanvasArtifactSize {
  if (isHtmlArtifact(input.contentType)) return CANVAS_HTML_ARTIFACT_SIZE;
  return CANVAS_SIZE_BY_ARTIFACT_KIND[input.kind] ?? CANVAS_DEFAULT_ARTIFACT_SIZE;
}
