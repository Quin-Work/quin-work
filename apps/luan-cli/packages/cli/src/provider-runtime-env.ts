import { existsSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import {
  materializeLuanBuiltinProviderConfig,
  NodeLuanBuiltinProviderConfigSource,
  PERSONAL_PROVIDER_CONFIG_FILE_NAME,
  resolveLuanBuiltinCachePaths,
  resolveLuanBuiltinClientPlatform,
  LUAN_BUILTIN_PROVIDER_BUNDLED_CONFIG_FILE_ENV,
  LUAN_BUILTIN_PROVIDER_CONFIG_FILE_ENV,
  LUAN_PERSONAL_PROVIDER_CONFIG_FILE_ENV,
  type LuanBuiltinRefreshEvent,
} from "@luan/provider-node";
import { resolveRuntimeLuanEndpointOrigin, LUAN_VERSION } from "@luan/shared";
import type { CliEnv } from "./env.js";

export const SEA_LUAN_BUILTIN_PROVIDER_CONFIG_ASSET_KEY = "luan-provider/luan-builtin.json";

export function createCliProviderRefreshReporter(
  stderr: Pick<NodeJS.WriteStream, "write"> = process.stderr,
) {
  return {
    onBuiltinRefreshError(error: unknown) {
      stderr.write(
        `Luan Built-in 刷新失败: ${error instanceof Error ? error.message : "unknown error"}\n`,
      );
    },
    onBuiltinRefreshResult(event: LuanBuiltinRefreshEvent) {
      // TTL 检查不是生产事件；成功更新才默认留痕，不能输出 CDN URL 查询参数或内容。
      if (event.result === "updated" || process.env.NODE_ENV !== "production") {
        stderr.write(
          `Luan Built-in ${event.result}${event.reason ? ` (${event.reason})` : ""}${event.revision === undefined ? "" : ` revision=${event.revision} source=CDN`}\n`,
        );
      }
    },
  };
}

type SeaProviderConfigAssets = Pick<typeof import("node:sea"), "getAsset" | "isSea">;

interface PrepareCliProviderRuntimeEnvOptions {
  readonly argv: readonly string[];
  readonly env: CliEnv;
  readonly dataBaseDir?: string;
  readonly entrypoint?: string;
  readonly sea?: SeaProviderConfigAssets;
  readonly appVersion?: string;
  readonly platform?: string;
}

/** 为运行 Core 或写入模型选择的 CLI Entry 定位同一 Environment 的 Provider Config。 */
export async function prepareCliProviderRuntimeEnv(
  options: PrepareCliProviderRuntimeEnvOptions,
): Promise<Record<string, string>> {
  if (!requiresProviderRuntime(options.argv)) return {};

  const explicitLuanBuiltin = options.env[LUAN_BUILTIN_PROVIDER_CONFIG_FILE_ENV]?.trim();
  const explicitPersonal = options.env[LUAN_PERSONAL_PROVIDER_CONFIG_FILE_ENV]?.trim();
  const dataBaseDir = options.dataBaseDir ?? options.env.LUAN_DATA_BASE_DIR?.trim() ?? homedir();
  if (explicitLuanBuiltin && explicitPersonal) {
    return {
      [LUAN_BUILTIN_PROVIDER_CONFIG_FILE_ENV]: explicitLuanBuiltin,
      [LUAN_PERSONAL_PROVIDER_CONFIG_FILE_ENV]: explicitPersonal,
    };
  }

  const luanBuiltinFilePath =
    explicitLuanBuiltin ??
    (await resolveBundledLuanBuiltinProviderConfig({
      dataBaseDir,
      entrypoint: options.entrypoint ?? process.argv[1],
      sea: options.sea ?? getSeaProviderConfigAssets(),
    }));
  const personalFilePath =
    explicitPersonal ?? join(dataBaseDir, ".luan", "v2", PERSONAL_PROVIDER_CONFIG_FILE_NAME);
  const appVersion = options.appVersion ?? LUAN_VERSION;
  const platform = options.platform ?? resolveLuanBuiltinClientPlatform();
  const luanEndpointOrigin = resolveRuntimeLuanEndpointOrigin(options.env);
  const cachePaths = resolveLuanBuiltinCachePaths({
    environmentConfigRoot: join(dataBaseDir, ".luan", "v2"),
    platform,
    appVersion,
    luanEndpointOrigin,
  });
  const source = new NodeLuanBuiltinProviderConfigSource({
    bundledFilePath: luanBuiltinFilePath,
    activeFilePath: cachePaths.activeFilePath,
    watch: false,
  });
  // 入口只准备资源和路径；下载由 Prompt/TUI 长生命周期 Runtime 持有并取消。
  try {
    await source.read();
  } finally {
    source.dispose();
  }

  return {
    [LUAN_BUILTIN_PROVIDER_CONFIG_FILE_ENV]: cachePaths.activeFilePath,
    [LUAN_BUILTIN_PROVIDER_BUNDLED_CONFIG_FILE_ENV]: luanBuiltinFilePath,
    [LUAN_PERSONAL_PROVIDER_CONFIG_FILE_ENV]: personalFilePath,
  };
}

function requiresProviderRuntime(argv: readonly string[]): boolean {
  if (argv.some((arg) => arg === "--help" || arg === "-h" || arg === "--version" || arg === "-v")) {
    return false;
  }
  if (
    argv.some(
      (arg) =>
        arg === "--prompt" ||
        arg.startsWith("--prompt=") ||
        arg === "--target" ||
        arg.startsWith("--target="),
    )
  ) {
    return true;
  }

  const command = argv[0];
  if (command === undefined || command.startsWith("-")) return true;
  return (
    command === "tui" ||
    command === "app-server" ||
    command === "agent-server" ||
    command === "login" ||
    command === "logout" ||
    // `usage recost` 要用 registry 里的价格重算历史金额：没有 Provider Config 路径
    // 它就只剩"所有行都找不到价格"这一种结果，那不是重算，是误报。
    command === "usage"
  );
}

async function resolveBundledLuanBuiltinProviderConfig(input: {
  readonly dataBaseDir: string;
  readonly entrypoint: string | undefined;
  readonly sea: SeaProviderConfigAssets | undefined;
}): Promise<string> {
  if (input.sea?.isSea()) {
    const content = input.sea.getAsset(SEA_LUAN_BUILTIN_PROVIDER_CONFIG_ASSET_KEY, "utf8");
    return materializeLuanBuiltinProviderConfig({
      environmentConfigRoot: join(input.dataBaseDir, ".luan", "v2"),
      content,
    });
  }

  const entrypoint = input.entrypoint?.trim();
  if (!entrypoint) throw new Error("无法定位 CLI Luan Built-in Provider Config：缺少入口路径");
  // 全局 bin 可以是软链接，随包配置必须相对真实入口定位。
  const entryDirectory = dirname(realpathSync(resolve(entrypoint)));
  const candidates = [
    join(entryDirectory, "provider", "luan-builtin.json"),
    resolve(entryDirectory, "../../../../../config/provider/luan-builtin.json"),
  ];
  const candidate = candidates.find((filePath) => existsSync(filePath));
  if (candidate) return candidate;
  throw new Error(`无法定位 CLI Luan Built-in Provider Config：${candidates.join(", ")}`);
}

function getSeaProviderConfigAssets(): SeaProviderConfigAssets | undefined {
  const getBuiltinModule = process.getBuiltinModule as
    | ((id: "node:sea") => typeof import("node:sea"))
    | undefined;
  return getBuiltinModule?.("node:sea");
}
