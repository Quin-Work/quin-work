import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { resolveUpdateButtonResponsiveClasses } from "@/updateStatusButtonLayout.js";

function readSource(path: string) {
  return readFileSync(resolve(process.cwd(), path), "utf8");
}

describe("updateStatusButtonLayout", () => {
  it("macOS 使用 240px 阈值，默认 256px 侧栏可显示「更新」文字", () => {
    const mac = resolveUpdateButtonResponsiveClasses({ isMacDesktop: true, isWindowsDesktop: false });
    expect(mac.expandWidthClass).toContain("@min-[240px]/topoverlayer");
    expect(mac.revealTextClass.every((className) => className.includes("@min-[240px]/topoverlayer"))).toBe(
      true,
    );
  });

  it("Windows 与 Linux 共用 216px 阈值", () => {
    const windows = resolveUpdateButtonResponsiveClasses({
      isMacDesktop: false,
      isWindowsDesktop: true,
    });
    const linux = resolveUpdateButtonResponsiveClasses({
      isMacDesktop: false,
      isWindowsDesktop: false,
    });
    expect(windows.expandWidthClass).toContain("@min-[216px]/topoverlayer");
    expect(linux).toEqual(windows);
  });
});

describe("WorkspaceTitleBar update entry wiring", () => {
  it("WorkspaceShellLayout 把更新状态传给当前全宽标题栏", () => {
    const layoutSource = readSource("packages/ui/src/app-shell/WorkspaceShellLayout.tsx");
    const titleBarIndex = layoutSource.indexOf("<WorkspaceTitleBar");
    expect(titleBarIndex).toBeGreaterThan(-1);
    const titleBarBlock = layoutSource.slice(titleBarIndex, layoutSource.indexOf("/>", titleBarIndex));
    expect(titleBarBlock).toContain("updateReadyVersion={updateReadyVersion}");
    expect(titleBarBlock).toContain("updateState={updateState}");
  });

  it("可用更新 toast 提供直达更新窗口的动作", () => {
    const effectsSource = readSource("packages/ui/src/root/useRootPlatformEffects.ts");
    expect(effectsSource).toContain('id: "update.toast.availableAction"');
    expect(effectsSource).toContain("platform.openUpdateStatusWindow");
  });
});
