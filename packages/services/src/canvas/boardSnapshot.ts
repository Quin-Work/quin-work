import { z } from "zod";
import { BOARD_SNAPSHOT_VERSION } from "@quin/shared";

/**
 * 画板（Quickdraw 引擎）快照在**画布文档里的落点**（SPEC.md 第四节）。
 *
 * 为什么放进 `ui` 一节而不是新开一种文档：一张画布就是"一个工作区/会话的产物桌面"，
 * 白板层的笔画与产物节点必须**同生共死**——分成两份存储就会出现"产物在、笔画丢"的半张画布。
 * `ui` 是"这张桌面上发生了什么"的既有归属（副本/分组/隐藏都在这里），画板快照同理。
 *
 * 形状上刻意**宽松但受限**：
 * - 记录是引擎自己的可辨识联合（draw/geo/arrow/line/text/note/image/artifact/asset），
 *   在服务层复制一份 zod 联合只会让两边永久漂移——这里只保证"是一个对象、有 id/typeName/z"；
 * - 大小设上限（记录数 × 单条字段数）：画板快照随笔画增长，但必须有天花板，
 *   否则一个跑飞的客户端能把画布文档写到几百 MB。
 */

/** 单张画板最多记录数（笔画/形状/产物/资产合计）。 */
export const BOARD_SNAPSHOT_MAX_RECORDS = 5000;
/** 单条记录的字段数上限（防一条记录塞进任意大的对象）。 */
export const BOARD_SNAPSHOT_MAX_FIELDS_PER_RECORD = 64;

export const boardSnapshotRecordSchema = z
  .record(z.string(), z.unknown())
  .refine((record) => typeof record.id === "string" && record.id.length > 0, {
    message: "画板记录必须带非空 id",
  })
  .refine((record) => typeof record.typeName === "string", {
    message: "画板记录必须带 typeName",
  })
  .refine((record) => typeof record.z === "number", {
    message: "画板记录必须带数字 z",
  })
  .refine((record) => Object.keys(record).length <= BOARD_SNAPSHOT_MAX_FIELDS_PER_RECORD, {
    message: "画板记录的字段数超出上限",
  });

export const boardSnapshotSchema = z
  .object({
    version: z.literal(BOARD_SNAPSHOT_VERSION),
    /** 记录表：id → 记录（与引擎 `store.getSnapshot().document.store` 同构）。 */
    records: z.record(z.string(), boardSnapshotRecordSchema),
  })
  .strict()
  .refine((snapshot) => Object.keys(snapshot.records).length <= BOARD_SNAPSHOT_MAX_RECORDS, {
    message: "画板记录数超出上限",
  });

export type BoardSnapshotRecordMap = z.infer<typeof boardSnapshotSchema>["records"];
