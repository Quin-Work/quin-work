import type { PluginOutputStyleRuntime } from "@quin/contracts";
import type { OutputStylePromptConfig } from "@quin/core";

/**
 * 选中的插件人设 → 输出风格（PRD-Quin-Work.md FR-19.18）。
 *
 * 配置里存的是**引用**（`<pluginId>:<名字>`），不是正文：插件更新人设后仍然生效，
 * 也不必把同一段提示词在配置里存第二份。这里负责把引用解析成可以注入的风格。
 *
 * 三条规则：
 *
 * 1. **解析不到就当作没选**（插件被卸载、名字被改）：回落到身份文件的 SOUL.md，
 *    而不是让会话起不来——人设是增强项。
 * 2. **只认启用中的插件**：`stylesById` 由插件加载结果构造，停用的插件根本不在里面。
 * 3. **优先级由调用方保证**：会话显式传的 `outputStyle` 高于这里的解析结果，
 *    身份文件只在两者都缺席时才顶上（builder 的既有链路）。
 */

export interface SelectedOutputStyleResolution {
  /** 解析出来的风格；引用缺席或解析不到时为 undefined。 */
  readonly style?: OutputStylePromptConfig;
  /** 引用了但没找到时的说明——调用方可以据此提示"所选人设已不存在"。 */
  readonly missingRef?: string;
}

export function resolveSelectedPluginOutputStyle(input: {
  readonly ref: string | undefined;
  readonly stylesById: Readonly<Record<string, PluginOutputStyleRuntime[]>> | undefined;
}): SelectedOutputStyleResolution {
  const ref = input.ref?.trim();
  if (!ref) return {};

  const styles = input.stylesById?.[ref.split(":")[0] ?? ""] ?? [];
  const match = styles.find((style) => style.id === ref);
  if (!match) {
    return { missingRef: ref };
  }

  return {
    style: {
      name: match.name,
      prompt: match.prompt,
      ...(match.keepCodingInstructions === undefined
        ? {}
        : { keepCodingInstructions: match.keepCodingInstructions }),
    },
  };
}
