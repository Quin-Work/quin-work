import { readdir, readFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

const repoRoot = join(import.meta.dirname, "..", "..", "..");
const allowedNetworkBoundaryFiles = new Set([
  "packages/adapters/src/auth/localhost-callback.ts",
  "packages/adapters/src/http/index.ts",
  // 仅使用 node:http 的状态码/类型，不执行网络请求。
  "packages/adapters/src/http/public-egress-policy.ts",
  // 通过调用方注入的 fetch 执行正式 Adapter 网络边界。
  "packages/adapters/src/model/model-option-map-fetch.ts",
  "packages/adapters/src/model/provider-endpoint-routing-fetch.ts",
  // MCP stdio/HTTP 传输的出口装配：把注入的 proxy-fetch 交给 MCP 客户端。
  "packages/adapters/src/mcp/network.ts",
  // 只读 node:http 的 IncomingMessage 类型，把已到手的响应交给 http/index.ts 与 proxy-fetch.ts，不发请求。
  "packages/adapters/src/network/incoming-response.ts",
  "packages/adapters/src/network/proxy-fetch.ts",
  "packages/cli/src/bot-http-boundaries.ts",
  "packages/cli/src/provider-runtime-env.ts",
  // WebFetch 工具只读取 node:http 状态码，真实请求由注入的执行端口完成。
  "packages/core/src/tool/handlers/webfetch.ts",
  // site 命令端点的本地监听：node:http 只用来接受 UDS / 命名管道上的会话请求，
  // 对外转发一律走调用方注入的 fetch（bootstrap 侧传入 createMcpTransportFetch）。
  "packages/bootstrap/src/site-command-endpoint/endpoint.ts",
]);

async function collectTypeScriptFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectTypeScriptFiles(path)));
      continue;
    }
    if (entry.isFile() && path.endsWith(".ts")) {
      files.push(path);
    }
  }

  return files;
}

describe("core I/O boundaries", () => {
  it("keeps file tools and context assembly free of direct host I/O", async () => {
    const files = [
      "packages/core/src/runtime.ts",
      "packages/core/src/context/sections/request-user-context.ts",
      "packages/core/src/tool/handlers/read.ts",
      "packages/core/src/tool/handlers/write.ts",
      "packages/core/src/tool/handlers/edit.ts",
      "packages/core/src/tool/handlers/skill.ts",
    ];

    for (const file of files) {
      const content = await readFile(join(repoRoot, file), "utf8");
      expect(content, file).not.toMatch(
        /from\s+["'](?:node:fs|node:fs\/promises|fs\/promises)["']/,
      );
      expect(content, file).not.toMatch(/process\.(?:cwd|env|platform)/);
    }
  });

  it("keeps in-process HTTP egress behind adapter network boundaries", async () => {
    const packageSourceRoots = [
      "packages/adapters/src",
      "packages/bootstrap/src",
      "packages/cli/src",
      "packages/contracts/src",
      "packages/core/src",
      "packages/tui/src",
    ];
    const files = (
      await Promise.all(
        packageSourceRoots.map((root) => collectTypeScriptFiles(join(repoRoot, root))),
      )
    ).flat();
    const violations: string[] = [];

    for (const file of files) {
      // Windows 下 relative 返回反斜杠，白名单按 POSIX 风格书写，比较前统一归一化。
      const relativePath = relative(repoRoot, file).split(sep).join("/");
      if (allowedNetworkBoundaryFiles.has(relativePath)) {
        continue;
      }

      const content = await readFile(file, "utf8");
      if (
        /\bfetch\s*\(/.test(content) ||
        /\bhttps?\.request\s*\(/.test(content) ||
        /from\s+["']node:https?["']/.test(content)
      ) {
        violations.push(relativePath);
      }
    }

    expect(violations).toEqual([]);
  });
});
