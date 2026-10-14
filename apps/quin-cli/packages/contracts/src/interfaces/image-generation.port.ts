/**
 * 图像生成端口（PRD-Quin-Work.md FR-15.5 / FR-15.12）。
 *
 * 工具层只表达"要一张图"的意图；选 provider、调端点、算成本、把字节落盘成
 * artifact 都由宿主侧的端口实现负责。因此端口契约里**只有引用与元数据**，
 * 没有字节，也没有 provider 配置。
 */

export interface ImageGenerationRequest {
  /** 生成张数；缺省由端口按 provider 默认值决定。 */
  count?: number;
  prompt: string;
  /**
   * 待编辑的底图（FR-15.8 图生图 / 局部重绘）。**字节由调用方读取后给出**：
   * 端口不碰文件系统，"这条路径能不能读"的判据属于工具层（它有 FileSystemPort 与工作区边界）。
   */
  initImage?: { base64: string; mimeType: string; filename: string };
  /** 蒙版（局部重绘）；必须与 `initImage` 一起给。 */
  maskImage?: { base64: string; mimeType: string; filename: string };
  /** 指定 provider；缺省走能力路由的默认图像 provider。 */
  providerId?: string;
  /** 形如 `1024x1024`；缺省由端口按 provider 默认值决定。 */
  size?: string;
  /** 取消信号：工具被中断时不再等上游出图。 */
  signal?: AbortSignal;
  /**
   * 产物落盘用的工具调用 id。**由工具层给出**：宿主装配端口时只知道自己属于哪个会话，
   * 而"这次调用是谁"只有执行器知道。缺席时端口用 provider 请求 id 兜底命名。
   */
  toolCallId?: string;
}

export interface GeneratedImageRef {
  /** 落在 tool artifact store 里的产物 id。 */
  artifactId: string;
  byteSize: number;
  mimeType: string;
  modelId?: string;
  providerId: string;
}

/** 成本要么算得出来，要么明确标记为未知——不允许悄悄写 0。 */
export type ImageGenerationCost = { amount: number } | { unknown: true };

export type ImageGenerationOutcome =
  | {
      cost: ImageGenerationCost;
      images: readonly GeneratedImageRef[];
      ok: true;
      /**
       * 实际出图的 provider 与降级事实（PRD-Quin-Work.md FR-10.8）。
       *
       * optional：旧调用方不认识这个字段，不必为它改代码；而**降级必须能被标注**
       * （"用了备用 provider" 是用户要知情的事，不能悄悄发生）。
       */
      routing?: {
        readonly providerId: string;
        readonly downgraded: boolean;
        readonly attempted: readonly string[];
      };
    }
  | { message: string; ok: false };

export interface ImageGenerationPort {
  generate(input: ImageGenerationRequest): Promise<ImageGenerationOutcome>;
}
