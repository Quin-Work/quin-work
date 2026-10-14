export const LUAN_BUILTIN_PROVIDER_CONFIG_FILE_ENV = "LUAN_BUILTIN_PROVIDER_CONFIG_FILE";
export const LUAN_BUILTIN_PROVIDER_BUNDLED_CONFIG_FILE_ENV =
  "LUAN_BUILTIN_PROVIDER_BUNDLED_CONFIG_FILE";
export const LUAN_PERSONAL_PROVIDER_CONFIG_FILE_ENV = "LUAN_PERSONAL_PROVIDER_CONFIG_FILE";
export const PERSONAL_PROVIDER_CONFIG_FILE_NAME = "provider_config.json";

export interface NodeProviderRuntimePaths {
  readonly luanBuiltinFilePath: string;
  readonly personalFilePath: string;
}

export function createNodeProviderRuntimePathEnv(
  paths: NodeProviderRuntimePaths,
): Record<string, string> {
  return {
    [LUAN_BUILTIN_PROVIDER_CONFIG_FILE_ENV]: paths.luanBuiltinFilePath,
    [LUAN_PERSONAL_PROVIDER_CONFIG_FILE_ENV]: paths.personalFilePath,
  };
}

export function resolveNodeProviderRuntimePaths(
  env: Readonly<Record<string, string | undefined>>,
): NodeProviderRuntimePaths | null {
  const luanBuiltinFilePath = env[LUAN_BUILTIN_PROVIDER_CONFIG_FILE_ENV]?.trim();
  const personalFilePath = env[LUAN_PERSONAL_PROVIDER_CONFIG_FILE_ENV]?.trim();
  if (!luanBuiltinFilePath && !personalFilePath) return null;
  if (!luanBuiltinFilePath || !personalFilePath) {
    throw new Error("Luan Built-in 与 Personal Provider Config 路径必须同时提供");
  }
  return Object.freeze({ luanBuiltinFilePath, personalFilePath });
}
