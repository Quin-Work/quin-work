import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from "react";
import {
  addMember,
  archiveTeam,
  createInvite,
  createProject,
  createTeam,
  deleteTeam,
  listInvites,
  listMembers,
  listProjects,
  redeemInvite,
  removeMember,
  restoreTeam,
  revokeInvite,
  setMemberRole,
  transferOwnership,
  type TeamInviteView,
  type TeamMemberView,
  type TeamProjectView,
  type TeamView,
  type TeamWritableRole,
  type TeamsFetch,
} from "@quin/services";
import {
  emptyList,
  useSelfHostedTeamsCatalog,
  type ListState,
  type SelfHostedTeamsCatalog,
  type TeamList,
} from "./useSelfHostedTeamsCatalog.js";

/**
 * 团队与成员管理的状态（PRD-Quin-Work.md FR-5.1 / FR-5.2 的客户端一半）。
 *
 * 这个文件负责**选中团队的内容**（成员/邀请/项目三个面）与**所有动作**；
 * 「连的是哪台实例、有哪些团队、选中了哪个、动作跑没跑完」在
 * `useSelfHostedTeamsCatalog.ts`——那个边界同时也是行数边界（本文件已接近 400 行）。
 *
 * 三条与本文件直接相关的取舍：
 * - **归档 / 恢复 / 删除三个动作只改团队本身**：成功后重读团队列表；删除还要把选中项
 *   清掉——那个团队已经不存在了，继续选中它只会让三个数据面停在旧数据上；
 * - **归档态下不再拉三个面**：界面会隐藏成员/邀请/项目卡片（理由见 TeamSettingsSection），
 *   继续发三个请求只是浪费——而且对一个已归档的团队，它们的内容本来就不该被编辑；
 * - **结果只落到还在选中的那个团队上**（`selectionRef`）。
 */

export type { TeamActionKey, TeamActionState, TeamList } from "./useSelfHostedTeamsCatalog.js";

export interface SelfHostedTeams {
  readonly configured: boolean;
  /** 已配好的实例地址（未配置时是空串）——界面用它说明"连的是哪台实例"。 */
  readonly baseUrl: string;
  /** 建邀请时一次性交付的明文码；**换团队或关掉界面就再也拿不到**（库里只有摘要）。 */
  readonly createdInvite: SelfHostedTeamsCatalog["createdInvite"];
  readonly invites: TeamList<TeamInviteView>;
  readonly members: TeamList<TeamMemberView>;
  readonly projects: TeamList<TeamProjectView>;
  readonly selectedTeam: TeamView | undefined;
  readonly selectedTeamId: string | null;
  readonly teams: TeamList<TeamView>;
  /** 某个动作当前的进行中/失败状态（界面按动作分别显示，互不干扰）。 */
  readonly actionState: SelfHostedTeamsCatalog["actionState"];
  readonly clearCreatedInvite: () => void;
  readonly selectTeam: (teamId: string | null) => void;
  readonly addMember: (input: { role: TeamWritableRole; userId: string }) => Promise<boolean>;
  /** 归档（可撤销）。需要 `manage_team`：服务端只认 owner。 */
  readonly archiveTeam: (teamId: string) => Promise<boolean>;
  readonly createInvite: (input: {
    email?: string | undefined;
    expiresAt?: number | undefined;
    label?: string | undefined;
    maxUses?: number | undefined;
    role: TeamWritableRole;
  }) => Promise<boolean>;
  readonly createProject: (input: {
    name: string;
    workspacePath?: string | undefined;
  }) => Promise<boolean>;
  readonly createTeam: (name: string) => Promise<boolean>;
  /** 解散（**不可撤销**，且服务端只接受已归档的团队）。二次确认是调用方的责任。 */
  readonly deleteTeam: (teamId: string) => Promise<boolean>;
  readonly redeemInvite: (code: string) => Promise<boolean>;
  readonly removeMember: (userId: string) => Promise<boolean>;
  readonly restoreTeam: (teamId: string) => Promise<boolean>;
  readonly revokeInvite: (inviteId: string) => Promise<boolean>;
  readonly setMemberRole: (input: { role: TeamWritableRole; userId: string }) => Promise<boolean>;
  readonly transferOwnership: (userId: string) => Promise<boolean>;
}

