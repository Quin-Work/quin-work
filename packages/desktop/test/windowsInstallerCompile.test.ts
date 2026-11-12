import { execFile } from "node:child_process";
import { mkdtemp, rm, stat } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { promisify } from "node:util";
import { expect, it } from "vitest";

const execFileAsync = promisify(execFile);
const require = createRequire(import.meta.url);
const desktopDir = resolve(import.meta.dirname, "..");
const builderDir = dirname(require.resolve("app-builder-lib/package.json"));

interface NsisToolchain {
  /** makensis 可执行文件。 */
  compiler: string;
  /** NSISDIR（Include 目录的父目录）。 */
  nsisDir: string;
  /** x86-unicode 插件目录。 */
  pluginsDir: string;
  /** 工具链自带的额外环境变量（新 API 会给出 NSISDIR）。 */
  env: Record<string, string>;
}

/**
 * 解析 electron-builder 提供的 NSIS 工具链。
 *
 * 两套 API 并存：≤25 的 `targets/nsis/nsisUtil.js`（`NSIS_PATH` / `NSIS_RESOURCES_PATH` /
 * `NsisTargetOptions`），26 起改成 `toolsets/windows.js`（`getMakeNsisPath` / `getNsisPluginsPath`）。
 * 过去这里只认旧 API，升级到 electron-builder 26 后 `NSIS_PATH` 变成 undefined，
 * 用例就以「Cannot read properties of undefined」失败——不是缺 NSIS，而是解析层漂移。
 * 这里按可用性择优，两条都不在时给出明确报错。
 */
async function resolveNsisToolchain(): Promise<NsisToolchain> {
  const platformSubdir =
    process.platform === "win32"
      ? "Bin/makensis.exe"
      : process.platform === "darwin"
        ? "mac/makensis"
        : "linux/makensis";
  let legacy: Record<string, unknown> | null = null;
  try {
    legacy = require(resolve(builderDir, "out/targets/nsis/nsisUtil.js")) as Record<string, unknown>;
  } catch {
    legacy = null;
  }
  if (
    legacy &&
    typeof legacy.NSIS_PATH === "function" &&
    typeof legacy.NSIS_RESOURCES_PATH === "function"
  ) {
    const targetOptions = legacy.NsisTargetOptions as
      | { resolve(options: Record<string, unknown>): void }
      | undefined;
    targetOptions?.resolve({});
    const readPath = legacy.NSIS_PATH as () => Promise<string>;
    const readResourcesPath = legacy.NSIS_RESOURCES_PATH as () => Promise<string>;
    const [nsisDir, resourcesDir] = await Promise.all([readPath(), readResourcesPath()]);
    return {
      compiler: join(nsisDir, platformSubdir),
      nsisDir,
      pluginsDir: join(resourcesDir, "plugins/x86-unicode"),
      env: { NSISDIR: nsisDir },
    };
  }
  const toolsets = require(resolve(builderDir, "out/toolsets/windows.js")) as {
    getMakeNsisPath(
      nsis?: unknown,
      customBinary?: unknown,
    ): Promise<{ path: string; env?: Record<string, string> }>;
    getNsisPluginsPath(nsis?: unknown, customResources?: unknown): Promise<string>;
  };
  if (
    typeof toolsets.getMakeNsisPath !== "function" ||
    typeof toolsets.getNsisPluginsPath !== "function"
  ) {
    throw new Error(
      "app-builder-lib 既没有旧的 NSIS_PATH API，也没有新的 getMakeNsisPath API；NSIS 编译用例需要同步更新",
    );
  }
  // 传 null 走 legacy bundle：与旧 API 的目录布局（Bin/makensis.exe + Include）一致。
  const [makeNsis, pluginsRoot] = await Promise.all([
    toolsets.getMakeNsisPath(null, null),
    toolsets.getNsisPluginsPath(null, null),
  ]);
  const nsisDir = makeNsis.env?.NSISDIR ?? resolve(dirname(makeNsis.path), "..");
  return {
    compiler: makeNsis.path,
    nsisDir,
    pluginsDir: join(pluginsRoot, "x86-unicode"),
    env: { ...makeNsis.env, NSISDIR: nsisDir },
  };
}

it("compiles real UAC calls when the plugin directory follows the custom include", async (context) => {
  // NSIS 自带的 mac 编译器是 x86_64；Apple Silicon 缺少 Rosetta 时只跳过此环境不支持的编译测试。
  if (process.platform === "darwin" && process.arch === "arm64") {
    try {
      await execFileAsync("/usr/bin/arch", ["-x86_64", "/usr/bin/true"]);
    } catch (error) {
      const stderr = (error as { stderr?: string }).stderr ?? "";
      if (stderr.includes("Bad CPU type in executable")) {
        context.skip("NSIS x86_64 compiler requires Rosetta on Apple Silicon");
        return;
      }
      throw error;
    }
  }
  const { compiler, nsisDir, pluginsDir, env } = await resolveNsisToolchain();
  const temp = await mkdtemp(join(tmpdir(), "quin-nsis-compile-"));
  try {
    for (const uninstaller of [false, true]) {
      const output = join(temp, uninstaller ? "uninstaller.exe" : "installer.exe");
      // 只编译不执行：载荷复用当前文件，所有平台都能验证真实 NSIS 插件解析。
      const args = [
        "-V2",
        ...(uninstaller ? ["-WX", "-DBUILD_UNINSTALLER"] : []),
        `-DNSIS_INCLUDE_DIR=${join(nsisDir, "Include")}`,
        `-DELECTRON_BUILDER_NSIS_INCLUDE_DIR=${join(builderDir, "templates/nsis/include")}`,
        `-DNSIS_PLUGIN_DIR=${pluginsDir}`,
        `-DQUIN_INSTALLER_NSH=${join(desktopDir, "build/installer.nsh")}`,
        `-DFIXTURE_EXE=${import.meta.filename}`,
        `-DOUTPUT_FILE=${output}`,
        `-DDEFAULT_LOG_PATH=${join(temp, "default.log")}`,
        `-DELEVATED_LOG_PATH=${join(temp, "elevated.log")}`,
        join(desktopDir, "test/fixtures/installer-nsh-smoke.nsi"),
      ];
      await execFileAsync(compiler, args, { env: { ...process.env, ...env } });
      expect((await stat(output)).size).toBeGreaterThan(0);
    }
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}, 120_000);
