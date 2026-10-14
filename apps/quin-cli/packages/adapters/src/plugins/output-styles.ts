import { readFileSync, readdirSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import type { PluginDiagnostic, PluginDiagnosticCode, PluginManifest } from "@quin/contracts";
import { scanIdentityText, type IdentityScanHit } from "@quin/identity";
import { isRecord, resolveInside } from "./helpers.js";
import { readMarkdownFrontmatter } from "./markdown-frontmatter.js";

/**
 * 插件分发人设（PRD-Quin-Work.md FR-19.18 / 19.19 / 19.22），规格见同目录 `SPEC-output-styles.md`。
 *
 * 三条边界：
 * 1. **插件是外部输入**：名字、正文都有上限，越界**拒绝**而不是截断——半句人设比没有人设更糟；
 * 2. **不静默**：每一项被跳过的声明都留下 `plugin_output_style_invalid` 诊断；
 * 3. **只加载不裁决**：优先级（设置页 > SOUL.md > 插件风格）由装配层决定，这里只报"声明了什么"。
 */

/** 名字上限：够写清楚，又不至于把 UI 撑坏。 */
const MAX_STYLE_NAME_LENGTH = 64;
/** prompt 上限：插件不该有机会把 system prompt 撑爆。 */
const MAX_STYLE_PROMPT_LENGTH = 20_000;
const OUTPUT_STYLE_FILE_EXTENSION = ".md";

export interface LoadedOutputStyle {
  /** `插件 id:风格名`，用作选择与展示的稳定键。 */
  readonly id: string;
  readonly name: string;
  readonly description?: string;
  readonly prompt: string;
  readonly keepCodingInstructions?: boolean;
  /** 来源（FR-19.22）：插件 id + 声明位置，UI 要能标出来。 */
  readonly source: {
    readonly pluginId: string;
    readonly path?: string;
    readonly kind: "manifest" | "file";
  };
  /** 软策略扫描命中（FR-19.19）：**只警告不拒绝**，与身份文件同一套模式。 */
  readonly scanHits: readonly IdentityScanHit[];
}

export function loadPluginOutputStyles(input: {
  readonly rootPath: string;
  readonly pluginId: string;
  readonly manifest: PluginManifest | null;
  readonly diagnostics?: PluginDiagnostic[];
}): LoadedOutputStyle[] {
  const raw = input.manifest?.outputStyles;
  if (raw === undefined || raw === null) return [];

  if (typeof raw === "string") {
    return loadFromDirectory(input, raw);
  }
  if (Array.isArray(raw)) {
    return loadFromArray(input, raw);
  }
  if (isRecord(raw)) {
    return loadFromRecord(input, raw);
  }

  pushDiagnostic(input, {
    code: "plugin_output_style_invalid",
    message: `outputStyles 声明形式无法识别（应为数组、对象映射或目录路径）：${typeof raw}`,
  });
  return [];
}

function loadFromArray(
  input: { rootPath: string; pluginId: string; diagnostics?: PluginDiagnostic[] },
  raw: readonly unknown[],
): LoadedOutputStyle[] {
  const styles: LoadedOutputStyle[] = [];
  for (const [index, entry] of raw.entries()) {
    if (!isRecord(entry)) {
      pushDiagnostic(input, {
        code: "plugin_output_style_invalid",
        message: `outputStyles[${index}] 不是对象，已跳过。`,
      });
      continue;
    }
    const style = buildStyle(input, {
      name: entry.name,
      description: entry.description,
      prompt: entry.prompt,
      keepCodingInstructions: entry.keepCodingInstructions,
      path: undefined,
      location: `outputStyles[${index}]`,
    });
    if (style) styles.push(style);
  }
  return styles;
}

function loadFromRecord(
  input: { rootPath: string; pluginId: string; diagnostics?: PluginDiagnostic[] },
  raw: Record<string, unknown>,
): LoadedOutputStyle[] {
  const styles: LoadedOutputStyle[] = [];
  for (const [name, value] of Object.entries(raw)) {
    const record = isRecord(value) ? value : undefined;
    const style = buildStyle(input, {
      // 字符串值 = 直接写 prompt 的简写；对象值里的 name 允许覆盖键名（键名是"默认名"）。
      name: record?.name ?? name,
      description: record?.description,
      prompt: record ? record.prompt : value,
      keepCodingInstructions: record?.keepCodingInstructions,
      path: undefined,
      location: `outputStyles.${name}`,
    });
    if (style) styles.push(style);
  }
  return styles;
}

function loadFromDirectory(
  input: { rootPath: string; pluginId: string; diagnostics?: PluginDiagnostic[] },
  rawDirectory: string,
): LoadedOutputStyle[] {
  const resolved = resolveInside(input.rootPath, rawDirectory);
  if (!resolved || !isDirectory(resolved)) {
    pushDiagnostic(input, {
      code: "plugin_component_path_invalid",
      message: `outputStyles 目录不存在或越出插件根目录：${rawDirectory}`,
      path: rawDirectory,
    });
    return [];
  }

  const styles: LoadedOutputStyle[] = [];
  for (const entry of readdirSync(resolved).sort()) {
    if (!entry.endsWith(OUTPUT_STYLE_FILE_EXTENSION)) continue;
    const filePath = join(resolved, entry);
    if (!isFile(filePath)) continue;

    let content: string;
    try {
      content = readFileSync(filePath, "utf8");
    } catch (error) {
      pushDiagnostic(input, {
        code: "plugin_output_style_invalid",
        message: `读取失败：${error instanceof Error ? error.message : String(error)}`,
        path: filePath,
      });
      continue;
    }

    const frontmatter = readMarkdownFrontmatter(filePath);
    const style = buildStyle(input, {
      // 没写 frontmatter name 时用文件名当名字：作者少写一个字段不该让整份人设消失。
      name: frontmatter.name ?? basename(entry, OUTPUT_STYLE_FILE_EXTENSION),
      description: frontmatter.description,
      prompt: stripFrontmatter(content),
      keepCodingInstructions: readBooleanFrontmatter(content, "keepCodingInstructions"),
      path: filePath,
      location: entry,
    });
    if (style) styles.push(style);
  }
  return styles;
}

function buildStyle(
  input: { rootPath: string; pluginId: string; diagnostics?: PluginDiagnostic[] },
  candidate: {
    name: unknown;
    description: unknown;
    prompt: unknown;
    keepCodingInstructions: unknown;
    path: string | undefined;
    location: string;
  },
): LoadedOutputStyle | null {
  const name = typeof candidate.name === "string" ? candidate.name.trim() : "";
  if (name.length === 0 || name.length > MAX_STYLE_NAME_LENGTH) {
    pushDiagnostic(input, {
      code: "plugin_output_style_invalid",
      message: `${candidate.location}：名字为空或超过 ${MAX_STYLE_NAME_LENGTH} 字符，已跳过。`,
      ...(candidate.path === undefined ? {} : { path: candidate.path }),
    });
    return null;
  }

  const prompt = typeof candidate.prompt === "string" ? candidate.prompt.trim() : "";
  if (prompt.length === 0) {
    pushDiagnostic(input, {
      code: "plugin_output_style_invalid",
      message: `${candidate.location}：prompt 为空，已跳过。`,
      ...(candidate.path === undefined ? {} : { path: candidate.path }),
    });
    return null;
  }
  if (prompt.length > MAX_STYLE_PROMPT_LENGTH) {
    // 越界**拒绝**而不是截断：半句人设会让模型按不完整的规则工作，作者却以为生效了。
    pushDiagnostic(input, {
      code: "plugin_output_style_invalid",
      message: `${candidate.location}：prompt 超过 ${MAX_STYLE_PROMPT_LENGTH} 字符，已跳过。`,
      ...(candidate.path === undefined ? {} : { path: candidate.path }),
    });
    return null;
  }

  const description =
    typeof candidate.description === "string" && candidate.description.trim().length > 0
      ? candidate.description.trim()
      : undefined;

  return {
    id: `${input.pluginId}:${name}`,
    name,
    ...(description === undefined ? {} : { description }),
    prompt,
    ...(typeof candidate.keepCodingInstructions === "boolean"
      ? { keepCodingInstructions: candidate.keepCodingInstructions }
      : {}),
    source: {
      pluginId: input.pluginId,
      kind: candidate.path === undefined ? "manifest" : "file",
      ...(candidate.path === undefined ? {} : { path: candidate.path }),
    },
    scanHits: scanIdentityText(prompt),
  };
}

function pushDiagnostic(
  input: { pluginId: string; diagnostics?: PluginDiagnostic[] },
  diagnostic: { code: PluginDiagnosticCode; message: string; path?: string },
): void {
  input.diagnostics?.push({
    code: diagnostic.code,
    message: diagnostic.message,
    pluginId: input.pluginId,
    severity: "warning",
    ...(diagnostic.path === undefined ? {} : { path: diagnostic.path }),
  });
}

/** 去掉开头的 frontmatter 块，只留正文（正文里再出现 `---` 不影响）。 */
function stripFrontmatter(content: string): string {
  if (!content.startsWith("---")) return content;
  const end = content.indexOf("\n---", 3);
  if (end < 0) return content;
  return content.slice(end + 4);
}

function readBooleanFrontmatter(content: string, key: string): boolean | undefined {
  const match = new RegExp(`^${key}:[ \\t]*(true|false)[ \\t]*$`, "mu").exec(content);
  if (!match) return undefined;
  return match[1] === "true";
}

function isDirectory(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

function isFile(path: string): boolean {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}
