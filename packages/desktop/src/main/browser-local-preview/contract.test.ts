import { describe, expect, it, vi } from "vitest";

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
});
