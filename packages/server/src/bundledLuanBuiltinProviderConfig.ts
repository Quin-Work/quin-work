import { materializeLuanBuiltinProviderConfig } from "@luan/services/node";

declare const __LUAN_BUILTIN_PROVIDER_CONFIG_JSON__: string | undefined;

export interface MaterializeBundledLuanBuiltinProviderConfigOptions {
  readonly environmentConfigRoot: string;
  readonly content: string;
}

/** 返回构建时嵌入远端 Server 的 Luan Built-in Provider Config。 */
export function readBundledLuanBuiltinProviderConfig(): string {
  if (typeof __LUAN_BUILTIN_PROVIDER_CONFIG_JSON__ !== "string") {
    throw new Error("当前构建未嵌入 Luan Built-in Provider Config");
  }
  return __LUAN_BUILTIN_PROVIDER_CONFIG_JSON__;
}

/**
 * 将 Luan Built-in Config 原子物化到所属环境的固定资源副本。
 * 升级前退出旧进程；不保留按内容 hash 增长的历史文件。
 */
export async function materializeBundledLuanBuiltinProviderConfig(
  options: MaterializeBundledLuanBuiltinProviderConfigOptions,
): Promise<string> {
  return materializeLuanBuiltinProviderConfig(options);
}
