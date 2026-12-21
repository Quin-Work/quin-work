import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it("Windows 打包关闭 Node Inspector，保留 Agent 所需的 RunAsNode", async () => {
  vi.stubEnv("QUIN_TARGET_OS", "win32");
  const { default: config } = await import("../electron-builder.config.js");

  expect(config.electronFuses?.enableNodeCliInspectArguments).toBe(false);
  expect(config.electronFuses?.runAsNode).toBeUndefined();
});

it.each(["darwin", "linux"])("%s 保留现有 fuse 配置", async (platform) => {
  vi.stubEnv("QUIN_TARGET_OS", platform);
  const { default: config } = await import("../electron-builder.config.js");

  expect(config.electronFuses).toBeUndefined();
});

// 没有 Developer ID 证书时必须走 ad-hoc 签名：Apple Silicon 只允许执行有效签名的 arm64 二进制，
// identity: null（跳过签名）会让 .app 被判「已损坏」，连右键允许的机会都没有。
it("未配置 Developer ID 证书时 macOS 走 ad-hoc 签名并深度签全包", async () => {
  vi.stubEnv("QUIN_TARGET_OS", "darwin");
  vi.stubEnv("QUIN_ENABLE_MAC_SIGN", "");
  vi.stubEnv("APPLE_SIGNING_IDENTITY", "");
  vi.stubEnv("CSC_NAME", "");
  const { default: config } = await import("../electron-builder.config.js");

  expect(config.mac?.identity).toBe("-");
  expect(config.mac?.hardenedRuntime).toBe(false);
  // ad-hoc 没有独立预签名 job 兜底，signIgnore 不能跳过 tools 等目录里的原生二进制
  expect(config.mac?.signIgnore).toBeUndefined();
});

it("配置 Developer ID 后仍走真签名并保留预签名目录跳过", async () => {
  vi.stubEnv("QUIN_TARGET_OS", "darwin");
  vi.stubEnv("QUIN_ENABLE_MAC_SIGN", "1");
  vi.stubEnv("APPLE_SIGNING_IDENTITY", "Developer ID Application: Quin Work (TEAMID)");
  const { default: config } = await import("../electron-builder.config.js");

  expect(config.mac?.identity).toBe("Quin Work (TEAMID)");
  expect(config.mac?.hardenedRuntime).toBe(true);
  expect(config.mac?.signIgnore).toContain("[/\\\\]Contents[/\\\\]Resources[/\\\\]tools([/\\\\]|$)");
});
