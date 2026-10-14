import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { buildOutputs } from "../../../scripts/build-native-tokens.mts";
import {
  COLOR_TOKENS,
  RADIUS_TOKENS,
  TEXT_TOKENS,
  loadDesignTokens,
  oklchToRgba,
  parseColorLiteral,
  resolveColorToken,
  resolveLength,
  toCamelCase,
  type TokenSources,
} from "../../../scripts/native-tokens/generate.mts";

/**
 * 原生端设计令牌 codegen（PRD FR-8.22 + FR-8.25）。
 *
 * 这组用例挡的是三类"没人会报 bug、但所有人都会觉得不对"的问题：
 *   ① **颜色算错**：oklch → sRGB 的转换、`color-mix(..., transparent)` 的透明度缩放、
 *      ArkUI 的 `#AARRGGBB`（和 CSS 的 `#RRGGBBAA` 正好相反）；
 *   ② **解析悄悄降级**：解不出来时"猜一个近似色"，三端各错一点且无从发现；
 *   ③ **生成物与真相源漂移**：改了 `styles.css` 忘了重跑，或有人手改生成物。
 */

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const tokensRoot = join(repoRoot, "native", "design-tokens");

function sources(entries: {
  base?: Record<string, string>;
  dark?: Record<string, string>;
  light?: Record<string, string>;
}): TokenSources {
  return {
    base: new Map(Object.entries(entries.base ?? {})),
    dark: new Map(Object.entries(entries.dark ?? {})),
    light: new Map(Object.entries(entries.light ?? {})),
  };
}

test("oklch → sRGB：白/黑/中灰的转换必须准（Tailwind 的调色板全是 oklch）", () => {
  assert.deepEqual(oklchToRgba("oklch(100% 0 0)", 1), {
    alpha: 1,
    blue: 255,
    green: 255,
    red: 255,
  });
  assert.deepEqual(oklchToRgba("oklch(0% 0 0)", 1), { alpha: 1, blue: 0, green: 0, red: 0 });
  const gray = oklchToRgba("oklch(55.6% 0 0)", 1);
  assert.ok(Math.abs(gray.red - 120) <= 6, `中灰应接近 120，得到 ${gray.red}`);
  assert.equal(gray.red, gray.blue, "无彩色的三个通道必须相等");
});

test("颜色字面量：hex 三/六/八位与 rgb() 都认；十六进制里的 alpha 不能丢", () => {
  assert.deepEqual(parseColorLiteral("#fff"), { alpha: 1, blue: 255, green: 255, red: 255 });
  assert.deepEqual(parseColorLiteral("#123456"), { alpha: 1, blue: 86, green: 52, red: 18 });
  const withAlpha = parseColorLiteral("#00000080");
  assert.ok(Math.abs((withAlpha?.alpha ?? 0) - 0.5) < 0.01, "八位 hex 的 alpha 是最后一字节");
  assert.deepEqual(parseColorLiteral("rgba(10, 20, 30, 0.4)"), {
    alpha: 0.4,
    blue: 30,
    green: 20,
    red: 10,
  });
  assert.equal(parseColorLiteral("var(--color-x)"), undefined, "var 交给解析器，不是字面量");
});

test("令牌解析：var 链 + 与透明混合只缩放 alpha，颜色分量不变", () => {
  const map = sources({
    base: { "--color-neutral-50": "oklch(98.5% 0 0)" },
    dark: { "--color-background": "var(--color-neutral-950)" },
    light: {
      "--color-background": "var(--color-neutral-50)",
      "--color-border": "color-mix(in oklab, var(--color-neutral-950) 10%, transparent)",
      "--color-neutral-950": "oklch(14.5% 0 0)",
    },
  });

  assert.equal(resolveColorToken(map, "background", "light").red, 250, "neutral-50 = #fafafa");
  // neutral-950 = #0a0a0a：oklch 的 14.5% 落在 sRGB 的 10（这条换算对了，深色底才不会是灰的）。
  assert.equal(resolveColorToken(map, "background", "dark").red, 10, "深色走 .dark 里的声明");

  const border = resolveColorToken(map, "border", "light");
  assert.ok(Math.abs(border.alpha - 0.1) < 0.001, "10% 的混合就是 10% 的不透明度");
  assert.equal(
    border.red,
    resolveColorToken(map, "background", "dark").red,
    "分量取自被混合的颜色",
  );
});

