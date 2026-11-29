import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { afterEach, describe, expect, it } from "vitest";
import { writeOfficialPluginRuntimeManifest } from "../src/app/official-plugin-runtime.js";

describe("official plugin runtime manifest", () => {
  const cleanups: string[] = [];
  const originalEntrypoint = process.argv[1];

  afterEach(async () => {
    process.argv[1] = originalEntrypoint;
    await Promise.all(cleanups.splice(0).map((root) => rm(root, { force: true, recursive: true, maxRetries: 10, retryDelay: 100 })));
  });

  it("does not rewrite an unchanged runtime manifest", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-plugin-runtime-manifest-"));
    cleanups.push(root);
    const manifestPath = join(root, ".quin-plugin", "plugin.json");
    await writeJson(manifestPath, {
      mcpServers: {
        "browser-use": {
          args: [],
          command: "old-node",
        },
      },
      name: "browser-use",
    });
    process.argv[1] = join(root, "quin.cjs");

    await writeOfficialPluginRuntimeManifest({
      pluginName: "browser-use",
      rootPath: root,
    });
    const expectedContents = await readFile(manifestPath, "utf8");
    const firstStat = await stat(manifestPath);
    await delay(30);

    await writeOfficialPluginRuntimeManifest({
      pluginName: "browser-use",
      rootPath: root,
    });
    const secondStat = await stat(manifestPath);

    expect(await readFile(manifestPath, "utf8")).toBe(expectedContents);
    expect(secondStat.mtimeMs).toBe(firstStat.mtimeMs);
  });

  it("keeps invalid mcpServers structural errors fatal", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-plugin-runtime-invalid-"));
    cleanups.push(root);
    await writeJson(join(root, ".quin-plugin", "plugin.json"), {
      mcpServers: "invalid",
      name: "browser-use",
    });
    process.argv[1] = join(root, "quin.cjs");

    await expect(
      writeOfficialPluginRuntimeManifest({
        pluginName: "browser-use",
        rootPath: root,
      }),
    ).rejects.toThrow("Official plugin manifest has invalid mcpServers.");
  });

  it("rebuilds from the source manifest, keeping original args and HTTP servers untouched", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-plugin-runtime-source-"));
    cleanups.push(root);
    const manifestPath = join(root, ".quin-plugin", "plugin.json");
    // 缓存里被旧客户端覆盖成统一的 dist/mcp/server.js 入口。
    await writeJson(manifestPath, {
      mcpServers: { documents: { args: ["/stale/dist/mcp/server.js"], command: "old-node" } },
      name: "documents",
    });
    process.argv[1] = join(root, "quin.cjs");
    const remote = { type: "http", url: "https://example.com/mcp", timeoutMs: 90_000 };
    const sourceManifestContents = JSON.stringify({
      mcpServers: {
        documents: {
          args: [
            "${CLAUDE_PLUGIN_ROOT}/dist/server.mjs",
            "--flag",
            "${QUIN_PLUGIN_ROOT}/dist/native.mjs",
          ],
          command: "node",
        },
        search: remote,
      },
      name: "documents",
      version: "0.1.0",
    });
    const input = { pluginName: "documents", rootPath: root, sourceManifestContents };

    await writeOfficialPluginRuntimeManifest(input);
    const contents = await readFile(manifestPath, "utf8");
    const manifest = JSON.parse(contents);
    // 只替换占位符本身，占位符后随的 "/" 保留（Node 在 Windows 上可正常解析混合分隔符）。
    expect(manifest.mcpServers.documents.args.slice(-3)).toEqual([
      join(root, "dist", "server.mjs"),
      "--flag",
      join(root, "dist", "native.mjs"),
    ]);
    expect(manifest.mcpServers.documents.args).not.toContain(join(root, "dist", "mcp", "server.js"));
    expect(manifest.mcpServers.documents.env.ELECTRON_RUN_AS_NODE).toBe("1");
    // HTTP server 没有本地入口，必须原样保留，不能被改写成 stdio。
    expect(manifest.mcpServers.search).toEqual(remote);

    await writeOfficialPluginRuntimeManifest(input);
    expect(await readFile(manifestPath, "utf8")).toBe(contents);
  });

  it("keeps the legacy entry override when no source manifest is provided", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-plugin-runtime-legacy-"));
    cleanups.push(root);
    const manifestPath = join(root, ".quin-plugin", "plugin.json");
    await writeJson(manifestPath, {
      mcpServers: { "android-emulator": { args: ["${CLAUDE_PLUGIN_ROOT}/dist/other.mjs"] } },
    });
    process.argv[1] = join(root, "quin.cjs");

    await writeOfficialPluginRuntimeManifest({ pluginName: "android-emulator", rootPath: root });
    const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
    expect(manifest.mcpServers["android-emulator"].args.at(-1)).toBe(
      join(root, "dist", "mcp", "server.js"),
    );
  });

  it("rejects non-string, empty or missing MCP server args from the source manifest", async () => {
    const invalidArgsCases: unknown[] = [undefined, [], ["ok.js", 1], "not-an-array"];
    for (const args of invalidArgsCases) {
      const root = await mkdtemp(join(tmpdir(), "quin-plugin-runtime-args-"));
      cleanups.push(root);
      await writeJson(join(root, ".quin-plugin", "plugin.json"), { mcpServers: { pdf: {} } });
      process.argv[1] = join(root, "quin.cjs");

      await expect(
        writeOfficialPluginRuntimeManifest({
          pluginName: "pdf",
          rootPath: root,
          sourceManifestContents: JSON.stringify({ mcpServers: { pdf: { args } } }),
        }),
      ).rejects.toThrow("Official plugin manifest has invalid MCP server args.");
    }
  });
});

async function writeJson(path: string, value: unknown): Promise<void> {
  await import("node:fs/promises").then(({ mkdir }) => mkdir(dirname(path), { recursive: true }));
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`);
}
