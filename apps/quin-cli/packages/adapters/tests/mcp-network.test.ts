import { chmod, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, win32 } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildMcpStdioEnv,
  prependRunningNodeDirectory,
} from "../src/mcp/network.js";

describe("MCP stdio environment", () => {
  it("prepends the running Node directory so portable node commands work remotely", () => {
    const originalPath = ["/definitely/missing/bin", "/also/missing/bin"].join(delimiter);

    const env = buildMcpStdioEnv({
      env: {
        PATH: originalPath,
      },
    });

    expect(env.PATH).toBe([dirname(process.execPath), originalPath].join(delimiter));
  });

  it("preserves an existing PATH when another executable node is already available", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-mcp-node-path-"));
    // Windows 上运行目录检查的是 `node.exe`，只建无扩展名的 `node` 会被判为不可执行。
    const nodePath = join(root, process.platform === "win32" ? "node.exe" : "node");
    try {
      await writeFile(nodePath, "#!/bin/sh\nexit 0\n");
      await chmod(nodePath, 0o755);

      const env = buildMcpStdioEnv({ env: { PATH: root } });

      expect(env.PATH).toBe(root);
    } finally {
      await rm(root, { force: true, recursive: true });
    }
  });

  it("normalizes Windows separators and case before adding the running node directory", () => {
    const options = {
      execPath: "c:/quin/node/node.exe",
      isExecutable: () => false,
      platform: "win32" as const,
    };

    // 同一目录以正斜杠和小写形式出现时视为已存在，不重复添加。
    expect(
      prependRunningNodeDirectory({ Path: "C:/QUIN/NODE;C:\\Windows\\System32" }, options),
    ).toEqual({ Path: "C:/QUIN/NODE;C:\\Windows\\System32" });

    // 不是同一目录时才把运行目录插到最前，并保留 win32 分隔符。
    expect(
      prependRunningNodeDirectory(
        { Path: "C:\\Quin Work\\Node;C:\\Windows\\System32" },
        options,
      ),
    ).toEqual({
      Path: `${win32.dirname(options.execPath)};C:\\Quin Work\\Node;C:\\Windows\\System32`,
    });
  });
});
