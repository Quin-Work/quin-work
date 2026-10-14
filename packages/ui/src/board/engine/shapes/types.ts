import type { BoardColorId, BoardDashId, BoardFillId, BoardFontName, BoardSizeId } from "../palette.js";
import type { BoardRecord } from "../store.js";

/**
 * 画板形状的**带类型记录**（上游 `types/index.d.ts` 把 props 写成 `Record<string, any>`；
 * 这里按 shapes.js 的实际字段收紧成可辨识联合——这是移植的重构增量：后面的绘制、命中、
 * 布局代码因此不需要 any）。
 *
 * 记录视为不可变：更新即整体替换，diff 的 `[from, to]` 对才成立。
 * `props` 因 `type` 而异；`draw` 与 `highlight` 共用同一组 props（上游同一 switch 分支处理）。
 */

export type BoardShapeType =
  | "draw"
  | "highlight"
  | "geo"
  | "arrow"
  | "line"
  | "text"
  | "note"
  | "image";

interface CommonProps {
  readonly size: BoardSizeId;
  readonly color: BoardColorId;
}

/** 自由手绘（draw）与荧光笔（highlight）：扁平 `[x, y, 压力, …]` 三元组。 */
export interface BoardInkProps extends CommonProps {
  readonly pts: number[];
  readonly dash?: BoardDashId;
  /** 设备真的有压感（决定是否用速度模拟笔宽）。 */
  readonly isPen?: boolean;
  /** 手势进行中为 false：实时笔画每帧重建轮廓（墨随手长）。 */
  readonly done?: boolean;
}

export interface BoardGeoProps extends CommonProps {
  readonly geo: "rectangle" | "ellipse" | "triangle" | "diamond" | "hexagon" | "star" | "cloud";
  readonly w: number;
  readonly h: number;
  readonly dash: BoardDashId;
  readonly fill: BoardFillId;
  readonly font?: BoardFontName;
  /** 形状内置标签（geo 可带文字）。 */
  readonly label?: string;
  readonly labelSize?: BoardSizeId;
}

export interface BoardLineProps extends CommonProps {
  /** 相对 shape.x/y 的终点位移（起点在原点）。 */
  readonly dx: number;
  readonly dy: number;
  /** 弯曲量：0 = 直线；控制点在垂线方向偏移 bend×2（曲线本身落在 bend 处）。 */
  readonly bend?: number;
  readonly dash?: BoardDashId;
}

export interface BoardTextProps extends CommonProps {
  readonly text: string;
  readonly font?: BoardFontName;
  readonly scale?: number;
  /** `false` = 固定宽度换行（w 生效）；`true`/缺省 = 随内容自适应。 */
  readonly autosize?: boolean;
  readonly w?: number;
  readonly align?: "start" | "middle" | "end";
}

export interface BoardNoteProps extends CommonProps {
  readonly text: string;
  readonly font?: BoardFontName;
  readonly scale?: number;
}

export interface BoardImageProps extends CommonProps {
  /** 指向 asset 记录（dataURL，多张图片形状共享同一份字节）。 */
  readonly assetId: string;
  readonly w: number;
  readonly h: number;
}

export type BoardShapeProps =
  | BoardInkProps
  | BoardGeoProps
  | BoardLineProps
  | BoardTextProps
  | BoardNoteProps
  | BoardImageProps;

interface BoardShapeBase {
  readonly id: string;
  readonly typeName: "shape";
  readonly x: number;
  readonly y: number;
  /** 弧度；0 = 不旋转。 */
  readonly rot: number;
  readonly z: number;
}

export type BoardShapeRecord =
  | (BoardShapeBase & { readonly type: "draw" | "highlight"; readonly props: BoardInkProps })
  | (BoardShapeBase & { readonly type: "geo"; readonly props: BoardGeoProps })
  | (BoardShapeBase & { readonly type: "arrow" | "line"; readonly props: BoardLineProps })
  | (BoardShapeBase & { readonly type: "text"; readonly props: BoardTextProps })
  | (BoardShapeBase & { readonly type: "note"; readonly props: BoardNoteProps })
  | (BoardShapeBase & { readonly type: "image"; readonly props: BoardImageProps });

/** 图片资产记录：dataURL 源，被多张图片形状共享。 */
export interface BoardAssetRecord {
  readonly id: string;
  readonly typeName: "asset";
  readonly src: string;
  readonly w: number;
  readonly h: number;
}

/** 画板记录：形状或资产（store 层还接受 `"artifact"`——Luan 的产物节点覆盖层）。 */
export type BoardTypedRecord = BoardShapeRecord | BoardAssetRecord;

/** 宽记录 → 形状记录的**唯一收窄出口**：store 层的记录是宽类型，形状层全走这里。 */
export function asBoardShapeRecord(record: BoardRecord): BoardShapeRecord | null {
  if (record.typeName !== "shape") return null;
  return record as unknown as BoardShapeRecord;
}

export const NOTE_W = 200;
