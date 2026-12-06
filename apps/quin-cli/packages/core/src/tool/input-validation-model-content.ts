import type { UnparsedToolInput } from "@quin/contracts";
import { createInvalidValueIssue } from "./tool-input-validation-issues.js";
import type {
  ToolInputValidationIssue,
  ToolInputValidationPath,
} from "./tool-input-validation-issues.js";
import type { ToolEntry } from "./types.js";

/** other 类 issue 最多列出的行数，超出的写成一行数量。 */
const MAX_OTHER_ISSUE_LINES = 20;
/** other 类 issue 的 message 最多保留的码元数。 */
const MAX_OTHER_ISSUE_MESSAGE_LENGTH = 500;

/** 工具入参不是合法 JSON 时给模型的文字。 */
export function createUnparsedToolInputModelContent(
  toolName: string,
  unparsed: UnparsedToolInput,
): string {
  return [
    `<tool_use_error>InputValidationError: ${toolName} was called with input that could not be parsed as JSON.`,
    `You sent (first ${unparsed.preview.length} of ${unparsed.length} bytes): ${unparsed.preview}`,
    "Common causes: unescaped backslashes in file paths (use / or \\\\), unescaped control characters, or truncated output. Retry with valid JSON.</tool_use_error>",
  ].join("\n");
}

export function createInitialInputValidationModelContent(
  entry: ToolEntry,
  issues: readonly ToolInputValidationIssue[],
  note = "",
): string {
  return `<tool_use_error>InputValidationError: ${formatToolInputValidationError(
    entry.metadata.name,
    issues,
  )}${note}</tool_use_error>`;
}

/**
 * runtime parse 失败时给模型的 issues。runtime issues（来自 contracts 的运行时 schema）先规范化成与
 * JSON Schema 侧同一套 issue（见 normalizeRuntimeIssue），然后按两条规则合并：
 * - runtime 在某个位置报 union 失败、JSON Schema 在同一位置没有报 union 失败时，换成 JSON Schema 在这个位置之下的 issues；
 * - 多余参数，以及 provider 要求、没有默认值、runtime 没报的缺参，追加在后面。
 */
export function selectRuntimeFailureIssues(
  inputSchema: ToolEntry["inputSchema"],
  runtimeIssues: readonly ToolInputValidationIssue[],
  jsonIssues: readonly ToolInputValidationIssue[],
): ToolInputValidationIssue[] {
  const issues = normalizeRuntimeIssues(runtimeIssues, inputSchema).flatMap((issue) => {
    if (issue.code !== "invalid_union") return [issue];
    if (
      jsonIssues.some((json) => json.code === "invalid_union" && samePath(json.path, issue.path))
    ) {
      return [issue];
    }
    const providerIssues = jsonIssues.filter((json) => isWithinPath(json.path, issue.path));
    return providerIssues.length > 0 ? providerIssues : [issue];
  });
  for (const json of jsonIssues) {
    if (!isProviderOnlyStructuralIssue(json, inputSchema)) continue;
    if (issues.some((issue) => issue.code === json.code && samePath(issue.path, json.path)))
      continue;
    issues.push(json);
  }
  return issues;
}

// ---------------------------------------------------------------
// runtime issue 规范化
// ---------------------------------------------------------------

// contracts 的运行时 schema 用 zod 3，它的 issue 形状与 JSON Schema 侧自用的 issue 不同
// （invalid_string / invalid_enum_value / unionErrors）。这里统一成同一套，后面的合并规则才能按
// code 与 path 对齐。认不出的 issue 转成 custom 保留原文，不再静默丢掉。
function normalizeRuntimeIssues(
  runtimeIssues: readonly ToolInputValidationIssue[],
  inputSchema: ToolEntry["inputSchema"],
): ToolInputValidationIssue[] {
  const normalized: ToolInputValidationIssue[] = [];
  for (const issue of runtimeIssues) {
    const converted = normalizeRuntimeIssue(issue as unknown as Record<string, unknown>, inputSchema);
    if (converted) normalized.push(converted);
  }
  return orderArrayBoundIssuesAfterItems(normalized);
}

