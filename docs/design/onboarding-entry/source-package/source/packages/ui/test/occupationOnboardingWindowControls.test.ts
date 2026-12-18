import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Windows/Linux 桌面端引导全屏覆盖主界面（含自绘标题栏），期间必须补上
 * 最小化/最大化/关闭按钮，否则用户无法操作窗口。源码断言守住两点：
 * ① OccupationOnboarding 渲染 DesktopWindowControls 且受 showWindowControls 控制；
 * ② Root 按主界面同款条件（Windows/Linux 自绘、macOS 系统红绿灯）传入。
 */
describe("onboarding 窗口控制按钮", () => {
  it("OccupationOnboarding 顶栏渲染 DesktopWindowControls（受 prop 控制）", async () => {
    const source = await readFile(
      resolve(__dirname, "../src/onboarding/OccupationOnboarding.tsx"),
      "utf-8",
    );
    expect(source).toContain("showWindowControls?: boolean;");
    // 窗控容器已改用逻辑属性（end/me），但仍必须由 showWindowControls 条件包裹。
    expect(source).toMatch(
      /\{showWindowControls \? \(\s*<div className="absolute end-1 top-1[^"]*">\s*<DesktopWindowControls \/>/,
    );
  });

  it("引导页与设置页使用相同的逻辑属性窗控布局", async () => {
    const [onboardingSource, settingsSource] = await Promise.all(
      ["onboarding/OccupationOnboarding.tsx", "SettingsPage.tsx"].map((file) =>
        readFile(resolve(__dirname, "../src", file), "utf-8"),
      ),
    );
    // 两页各自的 inset 值计入不同的外层留白，但都必须使用 end/me 逻辑属性，
    // 并保持 h-12、items-center、px-2 的同一套窗控尺寸与内边距。
    expect(onboardingSource).toMatch(
      /className="absolute end-1 top-1 z-30 mt-px me-px flex h-12 items-center px-2"/,
    );
    expect(settingsSource).toMatch(
      /className="absolute end-2 top-2 z-30 mt-px me-px flex h-12 items-center gap-0\.5 px-2/,
    );
    for (const source of [onboardingSource, settingsSource]) {
      expect(source).not.toMatch(/className="absolute (?:right|left)-/);
    }
  });

  it("Root 按与主界面一致的条件传入 showWindowControls", async () => {
    const root = await readFile(resolve(__dirname, "../src/Root.tsx"), "utf-8");
    const titleBar = await readFile(
      resolve(__dirname, "../src/app-shell/WorkspaceTitleBar.tsx"),
      "utf-8",
    );
    expect(root).toContain(
      "showWindowControls={Boolean(isWindowsDesktop || (isDesktop && !isMacDesktop))}",
    );
    // 主界面窗控已迁到 40px 标题栏：判定统一走 shouldRenderWindowControls，
    // 并使用 32×32 的 titleBar 变体（引导页仍保留自己的绝对定位窗控）。
    expect(titleBar).toContain("shouldRenderWindowControls(");
    expect(titleBar).toContain('variant="titleBar"');
  });
});
it("首次引导先渲染个人/企业入口，再进入既有偏好向导", async () => {
  const source = await readFile(
    resolve(__dirname, "../src/onboarding/OccupationOnboarding.tsx"),
    "utf-8",
  );
  expect(source).toContain(
    'import { OnboardingEntryScreen } from "@/onboarding/OnboardingEntryScreen.js";',
  );
  expect(source).toContain(
    "const showEntryScreen = onboardingVisible && !requested && !entryCompleted;",
  );
  expect(source).toMatch(/if \(showEntryScreen\) \{[\s\S]*<OnboardingEntryScreen/);
});
