import { materializeQuinBuiltinProviderConfig } from "@quin/services/node";

declare const __QUIN_BUILTIN_PROVIDER_CONFIG_JSON__: string | undefined;

export interface MaterializeBundledQuinBuiltinProviderConfigOptions {
  readonly environmentConfigRoot: string;
  readonly content: string;
}

/** 返回构建时嵌入远端 Server 的 Quin Built-in Provider Config。 */
export function readBundledQuinBuiltinProviderConfig(): string {
  if (typeof __QUIN_BUILTIN_PROVIDER_CONFIG_JSON__ !== "string") {
    throw new Error("当前构建未嵌入 Quin Built-in Provider Config");
  }
  return __QUIN_BUILTIN_PROVIDER_CONFIG_JSON__;
}

/**
 * 将 Quin Built-in Config 原子物化到所属环境的固定资源副本。
 * 升级前退出旧进程；不保留按内容 hash 增长的历史文件。
 */
export async function materializeBundledQuinBuiltinProviderConfig(
  options: MaterializeBundledQuinBuiltinProviderConfigOptions,
): Promise<string> {
  return materializeQuinBuiltinProviderConfig(options);
}
