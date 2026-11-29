import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  resolveColorToken,
  type Rgba,
  type TokenSources,
} from "../../../scripts/native-tokens/generate.mts";

/**
 * 层级灰阶契约（DESIGN.md「Surface ladder」）。
 *
 * 挡的是一个**已经踩过**的坑：深色下 `.theme-zai-dark` 排在 `.dark` 之后，
 * 皮肤里的 `--color-background: #161616` / `--color-background-win-alt: #2b2b2b` 会
 * 静默覆盖 `.dark` 的层级值——只改 `.dark` 的人以为改完了，运行时左侧栏还是 #2b2b2b、
 * 画布还是 #161616，肉眼只能看到"颜色不对"，看不到"被谁覆盖"。浅色同理（`.theme-zai-light`）。
 *
 * 所以这里同时钉两件事：
 *   ① **运行时真实值**（`.dark` ∪ `.theme-zai-dark`、`@theme` ∪ `.theme-zai-light`）等于设计稿灰阶；
 *   ② **两块必须一致**：`.dark` 单独解析出来也得是同一套值，浅色 `@theme` 与 `.theme-zai-light` 同理。
 */

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../../..");

function readBlockVariables(css: string, selector: string): Map<string, string> {
  const variables = new Map<string, string>();
  const start = css.indexOf(`${selector} {`);
  if (start === -1) return variables;
  const end = css.indexOf("\n}", start);
  const block = css.slice(start, end === -1 ? undefined : end);
  for (const match of block.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gu)) {
    variables.set(match[1] as string, (match[2] as string).trim().replace(/\s+/gu, " "));
  }
  return variables;
}

async function loadStylesSources(): Promise<{
  darkEffective: TokenSources;
  darkOnly: TokenSources;
  lightBase: TokenSources;
  lightEffective: TokenSources;
}> {
  // 主题令牌已拆到 theme-tokens.css；层级契约要同时解析两份样式才能读到 :root / .dark。
  const stylesCss = [
    await readFile(join(repoRoot, "packages/ui/src/theme-tokens.css"), "utf8"),
    await readFile(join(repoRoot, "packages/ui/src/styles.css"), "utf8"),
  ].join("\n");
  const tailwindTheme = await readFile(
    join(repoRoot, "node_modules/tailwindcss/theme.css"),
    "utf8",
  );
  const base = readBlockVariables(tailwindTheme, "@theme default");
  const light = new Map([
    ...readBlockVariables(stylesCss, ":root"),
    // 浅色令牌写在 `@theme static` 块里（分割后仍是同一份 :root 层级）。
    ...readBlockVariables(stylesCss, "@theme static"),
    ...readBlockVariables(stylesCss, "@theme"),
  ]);
  const dark = new Map([...light, ...readBlockVariables(stylesCss, ".dark")]);
  const darkSkin = readBlockVariables(stylesCss, ".theme-zai-dark");
  const lightSkin = readBlockVariables(stylesCss, ".theme-zai-light");

  return {
    darkEffective: { base, light, dark: new Map([...dark, ...darkSkin]) },
    darkOnly: { base, light, dark },
    lightBase: { base, light, dark: light },
    lightEffective: { base, light: new Map([...light, ...lightSkin]), dark: new Map() },
  };
}

interface ExpectedColor {
  readonly alpha?: number;
  readonly hex: string;
  /** 黑/白基准不同（`neutral-950` = #0a0a0a，皮肤用 #0d0d0d）时允许的通道容差。 */
  readonly tolerance?: number;
}

function expectColor(
  sources: TokenSources,
  theme: "light" | "dark",
  layer: string,
  token: string,
  expected: ExpectedColor,
) {
  const actual = resolveColorToken(sources, token, theme);
  const expectedValue = parseExpected(expected);
  const label = `${layer} 的 --color-${token}`;
  assert.ok(
    Math.abs(actual.red - expectedValue.red) <= (expected.tolerance ?? 0) &&
      Math.abs(actual.green - expectedValue.green) <= (expected.tolerance ?? 0) &&
      Math.abs(actual.blue - expectedValue.blue) <= (expected.tolerance ?? 0),
    `${label} 应为 ${expected.hex}，实际 rgb(${actual.red}, ${actual.green}, ${actual.blue})`,
  );
  if (expected.alpha === undefined) {
    assert.equal(actual.alpha, 1, `${label} 的不透明度应为 1`);
    return;
  }
  assert.ok(
    Math.abs(actual.alpha - expected.alpha) <= 0.005,
    `${label} 的不透明度应为 ${expected.alpha}，实际 ${actual.alpha}`,
  );
}