/**
 * zod 3 在数组子项解析之前记录数组 bounds；目标顺序是子项在前（外层数组约束在后）。
 * 除这一个版本差异外，保留 runtime parser 的原始 issue 顺序。
 */
function orderArrayBoundIssuesAfterItems(
  issues: readonly ToolInputValidationIssue[],
): ToolInputValidationIssue[] {
  const ordered = [...issues];
  for (let issueIndex = ordered.length - 1; issueIndex >= 0; issueIndex -= 1) {
    const issue = ordered[issueIndex];
    if (!issue || !isArrayBoundIssue(issue)) continue;

    let lastDescendantIndex = -1;
    for (
      let candidateIndex = ordered.length - 1;
      candidateIndex > issueIndex;
      candidateIndex -= 1
    ) {
      const candidate = ordered[candidateIndex];
      if (candidate && isStrictDescendantPath(candidate.path, issue.path)) {
        lastDescendantIndex = candidateIndex;
        break;
      }
    }
    if (lastDescendantIndex < 0) continue;

    ordered.splice(issueIndex, 1);
    ordered.splice(lastDescendantIndex, 0, issue);
  }
  return ordered;
}

function isArrayBoundIssue(
  issue: ToolInputValidationIssue,
): issue is Extract<ToolInputValidationIssue, { code: "too_big" | "too_small" }> {
  return (issue.code === "too_big" || issue.code === "too_small") && issue.origin === "array";
}

function isStrictDescendantPath(
  candidate: ToolInputValidationPath,
  parent: ToolInputValidationPath,
): boolean {
  return (
    candidate.length > parent.length &&
    parent.every((segment, index) => candidate[index] === segment)
  );
}

function normalizeRuntimeIssue(
  issue: Record<string, unknown>,
  inputSchema: ToolEntry["inputSchema"],
): ToolInputValidationIssue | undefined {
  const path = readIssuePath(issue.path);
  if (!path) return undefined;
  const message = typeof issue.message === "string" ? issue.message : "Invalid input";

  switch (issue.code) {
    case "invalid_type":
      return {
        expected: typeof issue.expected === "string" ? issue.expected : "unknown",
        ...(typeof issue.format === "string" ? { format: issue.format } : {}),
        code: "invalid_type" as const,
        ...(typeof issue.received === "string" ? { received: issue.received } : {}),
        path,
        message,
      };
    // zod 3 的 enum / literal 失败用 `Invalid enum value. Expected 'Bash', received 'bad'`；
    // 统一用 provider 侧同款文字（`Invalid input: expected "Bash"`），两套 schema 的字节才对得上。
    case "invalid_enum_value":
      return createInvalidValueIssue(
        Array.isArray(issue.options) ? issue.options : [],
        path,
      );
    case "invalid_literal":
      return createInvalidValueIssue(["expected" in issue ? issue.expected : issue.value], path);
    case "invalid_value":
      return createInvalidValueIssue(Array.isArray(issue.values) ? issue.values : [], path);
    case "unrecognized_keys":
      return {
        code: "unrecognized_keys" as const,
        keys: Array.isArray(issue.keys)
          ? issue.keys.filter((key): key is string => typeof key === "string")
          : [],
        path,
        message,
      };
    case "invalid_union":
      return {
        code: "invalid_union" as const,
        errors: readUnionIssueGroups(issue, inputSchema),
        path,
        message: "Invalid input",
      };
    case "invalid_string":
    case "invalid_format":
      return normalizeRuntimeFormatIssue(issue, path, message);
    case "too_big":
    case "too_small":
      return normalizeRuntimeSizeIssue(issue, path, message);
    case "custom":
      return { code: "custom" as const, path, message };
    default:
      // 认不出的 code（invalid_date、not_finite、MCP 自定义 schema 等）也要回传给模型，
      // 否则模型只看到 `InputValidationError: []`。
      return { code: "custom" as const, path, message };
  }
}

