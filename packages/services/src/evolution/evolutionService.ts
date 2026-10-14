import { lstat, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import {
  applyEvolutionProposal,
  evaluateReplayGate,
  readEvolutionApplications,
  readEvolutionCycleRuns,
  readEvolutionProposals,
  readReplayResults,
  recordReplayResult,
  resolveEvolutionTargetPath,
  revertEvolutionApplication,
  runEvolutionReplay,
  type EvolutionApplication,
  type EvolutionCycleRun,
  type EvolutionProposal,
  type ReplayResult,
} from "@quin/shared/evolution";
import {
  EVOLUTION_PROPOSAL_NOT_FOUND_ERROR_CODE,
  EVOLUTION_REPLAY_REJECTED_ERROR_CODE,
  EVOLUTION_WORKSPACE_NOT_FOUND_ERROR_CODE,
  type EvolutionWorkspaceState,
  type IEvolutionService,
} from "./evolution.js";

/**
 * 进化的**应用内服务**（PRD-Quin-Work.md FR-18.E4 / E11 的读侧与操作侧）。
 *
 * 审批界面的全部读写都走这里，而这里是 CLI 同一条管线的薄封装：
 * 同一份边界（E7）、同一份回放门槛（E3）、同一份 journal（E5）。
 * **不在这里重新实现任何判断**——界面与命令行得出不同结论才是真正的危险。
 *
 * 与 memory 服务一样，它落在桌面/服务端（有文件系统），渲染层只经 RPC 调用。
 */

function notFoundError(message: string, code: string): Error {
  return Object.assign(new Error(message), { code });
}

export function createEvolutionService(deps: { now?: () => Date } = {}): IEvolutionService {
  const now = deps.now ?? (() => new Date());

  async function requireWorkspaceDir(workspacePath: string): Promise<string> {
    const absolute = resolve(workspacePath);
    let stat;
    try {
      stat = await lstat(absolute);
    } catch {
      throw notFoundError(
        `工作区目录不存在：${absolute}`,
        EVOLUTION_WORKSPACE_NOT_FOUND_ERROR_CODE,
      );
    }
    if (!stat.isDirectory() || stat.isSymbolicLink()) {
      throw notFoundError(
        `工作区路径不是普通目录：${absolute}`,
        EVOLUTION_WORKSPACE_NOT_FOUND_ERROR_CODE,
      );
    }
    return absolute;
  }

  return {
    async readWorkspaceState(params: { workspacePath: string }): Promise<EvolutionWorkspaceState> {
      const workspacePath = await requireWorkspaceDir(params.workspacePath);
      const [proposals, replays, applications, runs] = await Promise.all([
        readEvolutionProposals(workspacePath),
        readReplayResults(workspacePath),
        readEvolutionApplications(workspacePath),
        readEvolutionCycleRuns(workspacePath),
      ]);
      const currentContents: Record<string, string | null> = {};
      for (const proposal of proposals) {
        currentContents[proposal.targetPath] = await readTargetContent(
          workspacePath,
          proposal.targetPath,
        );
      }
      return { applications, currentContents, proposals, replays, runs, workspacePath };
    },

    async applyProposal(params: {
      workspacePath: string;
      proposalId: string;
      force?: boolean;
    }): Promise<{ application: EvolutionApplication; replay: ReplayResult }> {
      const workspacePath = await requireWorkspaceDir(params.workspacePath);
      const proposal = (await readEvolutionProposals(workspacePath)).find(
        (item: EvolutionProposal) => item.id === params.proposalId,
      );
      if (!proposal) {
        throw notFoundError(
          `找不到提案：${params.proposalId}`,
          EVOLUTION_PROPOSAL_NOT_FOUND_ERROR_CODE,
        );
      }

      // 与 CLI 一致：没有证据就现跑一次并留档；判定不通过则拒绝（除非 force）。
      const existing = (await readReplayResults(workspacePath)).find(
        (result) => result.proposalId === proposal.id,
      );
      const replay =
        existing ?? (await runEvolutionReplay({ now, proposal, rootDir: workspacePath }));
      if (!existing) await recordReplayResult({ result: replay, rootDir: workspacePath });

      const gate = evaluateReplayGate({ replay });
      if (!gate.allowed && params.force !== true) {
        throw Object.assign(new Error(gate.reason), {
          code: EVOLUTION_REPLAY_REJECTED_ERROR_CODE,
        });
      }

      const application = await applyEvolutionProposal({
        force: params.force === true,
        now,
        proposal,
        replay: { recordedAt: replay.recordedAt, runner: replay.runner, verdict: replay.verdict },
        rootDir: workspacePath,
      });
      return { application, replay };
    },

    async revertApplication(params: {
      workspacePath: string;
      applicationId: string;
    }): Promise<EvolutionApplication> {
      const workspacePath = await requireWorkspaceDir(params.workspacePath);
      return revertEvolutionApplication({
        applicationId: params.applicationId,
        now,
        rootDir: workspacePath,
      });
    },
  };
}

/**
 * 读提案目标的当前内容。
 *
 * 越界路径在 `resolveEvolutionTargetPath` 就被拒绝，这里把拒绝与"文件不存在"都折成 `null`：
 * 界面看到的是"没有可比对的当前内容"，而不是一个会让整份状态读失败的错误。
 */
async function readTargetContent(
  workspacePath: string,
  targetPath: string,
): Promise<string | null> {
  try {
    const absolute = resolveEvolutionTargetPath(workspacePath, targetPath);
    return await readFile(absolute, "utf-8");
  } catch {
    return null;
  }
}

/** 供渲染层把状态里的回放证据与提案对上（被 `replays` 数组直接持有，这里只做一次索引）。 */
export function indexReplaysByProposalId(
  replays: readonly ReplayResult[],
): Record<string, ReplayResult> {
  const index: Record<string, ReplayResult> = {};
  for (const replay of replays) index[replay.proposalId] = replay;
  return index;
}

export type { EvolutionCycleRun };
