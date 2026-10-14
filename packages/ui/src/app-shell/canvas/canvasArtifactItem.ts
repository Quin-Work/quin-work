import type { ReactNode } from "react";

/**
 * 画布上的一个条目（PRD-Luan-Work.md FR-15.10 / FR-20.27）。
 *
 * 单独成文件的原因有两个，都不是形式主义：
 * - 画布面板本身顶着 400 行上限，而这组类型是**叶节点契约**（几何、渲染、产物句柄），
 *   把它放在使用方文件里会让"谁是契约、谁是使用者"混在一起；
 * - 导出（`useCanvasImageExport`）等模块只需要这份契约，不该反过来 import 面板组件。
 */

/**
 * 产物种类（写进画布文档时用它落对应的节点）。
 * 2026-09：旧引擎删除时从 `canvas/canvasDocMapping.ts` 搬过来——那份映射只剩这个类型还有用。
 */
export type CanvasDocNodeKind =
  | "board"
  | "chart"
  | "file"
  | "html"
  | "image"
  | "markdown"
  | "metrics"
  | "table"
  | "video";
export interface CanvasArtifactItem {
  id: string;
  /** 期望尺寸（画布坐标）；实际尺寸会被画布按已存记录或自动排布决定。 */
  height: number;
  width: number;
  title: string;
  /** 渲染条目的内容（图片 / 视频 / HTML 预览等由调用方决定）。 */
  render: (context: { selected: boolean }) => ReactNode;
  /**
   * 产物句柄（FR-20.27）：有它才能"加入对话上下文"。工作区路径优先（agent 直接能读），
   * 其次产物 uri（走附件读链路）。两者都没有的条目（例如纯看板）在工具条里会被标成不可用。
   */
  source?:
    | {
        /**
         * 稳定种类（机器值，不是给人看的标签）：写画布文档时据此落对应的节点。
         * 见 `canvasDocMapping.ts` 的种类表；认不出的给 `"file"`。
         */
        readonly docKind?: CanvasDocNodeKind | undefined;
        /** 种类的人类可读名（i18n 在**接线处**算好：那里才知道 kind 与语言）。 */
        readonly kindLabel: string;
        readonly mimeType?: string | undefined;
        readonly path?: string | undefined;
        readonly sizeBytes?: number | undefined;
        /** 产出它的会话（FR-20.17 的"按来源会话选择"用）。 */
        readonly sourceSessionId?: string | undefined;
        readonly uri?: string | undefined;
      }
    | undefined;
}
