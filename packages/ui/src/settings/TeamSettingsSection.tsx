import { useState } from "react";
import { ArchiveIcon, KeyRoundIcon, RotateCcwIcon, Trash2Icon, UsersIcon } from "lucide-react";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import { useConfirmDialog } from "@/hooks/useConfirmDialog.js";
import { useSelfHostedTeams } from "@/hooks/useSelfHostedTeams.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { SettingsGroupCard, SettingsRow } from "@/settings/SettingsPageParts.js";
import { TeamInvitesCard } from "@/settings/TeamInvitesCard.js";
import { TeamMembersCard } from "@/settings/TeamMembersCard.js";
import { TeamProjectsCard } from "@/settings/TeamProjectsCard.js";
import {
  canManageTeam,
  isTeamArchived,
  teamMemberUsage,
  teamRoleMessageId,
} from "@/settings/teamSettingsPresentation.js";

/**
 * 设置页「团队」分节（PRD FR-5.1 / FR-5.2 的客户端一半）。
 *
 * 页面结构照既有分节的口径：顶部一句话说明 + 若干 `SettingsGroupCard`；
 * 团队列表是**选一个再管**的形态——成员、邀请、项目三个面都挂在选中的团队上，
 * 因此没选团队时它们不渲染，而不是渲染成空的、看起来像"这个团队没人"。
 *
 * 凭据不在这里填：与自托管实例分节共用 `baseUrl` / `token`（同一个实例的账号一套凭据）。
 * 未配置时显示的是**引导**而不是错误——"还没连接实例"与"连不上实例"是两件事。
 *
 * **归档态换掉三个面，而不是把它们置灰**（见下方 `archived` 分支的理由）。
 * 列表**包含已归档的团队**（钩子显式索取）：要显示徽章、要给恢复/删除入口，
 * 界面就必须看得见它们；服务端那份「默认看不见」的口径是给日常视图的。
 */