test("解析失败一律抛错：未定义引用、循环引用、解不出的值都不许猜", () => {
  const missing = sources({ light: { "--color-x": "var(--color-nope)" } });
  assert.throws(() => resolveColorToken(missing, "x", "light"), /未定义/u);

  const cyclic = sources({
    light: { "--color-a": "var(--color-b)", "--color-b": "var(--color-a)" },
  });
  assert.throws(() => resolveColorToken(cyclic, "a", "light"), /循环|过深/u);

  const broken = sources({ light: { "--color-y": "color-mix(in srgb, red 50%, blue)" } });
  assert.throws(() => resolveColorToken(broken, "y", "light"), /无法解析/u);

  const unknown = sources({ light: {} });
  assert.throws(() => resolveColorToken(unknown, "不存在", "light"), /不存在/u);
});

test("长度解析：calc 的运算符两侧必须有空白，否则 var 名字里的连字符会被当减号", () => {
  const map = sources({ light: { "--ui-font-size": "14px" } });
  assert.deepEqual(resolveLength(map, "var(--ui-font-size)", "x"), { unit: "px", value: 14 });
  assert.deepEqual(resolveLength(map, "calc(var(--ui-font-size) + 4px)", "x"), {
    unit: "px",
    value: 18,
  });
  assert.deepEqual(resolveLength(map, "calc(var(--ui-font-size) - 5px)", "x"), {
    unit: "px",
    value: 9,
  });
  assert.deepEqual(resolveLength(map, "0.09em", "x"), { unit: "em", value: 0.09 });
  assert.deepEqual(resolveLength(map, "1rem", "x"), { unit: "px", value: 16 });
  assert.throws(() => resolveLength(map, "12pt", "x"), /无法解析/u);
});

test("ArkUI 的颜色是 #AARRGGBB（与 CSS 相反）：转错了三端颜色全错", async () => {
  const contract = JSON.parse(await readFile(join(tokensRoot, "contract.json"), "utf8")) as {
    colors: Record<string, { dark: { alpha: number; blue: number; green: number; red: number } }>;
  };
  const arkts = await readFile(join(tokensRoot, "arkts/QuinTokens.ets"), "utf8");

  const border = contract.colors.border?.dark;
  assert.ok(border !== undefined);
  const hex = (value: number): string => value.toString(16).padStart(2, "0");
  const expected = `#${hex(Math.round(border.alpha * 255))}${hex(border.red)}${hex(border.green)}${hex(border.blue)}`;
  assert.match(arkts, new RegExp(`borderDark: "${expected}"`, "u"), "alpha 必须在最前面");
});

test("三端文件都覆盖全部令牌，且生成是确定性的", async () => {
  const tokens = await loadDesignTokens(repoRoot);
  const first = buildOutputs(tokens);
  const second = buildOutputs(tokens);
  assert.deepEqual(
    first.map((output) => output.contents),
    second.map((output) => output.contents),
    "同一份真相源必须生成同一份结果（否则 CI 会随机红）",
  );

  const swift = first.find((output) => output.file.endsWith(".swift"))?.contents ?? "";
  const kotlin = first.find((output) => output.file.endsWith(".kt"))?.contents ?? "";
  const arkts = first.find((output) => output.file.endsWith(".ets"))?.contents ?? "";
  for (const file of [swift, kotlin, arkts]) {
    for (const token of COLOR_TOKENS) {
      assert.ok(file.includes(toCamelCase(token)), `生成物缺少颜色令牌 ${token}`);
    }
    for (const token of [...RADIUS_TOKENS, ...TEXT_TOKENS]) {
      assert.ok(file.includes(` ${toCamelCase(token)}`), `生成物缺少尺寸令牌 ${token}`);
    }
  }
  assert.match(swift, /import SwiftUI/u);
  assert.match(kotlin, /import androidx\.compose\.ui\.graphics\.Color/u);
});

test("漂移检测（FR-8.25）：仓库里的生成物必须与真相源逐字节一致", async () => {
  const tokens = await loadDesignTokens(repoRoot);
  for (const output of buildOutputs(tokens)) {
    const onDisk = await readFile(join(tokensRoot, output.file), "utf8");
    assert.equal(
      onDisk,
      output.contents,
      `${output.file} 与 styles.css 不一致：跑 \`pnpm native:tokens\` 重新生成`,
    );
  }
});

test("令牌清单本身就是承诺：颜色/圆角/字号都非空且不含内部实现细节", () => {
  assert.ok(COLOR_TOKENS.length >= 20, "颜色令牌太少，八成是漏了语义层");
  assert.equal(new Set(COLOR_TOKENS).size, COLOR_TOKENS.length, "清单里不该有重复");
  for (const token of COLOR_TOKENS) {
    assert.match(token, /^[a-z0-9-]+$/u);
    assert.equal(
      token.includes("node") || token.includes("trajectory"),
      false,
      "工作流/轨迹这类内部变量不该进对外契约",
    );
  }
});
