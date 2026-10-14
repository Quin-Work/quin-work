import { randomInt } from "node:crypto";

/**
 * 聊天里的工具审批（PRD-Luan-Work.md FR-15）。
 *
 * 用途：agent 在无人值守的会话里要跑一条需要批准的命令（`Bash(rm -rf …)` 之类）时，把请求
 * 发到 bot 所在的那个会话，由人在聊天里回 `/approve <id>` 或 `/deny <id>`。这一层是**纯逻辑**：
 * 不做网络、不写审计，只回答"这条回复能不能决定那次请求"。
 *
 * 四条判据（每一条都对应一种真实误批）：
 *
 * 1. **同一会话**：别的群里的人不能批别人的请求——bot 可能同时在几十个会话里，
 *    而一个 id 只要能被猜中（或从截图里抄到）就能批，那是把审批权交给了"知道 id 的人"。
 * 2. **只认一次性决定**：第一次决定即终态。重复回复（网络重发、用户连点、别人补一句）
 *    返回 `already_decided`，**不会翻转**结果——否则"先拒绝、再批准"就成了权限提升路径。
 * 3. **过期即无效**：审批有 TTL；过期后回复返回 `expired`，绝不"补批"。
 *    一个十分钟前被拒绝过的危险命令不该因为有人翻到旧消息而复活。
 * 4. **摘要必须被裁剪**：工具入参可能很长、也可能带凭据（连接串、token）。
 *    这里强制截断并留下明确标记，而不是把原文原样发进群聊历史。
 *
 * ID 用**无歧义字符集**：群聊里 id 是要人眼读+手打的，`0/O`、`1/I/l` 混在一串里会让人反复试错。
 */

export const APPROVAL_ACTIONS = ["allow_once", "allow_always", "deny"] as const;
export type ApprovalAction = (typeof APPROVAL_ACTIONS)[number];

/** 无歧义字母表：去掉 `0 O 1 I L`。 */
export const APPROVAL_ID_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const APPROVAL_ID_LENGTH = 6;

/** 审批有效期：10 分钟。人得看到消息、切过去、读完摘要再决定。 */
export const APPROVAL_TTL_MS = 10 * 60 * 1000;
/** 同时挂起的审批上限（一个繁忙的群里不能无限堆积）。 */
export const APPROVAL_MAX_PENDING = 32;
/** 摘要长度上限：够看清"要跑什么"，又不至于把整段脚本（可能含凭据）贴进群里。 */
export const APPROVAL_MAX_PREVIEW_CHARS = 400;

export interface ChatApproval {
  readonly allowedActions: readonly ApprovalAction[];
  readonly conversationKey: string;
  readonly createdAt: number;
  readonly expiresAt: number;
  readonly id: string;
  /** 已裁剪的摘要（总是 `<= APPROVAL_MAX_PREVIEW_CHARS`，超长时以 `…` 结尾）。 */
  readonly preview: string;
  /** 发起人的平台用户 id：默认只有他能批。 */
  readonly requesterId: string;
  readonly toolName: string;
}

export type ApprovalDecision =
  /** `allow_once` / `allow_always`：调用方据此放行（`allow_always` 由调用方决定是否记忆）。 */
  | { readonly action: Extract<ApprovalAction, "allow_once" | "allow_always">; readonly approval: ChatApproval; readonly kind: "approved" }
  | { readonly action: "deny"; readonly approval: ChatApproval; readonly kind: "denied" }
  /** id 不存在（打错了，或本来就是伪造的）。 */
  | { readonly kind: "unknown" }
  | { readonly approval: ChatApproval; readonly kind: "expired" }
  /** 已经决定过：**返回第一次的决定**，调用方必须按它执行。 */
  | { readonly approval: ChatApproval; readonly firstAction: ApprovalAction; readonly kind: "already_decided" }
  | { readonly kind: "forbidden"; readonly reason: string };

export interface ChatApprovalRegistry {
  decide(input: {
    readonly action: ApprovalAction;
    readonly actorId: string;
    readonly approvalId: string;
    readonly conversationKey: string;
  }): ApprovalDecision;
  pending(): readonly ChatApproval[];
  request(input: {
    readonly allowedActions?: readonly ApprovalAction[] | undefined;
    readonly conversationKey: string;
    readonly preview: string;
    readonly requesterId: string;
    readonly toolName: string;
  }): ChatApproval;
}

export interface ChatApprovalRegistryOptions {
  readonly maxPending?: number | undefined;
  readonly newId?: (() => string) | undefined;
  readonly now?: (() => number) | undefined;
  readonly ttlMs?: number | undefined;
}

function randomApprovalId(): string {
  let id = "";
  for (let index = 0; index < APPROVAL_ID_LENGTH; index += 1) {
    id += APPROVAL_ID_ALPHABET[randomInt(APPROVAL_ID_ALPHABET.length)];
  }
  return id;
}

/** 裁剪摘要。超长时**保留头部**并加省略号：工具入参的关键信息（命令名、目标路径）通常在前面。 */
export function truncateApprovalPreview(preview: string): string {
  const normalized = preview.replace(/\s+/gu, " ").trim();
  if (normalized.length <= APPROVAL_MAX_PREVIEW_CHARS) return normalized;
  return `${normalized.slice(0, APPROVAL_MAX_PREVIEW_CHARS - 1)}…`;
}

