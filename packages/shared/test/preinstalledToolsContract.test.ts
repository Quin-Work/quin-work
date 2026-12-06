import { describe, expect, it } from "vitest";
import {
  preinstalledToolsCatalogSchema,
  resolvePreinstalledToolsCatalog,
} from "../src/preinstalled-tools/contract.js";
import {
  PreinstalledToolRewriteError,
  rewritePreinstalledToolBytes,
} from "../src/preinstalled-tools/node.js";

/**
 * 预装工具契约与纯字节改写：catalog 只保存相对路径，下载基址由 Main 拼；
 * 基址不合法时工具仍在、目标为 null（不能因为配置错就当作资源被移出 catalog 删除）。
 */

function resource(overrides: Record<string, unknown> = {}) {
  return {
    toolId: "python",
    resourceId: "python-3.12",
    version: "3.12.0",
    platforms: [{ platform: "darwin", arch: "arm64" }],
    binaryArch: "arm64",
    installedSizeBytes: 1024,
    requiredFiles: ["bin/python3"],
    entries: [{ name: "quin-python", target: "bin/python3", args: [], env: [] }],
    runtimeChecks: [
      { entry: "quin-python", args: ["--version"], expectedOutput: "3.12", timeoutMs: 1000 },
    ],
    archive: {
      format: "tar.gz",
      sizeBytes: 100,
      sha256: "a".repeat(64),
      path: "python/3.12/darwin-arm64.tar.gz",
    },
    ...overrides,
  };
}

function catalog(overrides: Record<string, unknown> = {}) {
  return [{ toolId: "python", displayName: "Python", resources: [resource()], ...overrides }];
}

describe("预装工具 catalog 装配", () => {
  it("按平台/架构选资源并把相对路径拼到有序下载基址", () => {
    const { tools } = resolvePreinstalledToolsCatalog(
      catalog(),
      "darwin",
      "arm64",
      ["https://cdn.example.com/quin/preinstalled-tools/"],
    );

    expect(tools).toHaveLength(1);
    expect(tools[0]?.manifest?.downloadUrls).toEqual([
      "https://cdn.example.com/quin/preinstalled-tools/python/3.12/darwin-arm64.tar.gz",
    ]);
  });

  it("版本号里的 + 按段编码，避免被 CDN 当成另一个 key", () => {
    const { tools } = resolvePreinstalledToolsCatalog(
      catalog({
        resources: [
          resource({
            version: "3.12.0+build.1",
            archive: { format: "tar.gz", sizeBytes: 100, sha256: "a".repeat(64), path: "python/3.12.0+build.1/darwin-arm64.tar.gz" },
          }),
        ],
      }),
      "darwin",
      "arm64",
      ["https://cdn.example.com/quin"],
    );

    expect(tools[0]?.manifest?.downloadUrls[0]).toContain("3.12.0%2Bbuild.1");
  });

  it("没有匹配平台或没有可用基址时保留工具描述、目标为 null", () => {
    const wrongPlatform = resolvePreinstalledToolsCatalog(
      catalog(),
      "win32",
      "x64",
      ["https://cdn.example.com/quin"],
    );
    expect(wrongPlatform.tools[0]?.manifest).toBeNull();

    const badBase = resolvePreinstalledToolsCatalog(catalog(), "darwin", "arm64", []);
    expect(badBase.tools).toHaveLength(1);
    expect(badBase.tools[0]?.manifest).toBeNull();
    expect(badBase.downloadBaseUrlsError).toBeTruthy();
  });

  it("Windows 资源不能声明 binary-dir-prefix，入口名也不能重复", () => {
    expect(() =>
      preinstalledToolsCatalogSchema.parse(
        catalog({
          resources: [
            resource({
              platforms: [{ platform: "win32", arch: "x64" }],
              rewrite: [{ path: "bin/python.exe", placeholder: "/placeholder", mode: "binary-dir-prefix" }],
            }),
          ],
        }),
      ),
    ).toThrow();

    expect(() =>
      preinstalledToolsCatalogSchema.parse(
        catalog({
          resources: [
            resource({
              entries: [
                { name: "quin-python", target: "bin/python3", args: [], env: [] },
                { name: "QUIN-PYTHON", target: "bin/python3", args: [], env: [] },
              ],
            }),
          ],
        }),
      ),
    ).toThrow();
  });
});

describe("预装工具字节改写", () => {
  const rule = (mode: "text" | "binary" | "binary-dir-prefix") => ({
    path: "lib/example",
    placeholder: "/__QUIN_TOOLS__",
    mode,
  });

  it("text 模式原地替换占位符", () => {
    const out = rewritePreinstalledToolBytes(
      Buffer.from("A/__QUIN_TOOLS__/bin"),
      rule("text"),
      "/home/u/.quin/tools/python",
    );
    expect(out.toString()).toBe("A/home/u/.quin/tools/python/bin");
  });

  it("binary 模式保留 NUL 终止符并补零", () => {
    const input = Buffer.concat([
      Buffer.from("x/__QUIN_TOOLS__"),
      Buffer.from([0]),
      Buffer.from("tail"),
    ]);
    const out = rewritePreinstalledToolBytes(input, rule("binary"), "/q");
    expect(out[0]).toBe(0x78);
    expect(out.subarray(1, 3).toString()).toBe("/q");
    expect(out.includes(0)).toBe(true);
    // 替换后总长度不变；尾部内容不被截断。
    expect(out.length).toBe(input.length);
    expect(out.subarray(out.length - 4).toString()).toBe("tail");
  });

  it("binary-dir-prefix 用分隔符填满槽位，并拒绝非法边界", () => {
    const placeholder = "/__QUIN_TOOLS__";
    const out = rewritePreinstalledToolBytes(
      Buffer.from(`${placeholder}/share`),
      rule("binary-dir-prefix"),
      "/q",
    );
    expect(out.length).toBe(placeholder.length + "/share".length);
    expect(out.subarray(0, 2).toString()).toBe("/q");
    expect(out.subarray(2).toString()).toMatch(/^\/+share$/);

    expect(() =>
      rewritePreinstalledToolBytes(
        Buffer.from(`${placeholder}suffix`),
        rule("binary-dir-prefix"),
        "/q",
      ),
    ).toThrow(PreinstalledToolRewriteError);
  });

  it("binary 模式路径超过占位符长度时报 unsupported", () => {
    expect(() =>
      rewritePreinstalledToolBytes(Buffer.from("/__QUIN_TOOLS__"), rule("binary"), "/definitely/longer/path"),
    ).toThrow(PreinstalledToolRewriteError);
  });
});
