/**
 * 画布的标识推导（PRD-Luan-Work.md FR-20.3 / 20.4）。
 *
 * 画布文档的 id 与目录名都过白名单（`CANVAS_ID_PATTERN`：字母数字与 `._-`，且以字母数字开头），
 * 而界面的 `scopeKey` 是会话 id 或工作区身份——**可能带 `/`、`:`、中文**。
 * 直接塞进去会被拒（对），但"拒了以后怎么办"必须有个稳定答案：这里给出可复现的映射。
 *
 * 三条规则：
 * - **可读优先**：只由合法字符组成的 scopeKey 原样使用（`sess_01ABC` → `sess_01ABC`），
 *   画布文件名一眼能看出属于哪个会话；
 * - **非法字符替换 + 短哈希后缀**：替换会让 `a/b` 与 `a_b` 撞成同一个 id，
 *   而撞车的后果是**两个会话共用一张画布**——比文件名难读严重得多，所以后缀用原串的哈希，
 *   保证不同 scopeKey 不会压成同一个；
 * - **长度受限**：白名单上界是 64，超长时截断可读前缀、保留哈希。
 */

/** 与 `@luan/shared` 的短哈希同一套做法：非加密用途，稳定即可。 */
export function hashCanvasScopeKey(scopeKey: string): string {
  let hash = 2166136261;
  for (const char of scopeKey) {
    hash ^= char.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36).padStart(4, "0").slice(0, 8);
}

const CANVAS_ID_MAX_LENGTH = 64;
const CANVAS_ID_LEGAL = /[^A-Za-z0-9._-]/gu;

export function canvasIdFromScopeKey(scopeKey: string): string {
  const trimmed = scopeKey.trim();
  // 空 scopeKey 不该出现（侧栏 tab 一定有 scope），给一个固定兜底而不是抛错：
  // 画布打不开比"多一个叫 canvas-default 的画布"糟得多。
  if (trimmed === "") return "canvas-default";
  const sanitized = trimmed.replace(CANVAS_ID_LEGAL, "_");
  const hash = hashCanvasScopeKey(trimmed);
  const needsHash = sanitized !== trimmed;
  const candidate = needsHash ? `${sanitized}-${hash}` : sanitized;
  const prefixed = /^[A-Za-z0-9]/u.test(candidate) ? candidate : `c-${hash}-${candidate}`;
  if (prefixed.length <= CANVAS_ID_MAX_LENGTH) return prefixed;
  // 截断可读前缀、保住哈希：长度受限时"哪个 scope"比"名字完整"重要。
  return `${prefixed.slice(0, CANVAS_ID_MAX_LENGTH - hash.length - 1)}-${hash}`;
}

/**
 * 工作区的**标识**（画布文档目录名）：与画布 id 同一套白名单与推导。
 *
 * 为什么不能直接把路径丢给服务：画布文档的目录名要求 `[A-Za-z0-9][A-Za-z0-9._-]{0,63}`，
 * 而工作区标识在界面上就是一条绝对路径——直接传会被服务拒，
 * 界面上表现为一行"标识不合法"的红字。这里做同一套替换 + 短哈希。
 */
export function canvasWorkspaceLabelFromPath(workspacePath: string): string {
  return canvasIdFromScopeKey(workspacePath);
}