function normalizeRuntimeFormatIssue(
  issue: Record<string, unknown>,
  path: ToolInputValidationPath,
  message: string,
): ToolInputValidationIssue {
  const format =
    typeof issue.format === "string"
      ? issue.format
      : typeof issue.validation === "string"
        ? issue.validation
        : "unknown";
  // zod 3 的 url 校验文字是 "Invalid url"；统一成与 JSON Schema 侧同款大写。
  const normalizedMessage = message === "Invalid url" ? "Invalid URL" : message;
  return {
    origin: "string",
    code: "invalid_format" as const,
    format,
    ...(typeof issue.pattern === "string" ? { pattern: issue.pattern } : {}),
    path,
    message: normalizedMessage,
  };
}

function normalizeRuntimeSizeIssue(
  issue: Record<string, unknown>,
  path: ToolInputValidationPath,
  message: string,
): ToolInputValidationIssue | undefined {
  // zod 3 用 type，issue 侧统一用 origin。
  const origin = issue.origin ?? issue.type;
  if (origin !== "array" && origin !== "number" && origin !== "string") {
    return { code: "custom", path, message };
  }
  const limit = issue.code === "too_big" ? issue.maximum : issue.minimum;
  if (typeof limit !== "number") return { code: "custom", path, message };
  const inclusive = issue.inclusive !== false;
  return issue.code === "too_big"
    ? {
        origin,
        code: "too_big" as const,
        maximum: limit,
        inclusive,
        ...(issue.exact === true ? { exact: true as const } : {}),
        path,
        message,
      }
    : {
        origin,
        code: "too_small" as const,
        minimum: limit,
        inclusive,
        ...(issue.exact === true ? { exact: true as const } : {}),
        path,
        message,
      };
}

function readUnionIssueGroups(
  issue: Record<string, unknown>,
  inputSchema: ToolEntry["inputSchema"],
): ToolInputValidationIssue[][] {
  // zod 4 用 errors，zod 3 用 unionErrors（每组带 issues）。
  const groups = Array.isArray(issue.errors)
    ? issue.errors
    : Array.isArray(issue.unionErrors)
      ? issue.unionErrors.map((group) =>
          typeof group === "object" && group !== null && Array.isArray((group as { issues?: unknown }).issues)
            ? (group as { issues: unknown[] }).issues
            : group,
        )
      : [];
  if (!Array.isArray(groups)) return [];
  return groups.map((group) =>
    Array.isArray(group)
      ? group.flatMap((nested) => {
          if (typeof nested !== "object" || nested === null) return [];
          const converted = normalizeRuntimeIssue(
            nested as Record<string, unknown>,
            inputSchema,
          );
          return converted ? [converted] : [];
        })
      : [],
  );
}

function readIssuePath(value: unknown): ToolInputValidationPath | undefined {
  if (!Array.isArray(value)) return undefined;
  if (!value.every((segment) => typeof segment === "string" || typeof segment === "number")) {
    return undefined;
  }
  return [...value];
}

function isProviderOnlyStructuralIssue(
  issue: ToolInputValidationIssue,
  inputSchema: ToolEntry["inputSchema"],
): boolean {
  if (issue.code === "unrecognized_keys") return true;
  if (!isMissingParameterIssue(issue)) return false;
  const schemaNode = readSchemaAtPath(inputSchema, issue.path);
  return !schemaNode || !Object.hasOwn(schemaNode, "default");
}

function readSchemaAtPath(
  schema: ToolEntry["inputSchema"],
  path: ToolInputValidationPath,
): Record<string, unknown> | undefined {
  let current: unknown = schema;
  for (const segment of path) {
    if (!isRecord(current)) return undefined;
    if (typeof segment === "number") {
      current = current.items;
      continue;
    }
    current = isRecord(current.properties) ? current.properties[segment] : undefined;
  }
  return isRecord(current) ? current : undefined;
}

function samePath(left: ToolInputValidationPath, right: ToolInputValidationPath): boolean {
  return left.length === right.length && isWithinPath(left, right);
}

