export const QUIN_BUILTIN_PROVIDER_CONFIG_FILE_ENV = "QUIN_BUILTIN_PROVIDER_CONFIG_FILE";
export const QUIN_BUILTIN_PROVIDER_BUNDLED_CONFIG_FILE_ENV =
  "QUIN_BUILTIN_PROVIDER_BUNDLED_CONFIG_FILE";
export const QUIN_PERSONAL_PROVIDER_CONFIG_FILE_ENV = "QUIN_PERSONAL_PROVIDER_CONFIG_FILE";
export const PERSONAL_PROVIDER_CONFIG_FILE_NAME = "provider_config.json";

export interface NodeProviderRuntimePaths {
  readonly quinBuiltinFilePath: string;
  readonly personalFilePath: string;
}

export function createNodeProviderRuntimePathEnv(
  paths: NodeProviderRuntimePaths,
): Record<string, string> {
  return {
    [QUIN_BUILTIN_PROVIDER_CONFIG_FILE_ENV]: paths.quinBuiltinFilePath,
    [QUIN_PERSONAL_PROVIDER_CONFIG_FILE_ENV]: paths.personalFilePath,
  };
}

export function resolveNodeProviderRuntimePaths(
  env: Readonly<Record<string, string | undefined>>,
): NodeProviderRuntimePaths | null {
  const quinBuiltinFilePath = env[QUIN_BUILTIN_PROVIDER_CONFIG_FILE_ENV]?.trim();
  const personalFilePath = env[QUIN_PERSONAL_PROVIDER_CONFIG_FILE_ENV]?.trim();
  if (!quinBuiltinFilePath && !personalFilePath) return null;
  if (!quinBuiltinFilePath || !personalFilePath) {
    throw new Error("Quin Built-in 与 Personal Provider Config 路径必须同时提供");
  }
  return Object.freeze({ quinBuiltinFilePath, personalFilePath });
}
