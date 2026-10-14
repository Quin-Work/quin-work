/**
 * 沙箱配置的读/写/默认值（PRD-Luan-Work.md FR-6.2 / FR-6.5）。
 *
 * 单独一个文件是为了控制 `config/index.ts` 的体积（它有 400 行上限），同时也让"沙箱配置读哪些键、
 * 默认值是什么"集中一处——档位与 OS 开关的默认值都属于安全默认，散落会让"到底默认开了什么"难以回答。
 */

import { ConfigKey, DefaultRuntimeConfig, type ConfigScope, type RuntimeConfig } from "@luan/contracts";
import type { ConfigStoreLike } from "./config-store-like.js";

export type SandboxConfig = RuntimeConfig["sandbox"];

/** 读当前生效的沙箱配置（store 里没有就落回默认值）。 */
export function readSandboxConfig(store: ConfigStoreLike): SandboxConfig {
  return {
    osEnabled:
      store.get<boolean>(ConfigKey.SandboxOsEnabled) ?? DefaultRuntimeConfig.sandbox.osEnabled,
    presets:
      [
        ...(store.get<readonly string[]>(ConfigKey.SandboxPresets) ??
          DefaultRuntimeConfig.sandbox.presets),
      ],
  };
}

/** 写沙箱配置（只写显式给出的字段）。 */
export function writeSandboxConfig(
  store: ConfigStoreLike,
  config: Partial<SandboxConfig>,
  scope: ConfigScope,
): void {
  if (config.presets !== undefined) store.set(ConfigKey.SandboxPresets, config.presets, scope);
  if (config.osEnabled !== undefined) store.set(ConfigKey.SandboxOsEnabled, config.osEnabled, scope);
}

/** 某个沙箱键的默认值。 */
export function sandboxDefaultValue<K extends keyof SandboxConfig>(key: K): SandboxConfig[K] {
  return DefaultRuntimeConfig.sandbox[key];
}
