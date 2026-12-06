import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, expect, it } from "vitest";
import type { PluginManifest } from "@quin/contracts";
import { loadPluginMcpServerDefinitions } from "../src/plugins/mcp.js";
import type { LoadedPlugin } from "../src/plugins/types.js";

/**
 * 插件 MCP 声明的来源顺序只有一条规则：`.mcp.json` 在前，`manifest.mcpServers` 按书写顺序在后，
 * 后声明的同名 server 覆盖先声明的。
 */

const cleanups: string[] = [];

afterEach(async () => {
  await Promise.all(cleanups.splice(0).map((path) => rm(path, { force: true, recursive: true })));
});

async function createPlugin(
  manifest: Record<string, unknown>,
  files: Record<string, unknown> = {},
): Promise<LoadedPlugin> {
  const rootPath = await mkdtemp(join(tmpdir(), "quin-plugin-mcp-order-"));
  cleanups.push(rootPath);
  for (const [relativePath, value] of Object.entries(files)) {
    const target = join(rootPath, relativePath);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, JSON.stringify(value));
  }
  return {
    id: "demo@inline",
    manifest: { name: "demo", ...manifest } as PluginManifest,
    manifestPath: join(rootPath, ".quin-plugin", "plugin.json"),
    marketplace: "inline",
    rootPath,
    source: "inline",
  };
}

function command(servers: Record<string, unknown>, name: string): unknown {
  return (servers[name] as { command?: unknown } | undefined)?.command;
}

it("lets the manifest declaration override the .mcp.json entry", async () => {
  const loaded = await createPlugin(
    { mcpServers: { demo: { command: "from-manifest" } } },
    { ".mcp.json": { mcpServers: { demo: { command: "from-file" }, extra: { command: "file" } } } },
  );
  const servers = loadPluginMcpServerDefinitions({ diagnostics: [], loaded });
  expect(command(servers, "demo")).toBe("from-manifest");
  expect(command(servers, "extra")).toBe("file");
});

it("applies array declarations in written order", async () => {
  const loaded = await createPlugin(
    { mcpServers: [{ demo: { command: "first" } }, { demo: { command: "second" } }] },
    { ".mcp.json": { mcpServers: { demo: { command: "from-file" } } } },
  );
  const servers = loadPluginMcpServerDefinitions({ diagnostics: [], loaded });
  expect(command(servers, "demo")).toBe("second");
});

it("applies referenced files in the order they are listed", async () => {
  const loaded = await createPlugin(
    { mcpServers: ["a.json", ["b.json"]] },
    {
      "a.json": { mcpServers: { demo: { command: "a" }, onlyA: { command: "a" } } },
      "b.json": { mcpServers: { demo: { command: "b" } } },
    },
  );
  const servers = loadPluginMcpServerDefinitions({ diagnostics: [], loaded });
  expect(command(servers, "demo")).toBe("b");
  expect(command(servers, "onlyA")).toBe("a");
});
