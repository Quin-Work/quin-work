import { readPluginUiStyleVariables } from "@/plugin-ui/hostPrimitives.js";
import { GEN_UI_STYLE_CONTEXT_KEY, genUiStyleVariablesSchema } from "@quin/shared/gen-ui";
import { McpUiHostStylesSchema } from "@modelcontextprotocol/ext-apps";

/** Gen UI 控件专用色：标准 MCP primary 带品牌强调语义，Gen UI 独立投影不连带改变图表和链接。 */
const GEN_UI_CONTROL_TOKENS = [
  "primary",
  "primary-foreground",
  "secondary",
  "foreground-subtlest",
  "card",
  "card-border",
  "input",
  "input-focused",
  "input-border",
  "input-border-hover",
  "input-border-focused",
  "hover",
  "selected",
  "border",
  "border-hover",
] as const;

/**
 * 主题投影：标准 styles.variables 只放 SDK 枚举键；控件色经 `quin/genUiStyles`
 * 独立上下文传给沙箱（沙箱侧按同一 schema 校验）。
 */
export function readGenUiStyleContext() {
  const variables = readPluginUiStyleVariables();
  // 非 DOM 环境（单测、SSR）读不到主题：控件色为空、字号落兜底。
  const root =
    typeof document !== "undefined" && typeof getComputedStyle === "function"
      ? getComputedStyle(document.documentElement)
      : undefined;
  const size = Number.parseFloat(root?.getPropertyValue("--ui-font-size") ?? "") || 14;
  const controls = Object.fromEntries(
    GEN_UI_CONTROL_TOKENS.flatMap((token) => {
      const value = root?.getPropertyValue(`--color-${token}`).trim() ?? "";
      return value ? [[`--gen-ui-${token}`, value]] : [];
    }),
  );
  return {
    // SDK 严格校验标准 variables 的枚举键；专用颜色走既有扩展上下文，避免握手失败。
    [GEN_UI_STYLE_CONTEXT_KEY]: genUiStyleVariablesSchema.parse(controls),
    styles: {
      variables: McpUiHostStylesSchema.shape.variables.unwrap().parse({
        ...variables,
        "--font-text-md-size": `${size}px`,
        "--font-text-sm-size": `${Math.max(11, size - 2)}px`,
        "--font-heading-xs-size": `${size}px`,
        "--font-heading-sm-size": `${size + 2}px`,
        "--font-heading-md-size": `${size + 4}px`,
      }),
    },
  };
}
