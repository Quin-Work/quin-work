import { z } from "zod";
import type { ManagedWorktreeActivity } from "../git.js";

const nonEmptyStringSchema = z.string().trim().min(1);

/**
 * 正在创建 / 后台删除的受管 worktree（docs/git/worktree.md §6.4）：与运行中的会话列在同一份运行中清单里，
 * 因为停止或更新远端服务会中断其中的 git 操作且不可恢复。
 */
export const sourceServerWorktreeActivitySchema = z
  .object({
    kind: z.enum(["worktree-creating", "worktree-removing"]),
    path: nonEmptyStringSchema,
  })
  .strict() satisfies z.ZodType<ManagedWorktreeActivity>;
