import { z } from "zod";

/**
 * Quin Work agent 提供方的单一真源。
 *
 * 类型 QuinProvider、运行时 schema quinProviderSchema 都从这里派生,
 * 避免各处内联 z.enum([...]) 副本随新增/删除 provider 漂移。
 * 本模块只依赖 zod(叶子),可被 validation / quin-protocol 等无环引用。
 */
export const QUIN_PROVIDERS = ["glm"] as const;

export const quinProviderSchema = z.enum(QUIN_PROVIDERS);

export type QuinProvider = (typeof QUIN_PROVIDERS)[number];
