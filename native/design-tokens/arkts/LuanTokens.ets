// 由 scripts/build-native-tokens.mts 生成，勿手改（改令牌请改 packages/ui/src/styles.css）。
// 令牌真相源：packages/ui/src/styles.css（+ Tailwind 默认调色板作为基底）
// 注意：ArkUI 的颜色字面量是 #AARRGGBB（与 CSS 的 #RRGGBBAA 相反），这里已经转换过。

export const LuanColors: Record<string, string> = {
  background: "#fffafafa",
  backgroundDark: "#ff171717",
  foreground: "#ff404040",
  foregroundDark: "#ffe5e5e5",
  foregroundSubtle: "#99404040",
  foregroundSubtleDark: "#99e5e5e5",
  foregroundSubtlest: "#66404040",
  foregroundSubtlestDark: "#4de5e5e5",
  card: "#ffffffff",
  cardDark: "#ff262626",
  cardBorder: "#1a0a0a0a",
  cardBorderDark: "#1afafafa",
  cardSelected: "#ffe5e5e5",
  cardSelectedDark: "#ff404040",
  popover: "#ffffffff",
  popoverDark: "#ff262626",
  popoverForeground: "#ff404040",
  popoverForegroundDark: "#ffe5e5e5",
  surface: "#080a0a0a",
  surfaceDark: "#0affffff",
  surfaceHover: "#140a0a0a",
  surfaceHoverDark: "#1affffff",
  border: "#1a0a0a0a",
  borderDark: "#1afafafa",
  borderHover: "#330a0a0a",
  borderHoverDark: "#4dfafafa",
  primary: "#ff0a0a0a",
  primaryDark: "#fffafafa",
  primaryForeground: "#fffafafa",
  primaryForegroundDark: "#ff0a0a0a",
  accent: "#fff0f9ff",
  accentDark: "#80052f4a",
  hover: "#140a0a0a",
  hoverDark: "#1affffff",
  selected: "#140a0a0a",
  selectedDark: "#1affffff",
  header: "#fffafafa",
  headerDark: "#ff171717",
  panel: "#fffafafa",
  panelDark: "#ff171717",
  sidebar: "#fff5f5f5",
  sidebarDark: "#ff1a1a1a",
  brand: "#ff00bcff",
  brandDark: "#ff00a6f4",
  findHighlight: "#fffde68a",
  findHighlightDark: "#ff713f12",
  findHighlightActive: "#fffacc15",
  findHighlightActiveDark: "#ffa16207",
};

export const LuanRadius: Record<string, number> = {
  xs: 2,
  sm: 4,
  md: 6,
  lg: 8,
  xl: 12,
  _2xl: 16,
};

export const LuanTextSize: Record<string, number> = {
  xl: 18,
  lg: 16,
  base: 14,
  caption: 13,
  sm: 12,
  xs: 10,
  _2xs: 9,
};

export const LuanFonts = {
  mono: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", monospace",
  sans: "ui-sans-serif, system-ui, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji'",
} as const;
