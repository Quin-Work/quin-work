import { describe, expect, it } from "vitest";
import { shouldAllowPermissionRequest } from "../src/main/mediaPermission.js";

describe("媒体权限策略", () => {
  it("权限请求处理器（mediaTypes 数组）只放行音频", () => {
    expect(
      shouldAllowPermissionRequest({
        permission: "media",
        mediaTypes: ["audio"],
        webContentsType: "window",
      }),
    ).toBe(true);
    expect(
      shouldAllowPermissionRequest({
        permission: "media",
        mediaTypes: ["audio", "video"],
        webContentsType: "window",
      }),
    ).toBe(false);
    expect(
      shouldAllowPermissionRequest({ permission: "media", mediaTypes: ["video"], webContentsType: "window" }),
    ).toBe(false);
  });

  it("权限检查处理器（mediaType 单数）同样放行音频", () => {
    // 2026-12-15 回归：check 回调给的是单数 mediaType，只读复数会让枚举只剩占位设备。
    expect(
      shouldAllowPermissionRequest({
        permission: "media",
        mediaType: "audio",
        webContentsType: "window",
      }),
    ).toBe(true);
    expect(
      shouldAllowPermissionRequest({
        permission: "media",
        mediaType: "video",
        webContentsType: "window",
      }),
    ).toBe(false);
  });

  it("webview 与其它权限一律拒绝", () => {
    expect(
      shouldAllowPermissionRequest({ permission: "media", mediaTypes: ["audio"], webContentsType: "webview" }),
    ).toBe(false);
    expect(
      shouldAllowPermissionRequest({ permission: "notifications", mediaTypes: ["audio"], webContentsType: "window" }),
    ).toBe(false);
  });
});
