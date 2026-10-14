import { isMap, parse as parseYaml, parseDocument } from "yaml";

/**
 * 身份文档的 frontmatter 读写（PRD-Luan-Work.md FR-19.6）。
 *
 * 与 `packages/services/src/memory/memoryFrontmatter.ts` 同款做法，理由也一样：
 *
 * 1. **只动已知键、未知键保留**：用户会自己往 frontmatter 里加字段（比如 `pronouns`），
 *    每次保存都把不认识的东西清掉，等于告诉用户"别自己写文件"——而这正是本功能要避免的。
 * 2. **正文原样保留**：只在开头匹配一段 frontmatter，正文里再出现 `---` 不影响解析，
 *    因为人会在正文里写 Markdown 分隔线。
 * 3. **换行风格跟着原文走**：文件原来是 CRLF 就写回 CRLF，不因为一次保存把整份文件重排。
 */

/**
 * 开头 `---`、一段内容、闭合 `---`。
 *
 * 与 `memoryFrontmatter.ts` 的那条有一处**刻意的差异**：这里把闭合标志前的换行写成可选，
 * 于是**空 frontmatter**（`---\n---\n`）也能被识别。记忆文件由程序写、永远至少有一个键，
 * 而身份文件是给人手写的：用户完全可能先写下空壳 frontmatter 再填内容，
 * 认不出来的话，那段 `---\n---` 会被当正文留在文件里，越写越多。
 */
const FRONTMATTER_PATTERN = /^(\uFEFF?---(?:\r\n|\n))([\s\S]*?)((?:\r\n|\n)?---)(?=(?:\r\n|\n)|$)/u;

/** 身份文档本身有问题（frontmatter 不是键值对、YAML 语法错误）时抛它，调用方据此拒绝写入。 */
export class IdentityDocumentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IdentityDocumentError";
  }
}

export interface ParsedIdentityDocument {
  readonly frontmatter: Record<string, unknown>;
  /** 去掉开头 frontmatter 之后的正文（原样，含首尾换行）。 */
  readonly body: string;
  readonly hasFrontmatter: boolean;
  /** frontmatter 存在但没解析成功时的说明；此时 `frontmatter` 为空对象。 */
  readonly warning?: string;
}

