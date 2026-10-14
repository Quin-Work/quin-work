import { loadBuiltinProviderConfig } from "../../../../../scripts/builtin-provider-config.mjs";

export const SEA_LUAN_BUILTIN_PROVIDER_CONFIG_ASSET_KEY = "luan-provider/luan-builtin.json";

export const collectSeaProviderConfigAssets = async ({ root, env = process.env }) => {
  const { sourcePath } = await loadBuiltinProviderConfig({ root, env });
  return {
    [SEA_LUAN_BUILTIN_PROVIDER_CONFIG_ASSET_KEY]: sourcePath,
  };
};