function isWithinPath(path: ToolInputValidationPath, parent: ToolInputValidationPath): boolean {
  return path.length >= parent.length && parent.every((segment, index) => path[index] === segment);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// ---------------------------------------------------------------
// 给模型的文字
// ---------------------------------------------------------------

export function formatToolInputValidationError(
  toolName: string,
  issues: readonly ToolInputValidationIssue[],
): string {
  const missingParameters = issues
    .filter(isMissingParameterIssue)
    .map((issue) => formatValidationPath(issue.path));
  // 嵌套对象里的多余参数要拼上 issue 自身的路径，否则看不出在哪一层。
  const unexpectedParameters = issues.flatMap((issue) =>
    issue.code === "unrecognized_keys"
      ? issue.keys.map((key) => formatValidationPath([...issue.path, key]))
      : [],
  );
  const wrongTypes = issues.flatMap((issue) => {
    if (issue.code !== "invalid_type" || isMissingParameterIssue(issue)) return [];
    return [
      {
        expected: issue.expected,
        param: formatValidationPath(issue.path),
        received: readReceivedType(issue),
      },
    ];
  });

  const lines: string[] = [
    ...missingParameters.map((parameter) => `The required parameter \`${parameter}\` is missing`),
    ...unexpectedParameters.map(
      (parameter) => `An unexpected parameter \`${parameter}\` was provided`,
    ),
    ...wrongTypes.map(
      ({ expected, param, received }) =>
        `The parameter \`${param}\` type is expected as \`${expected}\` but provided as \`${received}\``,
    ),
  ];
  if (lines.length > 0) {
    // 有参数类问题时，同一批的其他问题（范围、格式、枚举）也要列出，
    // 否则模型修好缺参后还要再错一次。
    const otherLines = issues
      .filter((issue) => !isParameterIssue(issue))
      .map(formatOtherIssue);
    lines.push(...otherLines.slice(0, MAX_OTHER_ISSUE_LINES));
    const unlisted = otherLines.length - MAX_OTHER_ISSUE_LINES;
    if (unlisted > 0) {
      lines.push(`(${unlisted} more ${unlisted === 1 ? "issue" : "issues"} not listed)`);
    }
    return `${toolName} failed due to the following ${
      lines.length > 1 ? "issues" : "issue"
    }:\n${lines.join("\n")}`;
  }

  return (
    JSON.stringify(
      issues,
      (_key, value) => (typeof value === "bigint" ? value.toString() : value),
      2,
    ) ?? "[]"
  );
}

// zod 4 的缺参是 `received undefined`，zod 3 是 `received: "undefined"` / `Required`；两种都要认。
// 不用类型谓词：调用处还要在“不是缺参”的分支里读 invalid_type 自己的字段。
function isMissingParameterIssue(issue: ToolInputValidationIssue): boolean {
  return (
    issue.code === "invalid_type" &&
    (issue.received === "undefined" || issue.message.includes("received undefined"))
  );
}

function readReceivedType(
  issue: Extract<ToolInputValidationIssue, { code: "invalid_type" }>,
): string {
  if (issue.received !== undefined) return issue.received;
  return issue.message.match(/received (\w+)/u)?.[1] ?? "unknown";
}

function isParameterIssue(issue: ToolInputValidationIssue): boolean {
  return issue.code === "invalid_type" || issue.code === "unrecognized_keys";
}

function formatOtherIssue(issue: ToolInputValidationIssue): string {
  const path = formatValidationPath(issue.path);
  const subject = path === "" ? "The input" : `The parameter \`${path}\``;
  const message = truncateIssueMessage(issue.message.replace(/^Invalid input(?:: |$)/u, ""));
  if (message !== "") return `${subject} is invalid: ${message}`;
  return issue.code === "invalid_union"
    ? `${subject} matches none of the accepted forms`
    : `${subject} is invalid`;
}

function truncateIssueMessage(message: string): string {
  if (message.length <= MAX_OTHER_ISSUE_MESSAGE_LENGTH) return message;
  let head = message.slice(0, MAX_OTHER_ISSUE_MESSAGE_LENGTH);
  const last = head.charCodeAt(head.length - 1);
  if (last >= 0xd800 && last <= 0xdbff) head = head.slice(0, -1);
  return `${head}… [+${message.length - head.length} chars]`;
}

function formatValidationPath(path: ToolInputValidationPath): string {
  if (path.length === 0) return "";
  return path.reduce<string>((formatted, segment, index) => {
    if (typeof segment === "number") return `${formatted}[${segment.toString()}]`;
    return index === 0 ? segment : `${formatted}.${segment}`;
  }, "");
}
