import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
  listTeams,
  type TeamCreatedInvite,
  type TeamView,
  type TeamsClientDeps,
  type TeamsFetch,
} from "@luan/services";
import { useSettings } from "./useSettingService.js";
import { logger } from "@/logger.js";

/**
 * 团队设置的**目录与动作框架**（PRD-Luan-Work.md FR-5.1 / FR-5.2 的客户端一半）。
 *
 * 从 `useSelfHostedTeams.ts` 拆出来的理由有两层，都不是审美：
 *   ① 那边已经贴着本仓库自己的 400 行上限，而归档/恢复/删除三个动作还要往里加；
 *   ② 真正属于「目录」的是**这一件事**——连的是哪台实例、有哪些团队、选中了哪个、
 *      某个动作正在跑还是失败了。成员/邀请/项目三个面是「选中团队的内容」，
 *      两者只是碰巧在同一个界面里出现。
 *
 * 四条刻意的取舍（与拆分前一致）：
 * - **不抛**：HTTP 客户端已约定返回带 `error` 的结果，这里的动作只把失败原因放进状态；
 * - **未配置不是错误**：没有 `baseUrl` / `token` 时 `configured: false`，界面显示引导；
 * - **每个动作各有进行中/失败状态**：一次「移除成员」失败不该把「生成邀请码」也变成错误态；
 * - **结果只落到还在选中的那个团队上**：切团队是异步的，晚到的响应若直接写状态，
 *   就会出现「选的是 B、显示的是 A 的成员」。`selectedRef` 是这条判据的唯一来源。
 */

export type TeamActionKey =
  | "addMember"
  | "archiveTeam"
  | "createInvite"
  | "createProject"
  | "createTeam"
  | "deleteTeam"
  | "redeemInvite"
  | "removeMember"
  | "restoreTeam"
  | "revokeInvite"
  | "setMemberRole"
  | "transferOwnership";

export interface TeamActionState {
  readonly error: string | null;
  readonly pending: boolean;
}

const IDLE_ACTION: TeamActionState = { error: null, pending: false };

export interface ListState<T> {
  readonly error: string | null;
  readonly items: T[];
  readonly loading: boolean;
}

export type TeamList<T> = ListState<T> & { readonly refresh: () => Promise<void> };

export function emptyList<T>(): ListState<T> {
  return { error: null, items: [], loading: false };
}

/** 一次动作的结果：成功、或带一句可以直接显示的原因。 */
type ActionOutcome = { readonly ok: true } | { readonly error: string; readonly ok: false };

export interface SelfHostedTeamsCatalog {
  readonly baseUrl: string;
  readonly configured: boolean;
  /** 建邀请时一次性交付的明文码；**换团队或关掉界面就再也拿不到**（库里只有摘要）。 */
  readonly createdInvite: TeamCreatedInvite | null;
  /** 已配好的客户端依赖（三个数据面复用同一份）。 */
  readonly deps: TeamsClientDeps;
  readonly selectedTeam: TeamView | undefined;
  readonly selectedTeamId: string | null;
  readonly teams: TeamList<TeamView>;
  readonly actionState: (key: TeamActionKey) => TeamActionState;
  readonly clearCreatedInvite: () => void;
  readonly runAction: (key: TeamActionKey, run: () => Promise<ActionOutcome>) => Promise<boolean>;
  readonly selectTeam: (teamId: string | null) => void;
  readonly setCreatedInvite: (invite: TeamCreatedInvite | null) => void;
  /** 当前选中的团队 id。异步结果落地前先拿它比对，避免「选 B 显示 A」。 */
  readonly selectionRef: RefObject<string | null>;
}

export function useSelfHostedTeamsCatalog(
  fetchImpl: TeamsFetch | undefined = undefined,
): SelfHostedTeamsCatalog {
  const { settings } = useSettings();
  const baseUrl = settings?.selfHostedEntitlement?.baseUrl?.trim() ?? "";
  const token = settings?.selfHostedEntitlement?.token?.trim() ?? "";
  const configured = baseUrl !== "" && token !== "";

  const fetchFn = useMemo<TeamsFetch>(
    () => fetchImpl ?? ((url, init) => globalThis.fetch(url, init)),
    [fetchImpl],
  );
  const deps = useMemo<TeamsClientDeps>(
    () => ({ config: { baseUrl, token }, fetch: fetchFn }),
    [baseUrl, fetchFn, token],
  );

  const [teams, setTeams] = useState<ListState<TeamView>>(emptyList);
  const [teamId, setTeamId] = useState<string | null>(null);
  const [createdInvite, setCreatedInvite] = useState<TeamCreatedInvite | null>(null);
  const [actionStates, setActionStates] = useState<Partial<Record<TeamActionKey, TeamActionState>>>(
    {},
  );

  const selectionRef = useRef<string | null>(null);
  const selectTeam = useCallback((next: string | null) => {
    selectionRef.current = next;
    setTeamId(next);
    // 明文码属于上一个团队：换团队后它既不该显示，也不该被复制走。
    setCreatedInvite(null);
  }, []);

  const runAction = useCallback(
    async (key: TeamActionKey, run: () => Promise<ActionOutcome>): Promise<boolean> => {
      setActionStates((previous) => ({ ...previous, [key]: { error: null, pending: true } }));
      const result = await run();
      setActionStates((previous) => ({
        ...previous,
        [key]: { error: result.ok ? null : result.error, pending: false },
      }));
      return result.ok;
    },
    [],
  );

  const refreshTeams = useCallback(async () => {
    if (!configured) {
      setTeams(emptyList());
      return;
    }
    setTeams((previous) => ({ ...previous, loading: true }));
    // **显式索取归档视图**：设置页是管理界面，要显示「已归档」徽章与恢复/删除入口。
    // 服务端默认排除已归档（那份默认值给的是「日常视图」，不是「管理视图」）。
    const result = await listTeams(deps, { includeArchived: true });
    if (result.ok) {
      setTeams({ error: null, items: result.teams, loading: false });
      return;
    }
    logger.warn("[self-hosted-teams] 读取团队列表失败", { reason: result.reason });
    setTeams((previous) => ({ ...previous, error: result.error, loading: false }));
  }, [configured, deps]);

  useEffect(() => {
    void refreshTeams();
  }, [refreshTeams]);

  const actionState = useCallback(
    (key: TeamActionKey): TeamActionState => actionStates[key] ?? IDLE_ACTION,
    [actionStates],
  );

  return {
    actionState,
    baseUrl,
    clearCreatedInvite: () => setCreatedInvite(null),
    configured,
    createdInvite,
    deps,
    runAction,
    selectTeam,
    selectedTeam: teams.items.find((team) => team.teamId === teamId),
    selectedTeamId: teamId,
    selectionRef,
    setCreatedInvite,
    teams: { ...teams, refresh: refreshTeams },
  };
}
