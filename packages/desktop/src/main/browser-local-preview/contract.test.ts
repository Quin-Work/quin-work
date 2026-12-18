import { describe, expect, it, vi } from "vitest";
import { mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

// index.ts 会 import electron（协议安装与 IPC 注册）；契约测试只验证纯逻辑，宿主 API 打桩。
vi.mock("electron", () => ({
  BrowserWindow: { fromWebContents: vi.fn() },
  ipcMain: { handle: vi.fn() },
  net: { fetch: vi.fn() },
  webContents: { fromId: vi.fn() },
}));

import { BROWSER_LOCAL_PREVIEW_SCHEME } from "@quin/shared";

import { createBrowserLocalPreview } from "./index.js";

describe("browser-local-preview contract", () => {
  it("非 file URL 原样返回，不授予任何新权限", async () => {
    const preview = createBrowserLocalPreview();
    await expect(preview.resolveNavigation("https://example.com/a")).resolves.toBe(
      "https://example.com/a",
    );
  });

  it("只接受本地 HTML，其它扩展名直接拒绝", async () => {
    const preview = createBrowserLocalPreview();
    await expect(preview.resolveNavigation("file:///tmp/notes.txt")).rejects.toThrow(
      /Only local HTML/,
    );
  });

  it("拒绝带 host 的 file URL（UNC / 网络共享）", async () => {
    const preview = createBrowserLocalPreview();
    await expect(preview.resolveNavigation("file://server/share/index.html")).rejects.toThrow(
      /Only local HTML/,
    );
  });

  it("签名不匹配的预览请求返回 403", async () => {
    const preview = createBrowserLocalPreview();
    const response = await preview.respond(
      new Request(
        `${BROWSER_LOCAL_PREVIEW_SCHEME}://${"0".repeat(64)}/${encodeURIComponent("file:///tmp/")}/index.html`,
      ),
    );
    expect(response.status).toBe(403);
  });

  it("拒绝非 GET/HEAD 方法", async () => {
    const preview = createBrowserLocalPreview();
    const response = await preview.respond(
      new Request(`${BROWSER_LOCAL_PREVIEW_SCHEME}://${"0".repeat(64)}/x/index.html`, {
        method: "POST",
      }),
    );
    expect(response.status).toBe(405);
  });

  it("还原验签后的 HTML 源文件", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-preview-src-"));
    try {
      const html = join(dir, "index.html");
      await writeFile(html, "<html></html>");
      const preview = createBrowserLocalPreview();
      const previewUrl = await preview.resolveNavigation(pathToFileURL(html).href);

      await expect(preview.sourceUrl(previewUrl)).resolves.toBe(
        pathToFileURL(await realpath(html)).href,
      );
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("sourceUrl 对非预览地址、伪造签名与非 HTML 一律为 null", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-preview-src-"));
    try {
      const html = join(dir, "index.html");
      const css = join(dir, "app.css");
      await writeFile(html, "<html></html>");
      await writeFile(css, "body{}");
      const preview = createBrowserLocalPreview();
      const previewUrl = await preview.resolveNavigation(pathToFileURL(html).href);

      // 非预览协议。
      await expect(preview.sourceUrl("https://example.com/index.html")).resolves.toBeNull();
      // 伪造签名（hostname 必须是 64 位 hex，但不对应这个根目录）。
      const forged = new URL(previewUrl);
      forged.hostname = "0".repeat(64);
      await expect(preview.sourceUrl(forged.href)).resolves.toBeNull();
      // 签名覆盖根目录而非路径段：同 origin 下把最后一段换成 CSS 也必须拒绝。
      const cssPreviewUrl = previewUrl.replace(/index\.html([?#].*)?$/, "app.css$1");
      await expect(preview.sourceUrl(cssPreviewUrl)).resolves.toBeNull();
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