export function useSelfHostedTeams(fetchImpl: TeamsFetch | undefined = undefined): SelfHostedTeams {
  const catalog = useSelfHostedTeamsCatalog(fetchImpl);
  const { configured, deps, runAction, selectionRef } = catalog;
  const teamId = catalog.selectedTeamId;
  const selected = catalog.selectedTeam;
  const archived = selected?.archivedAt !== undefined;

  const [members, setMembers] = useState<ListState<TeamMemberView>>(emptyList);
  const [invites, setInvites] = useState<ListState<TeamInviteView>>(emptyList);
  const [projects, setProjects] = useState<ListState<TeamProjectView>>(emptyList);

  const applyTeamData = useCallback(
    async (id: string) => {
      setMembers((previous) => ({ ...previous, loading: true }));
      setInvites((previous) => ({ ...previous, loading: true }));
      setProjects((previous) => ({ ...previous, loading: true }));
      const [membersResult, invitesResult, projectsResult] = await Promise.all([
        listMembers(deps, { teamId: id }),
        listInvites(deps, { teamId: id }),
        listProjects(deps, { teamId: id }),
      ]);
      if (selectionRef.current !== id) return;
      setMembers(
        membersResult.ok
          ? { error: null, items: membersResult.members, loading: false }
          : { error: membersResult.error, items: [], loading: false },
      );
      setInvites(
        invitesResult.ok
          ? { error: null, items: invitesResult.invites, loading: false }
          : { error: invitesResult.error, items: [], loading: false },
      );
      setProjects(
        projectsResult.ok
          ? { error: null, items: projectsResult.projects, loading: false }
          : { error: projectsResult.error, items: [], loading: false },
      );
    },
    [deps, selectionRef],
  );

  useEffect(() => {
    // 归档态下不拉三个面：界面把它们换成了"已归档，先恢复"的说明，
    // 继续发三个请求既浪费又会把「读得到但改不了」的内容画出来。
    if (!configured || teamId === null || archived) {
      setMembers(emptyList());
      setInvites(emptyList());
      setProjects(emptyList());
      return;
    }
    void applyTeamData(teamId);
  }, [applyTeamData, archived, configured, teamId]);

  /**
   * 三个"刷新一个列表"的动作形状完全一样：取当前选中 id → 请求 → 比对 id → 落地。
   * 抽成一个工厂而不是抄三遍：抄三遍的话，将来给列表加一个字段（比如分页游标）
   * 一定会漏掉其中一份，而漏掉的那份不会报错，只是安静地少一个字段。
   */
  const makeRefresh = useCallback(
    <T>(
      setState: Dispatch<SetStateAction<ListState<T>>>,
      load: (teamId: string) => Promise<{ items: T[] } | { error: string }>,
    ) =>
      async (): Promise<void> => {
        const id = selectionRef.current;
        if (id === null) return;
        setState((previous) => ({ ...previous, loading: true }));
        const result = await load(id);
        if (selectionRef.current !== id) return;
        setState((previous) =>
          "items" in result
            ? { error: null, items: result.items, loading: false }
            : { ...previous, error: result.error, loading: false },
        );
      },
    [selectionRef],
  );

  const refreshMembers = useCallback(
    makeRefresh<TeamMemberView>(setMembers, async (id) => {
      const result = await listMembers(deps, { teamId: id });
      return result.ok ? { items: result.members } : { error: result.error };
    }),
    [deps, makeRefresh],
  );

  const refreshInvites = useCallback(
    makeRefresh<TeamInviteView>(setInvites, async (id) => {
      const result = await listInvites(deps, { teamId: id });
      return result.ok ? { items: result.invites } : { error: result.error };
    }),
    [deps, makeRefresh],
  );

  const refreshProjects = useCallback(
    makeRefresh<TeamProjectView>(setProjects, async (id) => {
      const result = await listProjects(deps, { teamId: id });
      return result.ok ? { items: result.projects } : { error: result.error };
    }),
    [deps, makeRefresh],
  );

  const createTeamAction = useCallback(
    async (name: string): Promise<boolean> => {
      let created: TeamView | undefined;
      const succeeded = await runAction("createTeam", async () => {
        const result = await createTeam(deps, { name });
        if (result.ok) created = result.team;
        return result;
      });
      if (!succeeded) return false;
      await catalog.teams.refresh();
      // 建完就选中它：否则用户还得在列表里认出自己刚建的那个团队。
      if (created !== undefined) catalog.selectTeam(created.teamId);
      return true;
    },
    [catalog, deps, runAction],
  );

  const addMemberAction = useCallback(
    async (input: { role: TeamWritableRole; userId: string }): Promise<boolean> => {
      const id = selectionRef.current;
      if (id === null) return false;
      const succeeded = await runAction("addMember", () =>
        addMember(deps, { role: input.role, teamId: id, userId: input.userId }),
      );
      if (succeeded) await applyTeamData(id);
      return succeeded;
    },
    [applyTeamData, deps, runAction, selectionRef],
  );

  const setMemberRoleAction = useCallback(
    async (input: { role: TeamWritableRole; userId: string }): Promise<boolean> => {
      const id = selectionRef.current;
      if (id === null) return false;
      const succeeded = await runAction("setMemberRole", () =>
        setMemberRole(deps, { role: input.role, teamId: id, userId: input.userId }),
      );
      if (succeeded) await applyTeamData(id);
      return succeeded;
    },
    [applyTeamData, deps, runAction, selectionRef],
  );

  const removeMemberAction = useCallback(
    async (userId: string): Promise<boolean> => {
      const id = selectionRef.current;
      if (id === null) return false;
      const succeeded = await runAction("removeMember", () =>
        removeMember(deps, { teamId: id, userId }),
      );
      if (succeeded) await applyTeamData(id);
      return succeeded;
    },
    [applyTeamData, deps, runAction, selectionRef],
  );

  const transferOwnershipAction = useCallback(
    async (userId: string): Promise<boolean> => {
      const id = selectionRef.current;
      if (id === null) return false;
      const succeeded = await runAction("transferOwnership", () =>
        transferOwnership(deps, { teamId: id, userId }),
      );
      // 我这边的角色也会变（owner → admin），团队列表与成员表都要重读。
      if (succeeded) {
        await applyTeamData(id);
        await catalog.teams.refresh();
      }
      return succeeded;
    },
    [applyTeamData, catalog, deps, runAction, selectionRef],
  );

  /**
   * 归档 / 恢复 / 删除。三者的共同点是**只改团队本身**，所以都必须重读团队列表
   * （否则界面上那个徽章要等到下次刷新才会变）。
   *
   * 三者都**显式收 teamId**，而不是"操作当前选中的团队"：这三个按钮画在各自那一行上，
   * 用户点的是哪一行就该改哪一行——靠"先选中"来定位团队，迟早会出现
   * "点的是列表里的 A、改的是上次选中的 B"。
   *
   * 需要连带处理选中项的只有两处：
   * - 恢复：若恢复的正是当前选中的团队，三个数据面要重新拉（归档期间它们没被加载过）；
   * - 删除：若删掉的正是当前选中的团队，必须清掉选中——它已经不存在了。
   */
  const archiveTeamAction = useCallback(
    async (teamId: string): Promise<boolean> => {
      const succeeded = await runAction("archiveTeam", () => archiveTeam(deps, { teamId }));
      if (succeeded) await catalog.teams.refresh();
      return succeeded;
    },
    [catalog, deps, runAction],
  );

  const restoreTeamAction = useCallback(
    async (teamId: string): Promise<boolean> => {
      const succeeded = await runAction("restoreTeam", () => restoreTeam(deps, { teamId }));
      if (!succeeded) return false;
      await catalog.teams.refresh();
      if (selectionRef.current === teamId) await applyTeamData(teamId);
      return true;
    },
    [applyTeamData, catalog, deps, runAction, selectionRef],
  );

  const deleteTeamAction = useCallback(
    async (teamId: string): Promise<boolean> => {
      const succeeded = await runAction("deleteTeam", () => deleteTeam(deps, { teamId }));
      if (!succeeded) return false;
      if (selectionRef.current === teamId) catalog.selectTeam(null);
      await catalog.teams.refresh();
      return true;
    },
    [catalog, deps, runAction, selectionRef],
  );

  const createInviteAction = useCallback(
    async (input: {
      email?: string | undefined;
      expiresAt?: number | undefined;
      label?: string | undefined;
      maxUses?: number | undefined;
      role: TeamWritableRole;
    }): Promise<boolean> => {
      const id = selectionRef.current;
      if (id === null) return false;
      const succeeded = await runAction("createInvite", async () => {
        const created = await createInvite(deps, { ...input, teamId: id });
        // 明文码只在这次响应里出现，成功就先收下来，别的动作失败也不能把它弄丢。
        if (created.ok) catalog.setCreatedInvite(created);
        return created;
      });
      if (succeeded) await refreshInvites();
      return succeeded;
    },
    [catalog, deps, refreshInvites, runAction, selectionRef],
  );

  const revokeInviteAction = useCallback(
    async (inviteId: string): Promise<boolean> => {
      const id = selectionRef.current;
      if (id === null) return false;
      const succeeded = await runAction("revokeInvite", () =>
        revokeInvite(deps, { inviteId, teamId: id }),
      );
      if (succeeded) await refreshInvites();
      return succeeded;
    },
    [deps, refreshInvites, runAction, selectionRef],
  );

  const redeemInviteAction = useCallback(
    async (code: string): Promise<boolean> => {
      let joinedTeamId: string | undefined;
      const succeeded = await runAction("redeemInvite", async () => {
        const result = await redeemInvite(deps, { code });
        if (result.ok) joinedTeamId = result.teamId;
        return result;
      });
      if (succeeded) {
        await catalog.teams.refresh();
        // 兑换成功就跳到刚加入的团队：否则用户还得自己在列表里找它。
        if (joinedTeamId !== undefined) catalog.selectTeam(joinedTeamId);
      }
      return succeeded;
    },
    [catalog, deps, runAction],
  );

  const createProjectAction = useCallback(
    async (input: { name: string; workspacePath?: string | undefined }): Promise<boolean> => {
      const id = selectionRef.current;
      if (id === null) return false;
      const succeeded = await runAction("createProject", () =>
        createProject(deps, { name: input.name, teamId: id, workspacePath: input.workspacePath }),
      );
      if (succeeded) await refreshProjects();
      return succeeded;
    },
    [deps, refreshProjects, runAction, selectionRef],
  );

  return {
    actionState: catalog.actionState,
    addMember: addMemberAction,
    archiveTeam: archiveTeamAction,
    baseUrl: catalog.baseUrl,
    clearCreatedInvite: catalog.clearCreatedInvite,
    configured,
    createInvite: createInviteAction,
    createProject: createProjectAction,
    createTeam: createTeamAction,
    createdInvite: catalog.createdInvite,
    deleteTeam: deleteTeamAction,
    invites: { ...invites, refresh: refreshInvites },
    members: { ...members, refresh: refreshMembers },
    projects: { ...projects, refresh: refreshProjects },
    redeemInvite: redeemInviteAction,
    removeMember: removeMemberAction,
    restoreTeam: restoreTeamAction,
    revokeInvite: revokeInviteAction,
    selectedTeam: selected,
    selectedTeamId: teamId,
    selectTeam: catalog.selectTeam,
    setMemberRole: setMemberRoleAction,
    teams: catalog.teams,
    transferOwnership: transferOwnershipAction,
  };
}
