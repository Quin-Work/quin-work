import type { QuinSessionFile, QuinTaskMeta } from "@quin/shared";
import { quinSessionFileSchema, quinTaskMetaSchema, quinTaskModeSchema } from "@quin/shared";

export type LegacyTaskSessionFile = Omit<QuinSessionFile, "meta"> & {
  meta: Omit<QuinTaskMeta, "mode"> & { mode?: QuinTaskMeta["mode"] };
};

const legacyTaskSessionFileSchema = quinSessionFileSchema.extend({
  // Claude 原生迁移会按清洗路径删除 meta.mode。
  // legacy snapshot 读取/写入仍要校验其它必需字段，但不能再强制把被过滤字段补回文件。
  meta: quinTaskMetaSchema.extend({
    mode: quinTaskModeSchema.optional(),
  }),
});

export function parseLegacyTaskSessionFile(input: unknown): LegacyTaskSessionFile {
  return legacyTaskSessionFileSchema.parse(input);
}

export function safeParseLegacyTaskSessionFile(input: unknown) {
  return legacyTaskSessionFileSchema.safeParse(input);
}
