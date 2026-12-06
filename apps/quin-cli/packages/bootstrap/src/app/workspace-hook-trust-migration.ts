import type { Logger, WorkspaceHookBundleSnapshot, WorkspaceHookTrustRecord } from "@quin/contracts";
import { planWorkspaceHookTrustDigestMigration } from "@quin/shared/workspace-hook-digest-migration";

/**
 * 升级迁移：把既有工作区 Hook 信任记录从旧摘要（不含入口脚本）改写成新摘要。
 *
 * 背景：v4.0.0（D24）起声明摘要纳入入口脚本内容，摘要算法变了但记录格式没变
 * （仍只按 hookDeclarationDigest 索引）。若不迁移，升级后每条既有记录都失配，
 * 用户得逐个工作区重新授权——纯粹的算法噪音。
 *
 * 触发与幂等：只在 load 到 ok 状态的记录后、评估之前调用一次；规划函数只在
 * 「旧摘要命中既有记录且新摘要尚无记录」时产出写入项，因此第二次调用恒为空操作。
 *
 * 安全边界见 shared/workspace-hook-digest-migration.ts：仅当用户当初确实授权过
 * 一字未变的同一份声明才迁移；脚本内容之后再变，新摘要照常失配、重问授权。
 *
 * 失败处理：迁移只是可用性优化，绝不能扩大失败面。写入异常时保留原记录返回
 * （等价于升级前行为：这些声明仍为待授权），绝不让 bootstrap 判 corrupt
 * （那会 fail-closed 阻断该工作区的全部 Hook）。
 */

/** 迁移只需要 Trust store 的原子摘要改写写路径（同锁、同原子替换）。 */
export interface WorkspaceHookTrustRemapPort {
  remapDeclarationDigests(input: {
    workspaceIdentity: string;
    remaps: ReadonlyArray<{ from: string; to: WorkspaceHookTrustRecord }>;
  }): Promise<{ records: WorkspaceHookTrustRecord[] }>;
}

export interface WorkspaceHookTrustDigestMigrationOutcome {
  /** 迁移后应当加载进 coordinator 的记录（旧摘要记录已被新摘要记录替换）。 */
  records: readonly WorkspaceHookTrustRecord[];
  migratedCount: number;
}

export async function migrateWorkspaceHookTrustDigests(input: {
  /** 可选：CLI 的只读 status 路径没有 Logger，迁移仍是必要动作，只是不留日志。 */
  logger?: Logger;
  records: readonly WorkspaceHookTrustRecord[];
  snapshot: WorkspaceHookBundleSnapshot | undefined;
  store: WorkspaceHookTrustRemapPort;
}): Promise<WorkspaceHookTrustDigestMigrationOutcome> {
  if (!input.snapshot || input.records.length === 0) {
    return { records: input.records, migratedCount: 0 };
  }
  const plan = planWorkspaceHookTrustDigestMigration({
    snapshot: input.snapshot,
    records: input.records,
  });
  if (plan.remaps.length === 0) return { records: input.records, migratedCount: 0 };

  try {
    // 必须走 store 的写路径：它与常规授权共用文件锁 + 原子替换，不另开写通道。
    const written = await input.store.remapDeclarationDigests({
      workspaceIdentity: input.snapshot.workspaceIdentity,
      remaps: plan.remaps,
    });
    input.logger?.info("Workspace Hook trust records migrated to script-bound digest", {
      event: "workspace_hook.trust_digest_migrated",
      module: "bootstrap.workspace_hook_trust",
      status: "completed",
      migratedCount: plan.migrations.length,
      // 只记条数与 reviewItemId，不记命令或脚本内容。
      reviewItemIds: plan.migrations.map((migration) => migration.reviewItemId),
    });
    return { records: written.records, migratedCount: plan.migrations.length };
  } catch (error) {
    input.logger?.warn("Workspace Hook trust digest migration failed; keeping legacy records", {
      event: "workspace_hook.trust_digest_migration_failed",
      module: "bootstrap.workspace_hook_trust",
      status: "failed",
      errorType: error instanceof Error ? error.name : typeof error,
      pendingMigrationCount: plan.remaps.length,
    });
    return { records: input.records, migratedCount: 0 };
  }
}
