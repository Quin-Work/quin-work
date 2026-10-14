/**
 * 「跳回原会话」的判断规则（PRD-Luan-Work.md FR-18.M4：`originSessionId` 可点击跳回原会话）。
 *
 * 为什么要有这个纯函数：跳转的**落点**是一个工作区里的会话，而记忆条目只记了会话 id。
 * 一旦拿当前工作区的坐标去选中另一个工作区的 taskId，用户会落在"选中了一个内容不对的会话"上——
 * 比不跳更糟：他会以为记忆的溯源断了。所以"能不能跳"必须先用能单测的规则判死，
 * 组件只负责照着结论渲染。
 *
 * 三态：
 * - `jump`：条目属于**当前打开的那个工作区**，且记了来源会话 → 可以跳；
 * - `other-workspace`：条目来自另一个记忆工作区，**或无法确认它属于当前工作区**
 *   （没打开工作区、前缀反查不唯一、纯中文目录名）→ 不跳，如实提示；
 * - `missing`：条目没有记来源会话 → 没有可跳的目标。
 */

export type MemorySessionJumpDecision =
  | { kind: "jump"; taskId: string }
  | { kind: "other-workspace" }
  | { kind: "missing" };

export function resolveMemorySessionJump(params: {
  originSessionId: string | null | undefined;
  /**
   * 当前打开的工作区对应的记忆工作区 id；**无法唯一确定时传 `null`**。
   * 记忆工作区 id 由 CLI 侧 `resolveProjectMemoryRoot` 生成（可读前缀 + 短哈希），
   * 设置层拿不到哈希，只能按可见前缀反查（见 `resolveMemoryWorkspaceIdForName`）。
   */
  currentWorkspaceId: string | null | undefined;
  /** 条目所属的记忆工作区 id（目录条目里的 `workspace.id`）。 */
  fileWorkspaceId: string | null | undefined;
}): MemorySessionJumpDecision {
  const taskId = params.originSessionId?.trim();
  if (!taskId) return { kind: "missing" };
  const currentWorkspaceId = params.currentWorkspaceId?.trim();
  const fileWorkspaceId = params.fileWorkspaceId?.trim();
  // 必须**双向**都对得上才算"属于当前工作区"：任何一侧缺失（工作区没打开、前缀反查不唯一）
  // 都按不可跳处理。保守的代价是偶尔少一个按钮，猜错的代价是把用户送到别的工作区里去。
  if (!currentWorkspaceId || !fileWorkspaceId || currentWorkspaceId !== fileWorkspaceId) {
    return { kind: "other-workspace" };
  }
  return { kind: "jump", taskId };
}

/**
 * 工作区名的可读前缀（slug）。
 *
 * 与 CLI 侧 `sanitizeProjectSlug`（`apps/luan-cli/packages/core/src/memory/project-root.ts`）
 * 和 services 侧 `resolveWorkspaceLabel` 的剥离结果同一套规则：小写、非字母数字折算成 `-`、
 * 去掉首尾 `-`、截断 48 字符。三处必须一致，否则按前缀反查工作区会静默失配。
 *
 * **不含 CLI 的 `"project"` 兜底**：兜底会把所有"折算后为空"的名字（中文目录名等）压成同一个值，
 * 用它做比较会让两个中文项目互相命中。需要兜底的调用方（记忆面板的显示名映射）自己补。
 */
export function normalizeMemoryWorkspaceSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/gu, "-")
    .replace(/^-+|-+$/gu, "")
    .slice(0, 48);
}

/**
 * 当前工作区对应哪一个记忆工作区。
 *
 * **只按可读前缀反查**：记忆工作区 id 的哈希部分（`<slug>-<16 hex>`）由 CLI 用工作区
 * 路径 / identity 的 sha256 生成，设置层拿不到，也不该再实现一遍。
 *
 * 因此这里有三个刻意的保守点，都是"宁可说不知道"：
 * 1. 前缀为空（名字里没有 ASCII 字母数字）→ `null`；
 * 2. 命中不止一个（`D:\a\app` 与 `E:\b\app` 这种同名项目）→ `null`；
 * 3. **不套用 CLI 的 `"project"` 兜底**：CLI 在名字折算为空时把目录命名为 `project-<hash>`，
 *    但我们**不能**在这里也把空前缀当成 `"project"` 去比——中文目录名会全部折算成空，
 *    那样两个中文项目就会互相"匹配"上，直接跳错工作区。代价是纯中文名的项目拿不到结论，
 *    也只能提示不可跳（要修得从 Host 拿记忆工作区 id，见报告里的后续项）。
 * 三者都会让 `resolveMemorySessionJump` 落到 `other-workspace`，也就是**提示而不是硬跳**。
 */
export function resolveMemoryWorkspaceIdForName(params: {
  workspaces: readonly { id: string; label: string }[];
  /** 当前工作区的名字（通常是路径的叶子目录名）。 */
  workspaceName: string | null | undefined;
}): string | null {
  const target = normalizeMemoryWorkspaceSlug(params.workspaceName?.trim() ?? "");
  if (!target) return null;
  const matches = params.workspaces.filter(
    (workspace) => normalizeMemoryWorkspaceSlug(workspace.label) === target,
  );
  return matches.length === 1 ? (matches[0]?.id ?? null) : null;
}
