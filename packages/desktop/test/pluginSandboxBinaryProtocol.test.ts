import { describe, expect, it } from "vitest";
import { createPluginSandboxProtocolHandler } from "../src/main/pluginSandbox/protocol.js";
import { createPluginSandboxRegistry } from "../src/main/pluginSandbox/registry.js";

const instance = { runtimeId: "agent", generation: 1, token: "one", appIdentity: "a".repeat(64) };

/** 非 UTF-8 的二进制负载：PNG 魔数 + 高字节，按字符串处理必然损坏。 */
const BINARY_PAYLOAD = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0xff, 0x80, 0x7f,
]);

function fixture(readAsset: (absolutePath: string) => Promise<Uint8Array>) {
  const registry = createPluginSandboxRegistry();
  const handle = registry.register({
    instance,
    contentKind: "gen-ui",
    ownerWebContentsId: 1,
    workspacePath: "/repo",
    sessionId: "s",
    scopeId: "view",
    html: "<html><head></head><body>shell</body></html>",
  });
  const handler = createPluginSandboxProtocolHandler({
    registry,
    assets: { rendererDir: "/renderer", aliasDir: "/runtime" },
    readAsset,
  });
  return {
    request: () => handler(new Request(`${handle.shellUrl}assets/icon.png`)),
    dispose: () => registry.dispose(handle.sandboxId, handle.initId),
  };
}

describe("plugin sandbox binary assets", () => {
  it("serves a Buffer payload byte-for-byte instead of coercing it to text", async () => {
    const sandbox = fixture(async () => Buffer.from(BINARY_PAYLOAD));
    const response = await sandbox.request();
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/png");
    // text() 会做 UTF-8 解码并替换非法字节，只有原始字节全等才能证明二进制体未被改写。
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(BINARY_PAYLOAD);
    sandbox.dispose();
  });

  it("drops bytes outside a Buffer view that shares a larger memory pool", async () => {
    // Node 内存池里的小 Buffer 是共享 ArrayBuffer 的视图（byteOffset > 0）。
    const pool = Buffer.concat([Buffer.from([0xde, 0xad, 0xbe, 0xef]), Buffer.from(BINARY_PAYLOAD)]);
    const view = pool.subarray(4);
    expect(Buffer.compare(view, Buffer.from(BINARY_PAYLOAD))).toBe(0);

    const sandbox = fixture(async () => view);
    const response = await sandbox.request();
    expect(response.status).toBe(200);
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(BINARY_PAYLOAD);
    sandbox.dispose();
  });
});
