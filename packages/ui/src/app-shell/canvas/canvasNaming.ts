/**
 * 画布名（显示名 / 新建画布的默认名）的推导。
 *
 * 为什么需要这一层：画布的 `scopeKey` 是**会话或工作区身份**，而工作区身份在本地就是一条绝对路径
 * （`C:\Users\...\.luan\workspace\default`）。把它直接当画布名，界面上就会出现一串被截断的路径
 * （`C:\Users\Aut-Design\.lua…`），导出文件名还会被转义成 `C--Users-Aut-Design-...-2026-09-23.md`。
 *
 * 三条规则：
 * - **路径取末段**：`…/workspace/default` → `default`（就是工作区文件夹名，人能认出来）；
 * - **非路径原样**：会话 id、手输名字都保持原样，不做任何猜测性改写；
 * - **末段无意义时退回调用方的兜底**：`/`、`.`、`..` 这类取不到名字的，用兜底名而不是空串
 *   （空名字会被文档 schema 拒，新建画布就直接失败）。
 */

/** 路径分隔符：Windows 两种都认，POSIX 只有斜杠。 */
const PATH_SEPARATOR_PATTERN = /[\\/]/u;

/**
 * 是否像一条文件系统路径。
 *
 * 判定刻意保守：只要出现分隔符就算（`a/b` 也算）——名字里带斜杠的场景只有路径，
 * 而"误判成路径"的代价只是取末段，比"把路径当名字显示出来"轻得多。
 */
export function looksLikeFilesystemPath(value: string): boolean {
  return PATH_SEPARATOR_PATTERN.test(value);
}

/**
 * 名字的末段：去掉结尾分隔符后取最后一段。
 *
 * `…/workspace/default/` → `default`；`C:\` → `C:`（盘根没有末段，盘符本身仍是最好的名字）。
 */
export function readNameTail(value: string): string {
  const trimmed = value.trim().replace(/[\\/]+$/u, "");
  const segments = trimmed.split(/[\\/]+/u).filter((segment) => segment !== "");
  const leaf = segments.at(-1);
  if (leaf === undefined) {
    return "";
  }
  return leaf === "." || leaf === ".." ? "" : leaf;
}

/**
 * 显示名 / 默认名：路径取末段，其余原样；取不到时用 `fallback`。
 *
 * 显示与"新建画布的默认名"共用同一条规则，避免出现"列表里叫 default、导出文件却叫 C--Users-…"这种不一致。
 */
export function resolveCanvasDisplayName(value: string, fallback = "画布"): string {
  const trimmed = value.trim();
  if (trimmed === "") {
    return fallback;
  }
  if (!looksLikeFilesystemPath(trimmed)) {
    return trimmed;
  }
  const tail = readNameTail(trimmed);
  return tail === "" ? fallback : tail;
}

/** 新建画布时的默认名：就是上面那条显示规则（scopeKey 是路径时取末段）。 */
export function resolveCanvasDefaultName(scopeKey: string): string {
  return resolveCanvasDisplayName(scopeKey);
}

/**
 * 画布列表项的显示名。
 *
 * 文档 `name` 与 `id` 相同 = 自动 provisioning 写入时从未被命名过（画板首次保存就是这样建文档的，
 * 历史上还曾把 id 直接当名字存进来），展示层给一个可读名，不把原始标识暴露给用户。
 */
export function resolveCanvasEntryLabel(
  entry: { readonly id: string; readonly name: string },
  fallback = "画布",
): string {
  if (entry.name === entry.id) return fallback;
  return resolveCanvasDisplayName(entry.name, fallback);
}
