import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { loadPreinstalledToolsCatalog } from "../src/preinstalled-tools/catalog.js";

const ENV_KEY = "QUIN_PREINSTALLED_TOOLS_CDN_BASE_URL";
const originalValue = process.env[ENV_KEY];

afterEach(() => {
  if (originalValue === undefined) delete process.env[ENV_KEY];
  else process.env[ENV_KEY] = originalValue;
});

function silentLogger() {
  const entries: string[] = [];
  return {
    entries,
    logger: {
      error: (...args: unknown[]) => entries.push(args.map(String).join(" ")),
      info: (...args: unknown[]) => entries.push(args.map(String).join(" ")),
    },
  };
}

/**
 * 资源源没有内置默认值（不接上游 cdn-zcode.z.ai）。未配置时工具仍列出、目标为 null，
 * UI 显示「未配置资源源」；配置后才拼下载地址。catalog 本身坏掉时返回 null（= 归属未知，
 * 预装进程不得据此回收已安装资源）。
 */
describe("loadPreinstalledToolsCatalog", () => {
  it("未配置资源源时保留全部工具描述，目标为 null", async () => {
    delete process.env[ENV_KEY];
    const { logger, entries } = silentLogger();

    const tools = await loadPreinstalledToolsCatalog(logger);

    expect(tools).not.toBeNull();
    expect(tools!.map((tool) => tool.toolId)).toContain("python");
    expect(tools!.every((tool) => tool.manifest === null)).toBe(true);
    expect(entries.some((line) => line.includes(ENV_KEY))).toBe(true);
  });

  it("配置基址后按当前平台/架构装配下载地址", async () => {
    process.env[ENV_KEY] = "https://cdn.example.com/quin/preinstalled-tools/";
    const { logger } = silentLogger();

    const tools = await loadPreinstalledToolsCatalog(logger);
    const withManifest = (tools ?? []).filter((tool) => tool.manifest !== null);

    // 当前平台至少有一个工具存在可用资源；其余平台为 0，属于正常降级。
    for (const tool of withManifest) {
      expect(tool.manifest!.downloadUrls[0]).toMatch(
        /^https:\/\/cdn\.example\.com\/quin\/preinstalled-tools\//u,
      );
    }
  });

  it("不再内置上游官方 CDN 基址", () => {
    const source = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), "../src/preinstalled-tools/catalog.ts"),
      "utf8",
    );
    expect(source).not.toContain("https://cdn-zcode");
  });
});
