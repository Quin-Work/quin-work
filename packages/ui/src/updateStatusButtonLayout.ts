// 标题栏更新入口与旧版左上浮层共用同一套容器查询文案展开规则：
// - macOS 需要让出红绿灯安全区（96px）加侧栏切换/前进/后退，默认 256px 侧栏在 240px 起就能放下
//   「更新」文字；超过该阈值后不再只显示图标。
// - Windows / Linux 为自绘标题栏，左侧只有 Logo 与导航按钮，统一使用 216px 阈值。
export function resolveUpdateButtonResponsiveClasses({
  isMacDesktop,
}: {
  isMacDesktop: boolean;
  isWindowsDesktop: boolean;
}) {
  // Tailwind 只能收集源码里出现的完整类名。
  // 之前把容器查询前缀拼成 `${responsiveExpandClass}:...` 后，
  // Windows 分支对应的 `@min-[200px]/topoverlayer:*` 根本不会进最终 CSS，
  // 表现出来就是平台判断“看起来没生效”。
  if (isMacDesktop) {
    return {
      expandWidthClass: "@min-[240px]/topoverlayer:w-auto",
      hideIconClass: "@min-[240px]/topoverlayer:hidden",
      revealTextClass: [
        "@min-[240px]/topoverlayer:opacity-100",
        "@min-[240px]/topoverlayer:w-auto",
        "@min-[240px]/topoverlayer:relative",
      ],
    };
  }

  // Linux 与 Windows 同构：标题栏左侧从 Logo/侧栏切换开始，没有 macOS 红绿灯安全区。
  return {
    expandWidthClass: "@min-[216px]/topoverlayer:w-auto",
    hideIconClass: "@min-[216px]/topoverlayer:hidden",
    revealTextClass: [
      "@min-[216px]/topoverlayer:opacity-100",
      "@min-[216px]/topoverlayer:w-auto",
      "@min-[216px]/topoverlayer:relative",
    ],
  };
}
