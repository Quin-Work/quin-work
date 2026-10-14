import { z } from "zod";

/**
 * Luan agent 提供方的单一真源。
 *
 * 类型 LuanProvider、运行时 schema luanProviderSchema 都从这里派生,
 * 避免各处内联 z.enum([...]) 副本随新增/删除 provider 漂移。
 * 本模块只依赖 zod(叶子),可被 validation / luan-protocol 等无环引用。
 */
export const LUAN_PROVIDERS = ["glm"] as const;

export const luanProviderSchema = z.enum(LUAN_PROVIDERS);

export type LuanProvider = (typeof LUAN_PROVIDERS)[number];