function parseExpected(expected: ExpectedColor): Rgba {
  const hex = expected.hex;
  const value = Number.parseInt(hex.slice(1), 16);
  return {
    alpha: expected.alpha ?? 1,
    blue: value & 0xff,
    green: (value >> 8) & 0xff,
    red: (value >> 16) & 0xff,
  };
}

const DARK_LADDER: Record<string, ExpectedColor> = {
  background: { hex: "#171717" },
  "background-win-alt": { hex: "#1a1a1a" },
  sidebar: { hex: "#1a1a1a" },
  header: { hex: "#171717" },
  panel: { hex: "#171717" },
  card: { hex: "#262626" },
  popover: { hex: "#262626" },
  input: { hex: "#262626" },
  menu: { hex: "#262626" },
  tab: { hex: "#262626" },
  "tab-active": { hex: "#171717" },
  toast: { hex: "#262626" },
  tooltip: { hex: "#262626" },
  "terminal-bg": { hex: "#171717" },
  surface: { alpha: 0.04, hex: "#ffffff" },
  "surface-hover": { alpha: 0.1, hex: "#ffffff" },
  hover: { alpha: 0.1, hex: "#ffffff" },
  selected: { alpha: 0.1, hex: "#ffffff" },
};

const LIGHT_LADDER: Record<string, ExpectedColor> = {
  background: { hex: "#fafafa" },
  "background-win-alt": { hex: "#f5f5f5" },
  sidebar: { hex: "#f5f5f5" },
  header: { hex: "#fafafa" },
  panel: { hex: "#fafafa" },
  card: { hex: "#ffffff" },
  popover: { hex: "#ffffff" },
  input: { hex: "#ffffff" },
  menu: { hex: "#ffffff" },
  tab: { hex: "#f5f5f5" },
  "tab-active": { hex: "#ffffff" },
  toast: { hex: "#ffffff" },
  tooltip: { hex: "#f5f5f5" },
  surface: { alpha: 0.03, hex: "#0a0a0a", tolerance: 4 },
  "surface-hover": { alpha: 0.08, hex: "#0a0a0a", tolerance: 4 },
  hover: { alpha: 0.08, hex: "#0a0a0a", tolerance: 4 },
  selected: { alpha: 0.08, hex: "#0a0a0a", tolerance: 4 },
};

test("深色运行时层级：`.dark` ∪ `.theme-zai-dark` 给出的就是设计稿灰阶", async () => {
  const { darkEffective } = await loadStylesSources();
  for (const [token, expected] of Object.entries(DARK_LADDER)) {
    expectColor(darkEffective, "dark", "深色（运行时）", token, expected);
  }
});

test("深色皮肤不许偷偷覆盖：单独解析 `.dark` 也是同一套灰阶", async () => {
  const { darkOnly } = await loadStylesSources();
  for (const [token, expected] of Object.entries(DARK_LADDER)) {
    expectColor(darkOnly, "dark", "深色（.dark 单独）", token, expected);
  }
});

test("浅色运行时层级：`@theme` ∪ `.theme-zai-light` 是深色的镜像换算", async () => {
  const { lightEffective } = await loadStylesSources();
  for (const [token, expected] of Object.entries(LIGHT_LADDER)) {
    expectColor(lightEffective, "light", "浅色（运行时）", token, expected);
  }
});

test("浅色皮肤同样不许覆盖：单独解析 `@theme` 基座是同一套灰阶", async () => {
  const { lightBase } = await loadStylesSources();
  for (const [token, expected] of Object.entries(LIGHT_LADDER)) {
    expectColor(lightBase, "light", "浅色（@theme 基座）", token, expected);
  }
});