export function createChatApprovalRegistry(options: ChatApprovalRegistryOptions = {}): ChatApprovalRegistry {
  const now = options.now ?? Date.now;
  const ttlMs = options.ttlMs ?? APPROVAL_TTL_MS;
  const maxPending = options.maxPending ?? APPROVAL_MAX_PENDING;
  const newId = options.newId ?? randomApprovalId;
  /** 决定过的审批保留在同一个表里（`already_decided` 要能读到第一次的决定），因此状态放在值里。 */
  const approvals = new Map<string, { approval: ChatApproval; decision?: { action: ApprovalAction; at: number } }>();

  const prune = (at: number): void => {
    for (const [id, entry] of approvals) {
      // 决定过的记录留到 TTL 之后才清：留太短会让"我刚才批过了"变成 unknown，用户以为没生效。
      if (at - entry.approval.createdAt >= ttlMs * 2) approvals.delete(id);
    }
  };

  return {
    request(input) {
      const preview = truncateApprovalPreview(input.preview);
      if (preview === "") throw new Error("审批请求必须带非空摘要：群里只看到 id 的审批等于让人盲批");
      if (input.conversationKey.trim() === "") throw new Error("审批请求必须带会话键（否则无法判定谁能批）");
      const at = now();
      prune(at);
      // 上限按**未决定**的数量算（名字就是这么写的）：已决定的记录要继续留着回答
      // `already_decided`，把它们算进上限会让"批过几条之后再也发不出新审批"。
      const pendingCount = (): number =>
        [...approvals.values()].filter((entry) => entry.decision === undefined).length;
      while (pendingCount() >= maxPending) {
        const oldest = [...approvals.entries()].find(([, entry]) => entry.decision === undefined);
        if (!oldest) break;
        approvals.delete(oldest[0]);
      }
      const approval: ChatApproval = {
        allowedActions: input.allowedActions ?? APPROVAL_ACTIONS,
        conversationKey: input.conversationKey,
        createdAt: at,
        expiresAt: at + ttlMs,
        id: newId(),
        preview,
        requesterId: input.requesterId,
        toolName: input.toolName,
      };
      approvals.set(approval.id, { approval });
      return approval;
    },

    decide(input) {
      const at = now();
      prune(at);
      // id 大小写不敏感：人手动打的，`ab12cd` 与 `AB12CD` 是同一个意图。
      const entry = approvals.get(input.approvalId.trim().toUpperCase());
      if (!entry) return { kind: "unknown" };
      const { approval } = entry;

      if (approval.conversationKey !== input.conversationKey) {
        return { kind: "forbidden", reason: "该审批属于另一个会话" };
      }
      if (approval.requesterId !== input.actorId) {
        return { kind: "forbidden", reason: "只有发起人可以决定该审批" };
      }
      if (entry.decision) {
        return { approval, firstAction: entry.decision.action, kind: "already_decided" };
      }
      if (at > approval.expiresAt) return { approval, kind: "expired" };
      if (!approval.allowedActions.includes(input.action)) {
        return { kind: "forbidden", reason: `该审批不允许 ${input.action}` };
      }

      entry.decision = { action: input.action, at };
      return input.action === "deny"
        ? { action: "deny", approval, kind: "denied" }
        : { action: input.action, approval, kind: "approved" };
    },

    pending: () =>
      [...approvals.values()]
        .filter((entry) => entry.decision === undefined)
        .map((entry) => entry.approval),
  };
}

export type ParsedApprovalCommand =
  | { readonly action: ApprovalAction; readonly approvalId: string; readonly kind: "decision" }
  | { readonly kind: "invalid"; readonly reason: string };

/**
 * 解析 `/approve <id>` 与 `/deny <id>`。
 *
 * 返回 `null` 表示**这不是审批命令**（交给上层当普通文本），与 `invalid`（看起来是审批命令
 * 但写错了）区别开：后者要回一句提示，前者不该被 bot 抢答。
 * 兼容 `@botname` 后缀（群里多 bot 同时在线时平台会带上）。
 */
export function parseApprovalCommand(text: string): ParsedApprovalCommand | null {
  const trimmed = text.trim();
  if (!trimmed.startsWith("/")) return null;
  const firstSpace = trimmed.search(/\s/u);
  const head = (firstSpace === -1 ? trimmed : trimmed.slice(0, firstSpace)).slice(1);
  const rest = firstSpace === -1 ? "" : trimmed.slice(firstSpace + 1).trim();
  const verb = (head.split("@")[0] ?? "").toLowerCase();
  if (verb !== "approve" && verb !== "deny") return null;

  const action: ApprovalAction = verb === "approve" ? "allow_once" : "deny";
  if (rest === "") return { kind: "invalid", reason: `用法：/${verb} <审批编号>` };
  const [id, ...extra] = rest.split(/\s+/u);
  if (extra.length > 0) return { kind: "invalid", reason: `用法：/${verb} <审批编号>（不要多余参数）` };
  const approvalId = (id ?? "").toUpperCase();
  if (approvalId.length !== APPROVAL_ID_LENGTH || [...approvalId].some((char) => !APPROVAL_ID_ALPHABET.includes(char))) {
    return { kind: "invalid", reason: `审批编号应为 ${APPROVAL_ID_LENGTH} 位（字母数字，不含 0/O/1/I/L）` };
  }
  return { action, approvalId, kind: "decision" };
}