export function parseIdentityDocument(content: string): ParsedIdentityDocument {
  const match = FRONTMATTER_PATTERN.exec(content);
  if (!match) {
    return { frontmatter: {}, body: content, hasFrontmatter: false };
  }
  const rawFrontmatter = match[2] ?? "";
  const body = content.slice(match[0].length);
  try {
    const parsed = parseYaml(rawFrontmatter) as unknown;
    if (parsed === null || parsed === undefined) {
      return { frontmatter: {}, body, hasFrontmatter: true };
    }
    if (typeof parsed !== "object" || Array.isArray(parsed)) {
      return {
        frontmatter: {},
        body,
        hasFrontmatter: true,
        warning: "frontmatter 不是键值对，已按无 frontmatter 处理。",
      };
    }
    return { frontmatter: parsed as Record<string, unknown>, body, hasFrontmatter: true };
  } catch (error) {
    return {
      frontmatter: {},
      body,
      hasFrontmatter: true,
      warning: `frontmatter 解析失败：${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

/** 只要正文。给"把这个文件的自由文本拿去扫描/注入"的调用方用。 */
export function readIdentityBody(content: string): string {
  return parseIdentityDocument(content).body;
}

/**
 * 就地改 frontmatter 并返回新的文件内容。
 *
 * `patch` 的三种语义（别混）：
 * - `undefined`：保持原样（调用方"没改这一项"）；
 * - `null`：删掉这个键（默认状态不留多余键）；
 * - 其它值：写入。
 */
export function applyIdentityFrontmatterPatch(
  content: string,
  patch: Readonly<Record<string, unknown>>,
): string {
  const newline = content.includes("\r\n") ? "\r\n" : "\n";
  const parsed = parseIdentityDocument(content);
  if (parsed.hasFrontmatter && parsed.warning) {
    // frontmatter 有语法错误时拒绝改写：这时候写回去，等于把用户手写的原文换成我们的版本。
    throw new IdentityDocumentError(parsed.warning);
  }

  // 用原始 frontmatter 文本建文档（而不是"解析成对象再重建"）：注释与用户自己的排版能留住。
  const document = parseDocument(parsed.hasFrontmatter ? currentFrontmatterSource(content) : "");
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    if (value === null) {
      document.delete(key);
      continue;
    }
    document.set(key, value);
  }

  const body = parsed.body.replace(/^(?:\r\n|\n)/u, "");
  if (
    document.contents === null ||
    (isMap(document.contents) && document.contents.items.length === 0)
  ) {
    // 一个键都不剩：不留空壳 `{}`，直接只剩正文（下次写入会重新建 frontmatter）。
    return body;
  }
  const rendered = document.toString().replace(/\n+$/u, "").split("\n").join(newline);
  return `---${newline}${rendered}${newline}---${newline}${body}`;
}

function currentFrontmatterSource(content: string): string {
  const match = FRONTMATTER_PATTERN.exec(content);
  return match?.[2] ?? "";
}

// ---- 字段读取 ---------------------------------------------------------------

export interface DocumentFieldsResult<T> {
  readonly fields: T;
  readonly warnings: readonly string[];
}

export interface SoulDocumentFields {
  name?: string;
  keepCodingInstructions?: boolean;
  behavior?: unknown;
}

export interface UserDocumentFields {
  address?: string;
  relationship?: string;
  addressStyle?: string;
  allowAssistantToAddressUser?: boolean;
}

export function readAssistantName(content: string): DocumentFieldsResult<{ name?: string }> {
  const parsed = parseIdentityDocument(content);
  const warnings = parsed.warning ? [parsed.warning] : [];
  const name = readNonEmptyString(parsed.frontmatter.name);
  if (parsed.frontmatter.name !== undefined && name === undefined) {
    warnings.push("IDENTITY.md 的 name 为空或不是文本，已按未配置处理。");
  }
  return { fields: name === undefined ? {} : { name }, warnings };
}

export function readSoulFields(content: string): DocumentFieldsResult<SoulDocumentFields> {
  const parsed = parseIdentityDocument(content);
  const warnings = parsed.warning ? [parsed.warning] : [];
  const fields: SoulDocumentFields = {};
  const name = readNonEmptyString(parsed.frontmatter.name);
  if (name !== undefined) fields.name = name;
  const keep = parsed.frontmatter.keepCodingInstructions;
  if (typeof keep === "boolean") fields.keepCodingInstructions = keep;
  else if (keep !== undefined)
    warnings.push("SOUL.md 的 keepCodingInstructions 不是布尔值，已忽略。");
  if (parsed.frontmatter.behavior !== undefined) fields.behavior = parsed.frontmatter.behavior;
  return { fields, warnings };
}

export function readUserFields(content: string): DocumentFieldsResult<UserDocumentFields> {
  const parsed = parseIdentityDocument(content);
  const warnings = parsed.warning ? [parsed.warning] : [];
  const fields: UserDocumentFields = {};
  const address = readNonEmptyString(parsed.frontmatter.address);
  if (address !== undefined) fields.address = address;
  const relationship = readNonEmptyString(parsed.frontmatter.relationship);
  if (relationship !== undefined) fields.relationship = relationship;
  const addressStyle = readNonEmptyString(parsed.frontmatter.addressStyle);
  if (addressStyle !== undefined) fields.addressStyle = addressStyle;
  const allow = parsed.frontmatter.allowAssistantToAddressUser;
  if (typeof allow === "boolean") fields.allowAssistantToAddressUser = allow;
  else if (allow !== undefined) {
    warnings.push("USER.md 的 allowAssistantToAddressUser 不是布尔值，已忽略。");
  }
  return { fields, warnings };
}

function readNonEmptyString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

// ---- 模板 -------------------------------------------------------------------

export function identityTemplate(assistantName: string): string {
  // 正文**刻意留空**：这些文件的内容会进模型 prompt，模板里的教学文案会被一起注入，
  // 变成"用户没写过却被当成自我介绍"的噪声。提示放在 frontmatter 注释里（那是给人看的）。
  return [
    "---",
    `name: ${assistantName}`,
    "# 自我介绍写在 frontmatter 之后：会随身份段一起注入；留空则只使用上面的 name。",
    "---",
    "",
  ].join("\n");
}

export function soulTemplate(): string {
  // 正文留空的理由同 IDENTITY.md：模板文案会进 prompt。
  return [
    "---",
    "name: 默认",
    "keepCodingInstructions: true",
    "# behavior: 可选，只能改白名单里的旋钮（proactiveness / verbosity /",
    "# askBeforeNonDestructiveEdit / autoRunTests / planFirst / optionsCount /",
    "# languageStyle / preferredToolOrder）。安全策略不接受人设修改。",
    "# 正文写在 frontmatter 之后：语气、风格、工作方式，会和「输出风格」一起注入。",
    "---",
    "",
  ].join("\n");
}

export function userTemplate(): string {
  // 正文留空的理由同 IDENTITY.md：模板文案会进 prompt。
  return [
    "---",
    "# address: 你希望助手怎么称呼你；留空则不使用任何称呼（不会自动编一个）。",
    "# relationship: colleague | partner | mentor | lead | client",
    "# addressStyle: formal | casual | brief",
    "# allowAssistantToAddressUser: true",
    "# 正文写在 frontmatter 之后：你的习惯、工作场景与偏好。只保存在本机，不上传。",
    "---",
    "",
  ].join("\n");
}