export function TeamSettingsSection() {
  const { intl } = useQuinIntl();
  const teams = useSelfHostedTeams();
  const confirmDialog = useConfirmDialog();
  const [nameDraft, setNameDraft] = useState("");
  const [redeemDraft, setRedeemDraft] = useState("");
  const createState = teams.actionState("createTeam");
  const redeemState = teams.actionState("redeemInvite");
  const archiveState = teams.actionState("archiveTeam");
  const restoreState = teams.actionState("restoreTeam");
  const deleteState = teams.actionState("deleteTeam");
  const archived = isTeamArchived(teams.selectedTeam);
  const lifecycleBusy = archiveState.pending || restoreState.pending || deleteState.pending;
  const lifecycleError =
    [archiveState.error, restoreState.error, deleteState.error].find(
      (message) => message !== null,
    ) ?? null;

  if (!teams.configured) {
    return (
      <div className="min-w-0 space-y-6" data-teams-configured="false" data-teams-settings="true">
        <p className="text-ui-base leading-6 text-foreground-subtle">
          {intl.formatMessage({ id: "settings.teams.description" })}
        </p>
        <SettingsGroupCard>
          <SettingsRow
            description={intl.formatMessage({ id: "settings.teams.unconfigured.description" })}
            label={
              <span className="inline-flex items-center gap-2">
                <UsersIcon aria-hidden="true" className="size-4" />
                {intl.formatMessage({ id: "settings.teams.unconfigured.title" })}
              </span>
            }
            control={<span aria-hidden="true" />}
          />
        </SettingsGroupCard>
      </div>
    );
  }

  const listDescription = (() => {
    if (teams.teams.loading) return intl.formatMessage({ id: "settings.teams.list.loading" });
    if (teams.teams.error !== null) {
      return intl.formatMessage({ id: "settings.teams.list.error" }, { reason: teams.teams.error });
    }
    if (teams.teams.items.length === 0) {
      return intl.formatMessage({ id: "settings.teams.list.empty" });
    }
    return intl.formatMessage({ id: "settings.teams.list.description" });
  })();

  const createTeam = async (): Promise<void> => {
    if (nameDraft.trim() === "") return;
    if (await teams.createTeam(nameDraft.trim())) setNameDraft("");
  };

  const redeem = async (): Promise<void> => {
    if (redeemDraft.trim() === "") return;
    if (await teams.redeemInvite(redeemDraft.trim())) setRedeemDraft("");
  };

  /** 归档可撤销，所以确认文案说的是「随时能恢复」，不是恐吓。 */
  const requestArchive = async (teamId: string, teamName: string): Promise<void> => {
    const confirmed = await confirmDialog({
      title: intl.formatMessage({ id: "settings.teams.archive.confirmTitle" }, { team: teamName }),
      description: intl.formatMessage(
        { id: "settings.teams.archive.confirmDescription" },
        { team: teamName },
      ),
      confirmLabel: intl.formatMessage({ id: "settings.teams.archive.confirmAction" }),
      confirmVariant: "default",
    });
    if (confirmed) await teams.archiveTeam(teamId);
  };

  const requestRestore = async (teamId: string, teamName: string): Promise<void> => {
    const confirmed = await confirmDialog({
      title: intl.formatMessage({ id: "settings.teams.restore.confirmTitle" }, { team: teamName }),
      description: intl.formatMessage(
        { id: "settings.teams.restore.confirmDescription" },
        { team: teamName },
      ),
      confirmLabel: intl.formatMessage({ id: "settings.teams.restore.confirmAction" }),
      confirmVariant: "default",
    });
    if (confirmed) await teams.restoreTeam(teamId);
  };

  /**
   * 解散的确认文案**必须自己写明不可撤销**：这是整个界面里唯一一个无法回退的动作，
   * 而"确认删除？"这种问法读起来像"确认关掉这个面板"。文案里同时点出会一起消失的东西
   * （成员、邀请、项目），因为用户真正在做的是决定"这些要不要一起没"。
   */
  const requestDelete = async (teamId: string, teamName: string): Promise<void> => {
    const confirmed = await confirmDialog({
      title: intl.formatMessage({ id: "settings.teams.delete.confirmTitle" }, { team: teamName }),
      description: intl.formatMessage(
        { id: "settings.teams.delete.confirmDescription" },
        { team: teamName },
      ),
      confirmLabel: intl.formatMessage({ id: "settings.teams.delete.confirmAction" }),
      confirmVariant: "destructive",
    });
    if (confirmed) await teams.deleteTeam(teamId);
  };

  return (
    <div className="min-w-0 space-y-6" data-teams-configured="true" data-teams-settings="true">
      <p className="text-ui-base leading-6 text-foreground-subtle">
        {intl.formatMessage({ id: "settings.teams.description" })}
      </p>

      <SettingsGroupCard>
        <SettingsRow
          description={listDescription}
          label={
            <span className="inline-flex items-center gap-2">
              <UsersIcon aria-hidden="true" className="size-4" />
              {intl.formatMessage({ id: "settings.teams.list.label" })}
            </span>
          }
          control={
            <Button
              data-teams-refresh="true"
              disabled={teams.teams.loading}
              onClick={() => void teams.teams.refresh()}
              size="sm"
              type="button"
              variant="ghost"
            >
              {intl.formatMessage({ id: "settings.teams.list.refresh" })}
            </Button>
          }
        />

        {teams.teams.items.map((team) => {
          const selected = team.teamId === teams.selectedTeamId;
          const usage = teamMemberUsage(team);
          return (
            <div
              key={team.teamId}
              className="flex flex-col gap-2 border-t border-border px-4 py-3 sm:flex-row sm:items-center"
              data-team-archived={isTeamArchived(team) ? "true" : "false"}
              data-team-row={team.teamId}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-ui-base font-medium text-foreground">
                    {team.name}
                  </span>
                  {isTeamArchived(team) ? (
                    <span
                      className="shrink-0 rounded-md bg-surface px-2 py-0.5 text-ui-xs text-foreground-subtle"
                      data-team-archived-badge="true"
                    >
                      {intl.formatMessage({ id: "settings.teams.archived.badge" })}
                    </span>
                  ) : null}
                </div>
                <div className="truncate text-ui-xs text-foreground-subtle">
                  {team.teamId}
                  {usage === undefined
                    ? null
                    : ` · ${intl.formatMessage(
                        { id: "settings.teams.members.usage" },
                        { count: usage.memberCount, limit: usage.memberLimit },
                      )}`}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {team.role === undefined ? null : (
                  <span className="rounded-md bg-surface px-2 py-0.5 text-ui-xs text-foreground-subtle">
                    {intl.formatMessage({ id: teamRoleMessageId(team.role) })}
                  </span>
                )}
                <Button
                  aria-pressed={selected}
                  data-team-select={team.teamId}
                  onClick={() => teams.selectTeam(selected ? null : team.teamId)}
                  size="sm"
                  type="button"
                  variant={selected ? "secondary" : "outline"}
                >
                  {intl.formatMessage({
                    id: selected ? "settings.teams.list.selected" : "settings.teams.list.select",
                  })}
                </Button>
                {/* 归档/恢复/删除画在**各自那一行**上，并把这一行的 teamId 显式传给动作：
                    否则用户会以为点的是这一行、其实改的是"上次选中的那个"。 */}
                {canManageTeam(team.role) ? (
                  <>
                    {isTeamArchived(team) ? (
                      <Button
                        data-team-restore="true"
                        disabled={lifecycleBusy}
                        onClick={() => void requestRestore(team.teamId, team.name)}
                        size="sm"
                        type="button"
                        variant="outline"
                      >
                        <RotateCcwIcon aria-hidden="true" data-icon="inline-start" />
                        {intl.formatMessage({ id: "settings.teams.restore.action" })}
                      </Button>
                    ) : (
                      <Button
                        data-team-archive="true"
                        disabled={lifecycleBusy}
                        onClick={() => void requestArchive(team.teamId, team.name)}
                        size="sm"
                        type="button"
                        variant="outline"
                      >
                        <ArchiveIcon aria-hidden="true" data-icon="inline-start" />
                        {intl.formatMessage({ id: "settings.teams.archive.action" })}
                      </Button>
                    )}
                    {/* 删除只对**已归档**的团队开放：未归档时服务端会回 409（先归档），
                        把按钮画出来只会制造一次注定失败的点击。两段式的第一段在界面上
                        也必须看得见，否则用户会以为"删除"这个功能坏了。 */}
                    {isTeamArchived(team) ? (
                      <Button
                        data-team-delete="true"
                        disabled={lifecycleBusy}
                        onClick={() => void requestDelete(team.teamId, team.name)}
                        size="sm"
                        type="button"
                        variant="destructive"
                      >
                        <Trash2Icon aria-hidden="true" data-icon="inline-start" />
                        {intl.formatMessage({ id: "settings.teams.delete.action" })}
                      </Button>
                    ) : null}
                  </>
                ) : null}
              </div>
            </div>
          );
        })}

        {lifecycleError === null ? null : (
          <p
            className="border-t border-border px-4 py-3 text-ui-xs text-destructive"
            data-teams-lifecycle-error="true"
          >
            {lifecycleError}
          </p>
        )}

        <div className="border-t border-border px-4 py-3">
          <div className="text-ui-base font-medium text-foreground">
            {intl.formatMessage({ id: "settings.teams.create.label" })}
          </div>
          <p className="mt-1 text-ui-base leading-6 text-foreground-subtle">
            {intl.formatMessage({ id: "settings.teams.create.description" })}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Input
              aria-label={intl.formatMessage({ id: "settings.teams.create.label" })}
              className="w-[220px]"
              data-team-name-draft="true"
              disabled={createState.pending}
              onChange={(event) => setNameDraft(event.target.value)}
              placeholder={intl.formatMessage({ id: "settings.teams.create.placeholder" })}
              value={nameDraft}
            />
            <Button
              data-team-create="true"
              disabled={createState.pending || nameDraft.trim() === ""}
              onClick={() => void createTeam()}
              size="sm"
              type="button"
              variant="secondary"
            >
              {intl.formatMessage({ id: "settings.teams.create.action" })}
            </Button>
          </div>
          {createState.error === null ? null : (
            <p className="mt-2 text-ui-xs text-destructive" data-teams-create-error="true">
              {createState.error}
            </p>
          )}
        </div>
      </SettingsGroupCard>

      {teams.selectedTeamId === null ? (
        <p className="text-ui-base text-foreground-subtle">
          {intl.formatMessage({ id: "settings.teams.list.selectHint" })}
        </p>
      ) : archived ? (
        /*
         * 归档态**把三张卡整体换成一段说明**，而不是把它们置灰。
         * 理由：那三张卡里各有一半是表单（加成员、建邀请、建项目），置灰的表单看起来
         * 像"暂时不可用"或"我权限不够"，而真实原因是团队已归档、要先恢复——
         * 用户会去点刷新、去查角色，就是不会想到"恢复"。换成一句指名道姓的说明，
         * 下一步（按上面的「恢复」）就摆在眼前。
         */
        <SettingsGroupCard>
          <div className="px-4 py-3" data-team-archived-notice="true">
            <div className="text-ui-base font-medium text-foreground">
              {intl.formatMessage({ id: "settings.teams.archived.noticeTitle" })}
            </div>
            <p className="mt-1 text-ui-base leading-6 text-foreground-subtle">
              {intl.formatMessage({ id: "settings.teams.archived.notice" })}
            </p>
          </div>
        </SettingsGroupCard>
      ) : (
        <>
          <TeamMembersCard teams={teams} />
          <TeamInvitesCard teams={teams} />
          <TeamProjectsCard teams={teams} />
        </>
      )}

      <SettingsGroupCard>
        <div className="px-4 py-3">
          <div className="inline-flex items-center gap-2 text-ui-base font-medium text-foreground">
            <KeyRoundIcon aria-hidden="true" className="size-4" />
            {intl.formatMessage({ id: "settings.teams.redeem.title" })}
          </div>
          <p className="mt-1 text-ui-base leading-6 text-foreground-subtle">
            {intl.formatMessage({ id: "settings.teams.redeem.description" })}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Input
              aria-label={intl.formatMessage({ id: "settings.teams.redeem.title" })}
              className="w-[220px]"
              data-team-redeem-code="true"
              disabled={redeemState.pending}
              onChange={(event) => setRedeemDraft(event.target.value)}
              placeholder={intl.formatMessage({ id: "settings.teams.redeem.placeholder" })}
              value={redeemDraft}
            />
            <Button
              data-team-redeem="true"
              disabled={redeemState.pending || redeemDraft.trim() === ""}
              onClick={() => void redeem()}
              size="sm"
              type="button"
              variant="secondary"
            >
              {intl.formatMessage({ id: "settings.teams.redeem.action" })}
            </Button>
          </div>
          {redeemState.error === null ? null : (
            <p className="mt-2 text-ui-xs text-destructive" data-team-redeem-error="true">
              {redeemState.error}
            </p>
          )}
        </div>
      </SettingsGroupCard>
    </div>
  );
}
