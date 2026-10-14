import { useState } from "react";
import type { TeamRole } from "@quin/services";
import { CrownIcon, UserPlusIcon, UsersIcon } from "lucide-react";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { useConfirmDialog } from "@/hooks/useConfirmDialog.js";
import type { SelfHostedTeams } from "@/hooks/useSelfHostedTeams.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { SettingsGroupCard, SettingsRow } from "@/settings/SettingsPageParts.js";
import {
  TEAM_WRITABLE_ROLES,
  canManageMembers,
  canManageTeam,
  teamRoleMessageId,
  type TeamWritableRole,
} from "@/settings/teamSettingsPresentation.js";

/**
 * 团队成员（PRD FR-5.1）。
 *
 * 三条刻意的取舍：
 * - **owner 那一行不给改也不给删**：服务端本来就会以 409 拒绝（先移交所有权），
 *   把按钮画出来只会制造一次注定失败的点击；
 * - **改角色要先点保存**：下拉框的每一次移动都是一次权限变更，不能做成"滑到哪就是哪"；
 * - **危险动作各自二次确认**：移除成员与移交所有权都经 `useConfirmDialog`，
 *   与仓库既有的删除确认同一套。
 *
 * 界面这层的判定只决定"按钮画不画"，服务端仍会逐次判定（见 `teamSettingsPresentation`）。
 */
export function TeamMembersCard({ teams }: { teams: SelfHostedTeams }) {
  const { intl } = useQuinIntl();
  const confirmDialog = useConfirmDialog();
  const [newUserId, setNewUserId] = useState("");
  const [newRole, setNewRole] = useState<TeamWritableRole>("member");
  const [roleDrafts, setRoleDrafts] = useState<Record<string, TeamWritableRole>>({});

  const myRole = teams.selectedTeam?.role;
  const manageable = canManageMembers(myRole);
  const canTransfer = canManageTeam(myRole);
  const addState = teams.actionState("addMember");
  const roleState = teams.actionState("setMemberRole");
  const removeState = teams.actionState("removeMember");
  const transferState = teams.actionState("transferOwnership");
  const busy =
    addState.pending || roleState.pending || removeState.pending || transferState.pending;
  const actionError =
    [addState.error, roleState.error, removeState.error, transferState.error].find(
      (message) => message !== null,
    ) ?? null;

  const roleLabel = (role: TeamRole): string => intl.formatMessage({ id: teamRoleMessageId(role) });

  const description = manageable
    ? intl.formatMessage({ id: "settings.teams.members.description" })
    : intl.formatMessage(
        { id: "settings.teams.members.readOnly" },
        { role: myRole === undefined ? "" : roleLabel(myRole) },
      );

  const requestRemoval = async (userId: string): Promise<void> => {
    const confirmed = await confirmDialog({
      title: intl.formatMessage({ id: "settings.teams.members.remove.confirmTitle" }),
      description: intl.formatMessage(
        { id: "settings.teams.members.remove.confirmDescription" },
        { userId },
      ),
      confirmLabel: intl.formatMessage({ id: "settings.teams.members.remove.confirmAction" }),
      confirmVariant: "destructive",
    });
    if (confirmed) await teams.removeMember(userId);
  };

  const requestTransfer = async (userId: string): Promise<void> => {
    const confirmed = await confirmDialog({
      title: intl.formatMessage({ id: "settings.teams.members.transfer.confirmTitle" }),
      description: intl.formatMessage(
        { id: "settings.teams.members.transfer.confirmDescription" },
        { userId },
      ),
      confirmLabel: intl.formatMessage({ id: "settings.teams.members.transfer.confirmAction" }),
      confirmVariant: "destructive",
    });
    if (confirmed) await teams.transferOwnership(userId);
  };

  const addMember = async (): Promise<void> => {
    const userId = newUserId.trim();
    if (userId === "") return;
    if (await teams.addMember({ role: newRole, userId })) setNewUserId("");
  };

  const hasOwner = teams.members.items.some((member) => member.role === "owner");

  return (
    <SettingsGroupCard>
      <SettingsRow
        label={
          <span className="inline-flex items-center gap-2">
            <UsersIcon aria-hidden="true" className="size-4" />
            {intl.formatMessage({ id: "settings.teams.members.title" })}
          </span>
        }
        description={description}
        control={
          <Button
            data-team-members-refresh="true"
            disabled={teams.members.loading}
            onClick={() => void teams.members.refresh()}
            size="sm"
            type="button"
            variant="ghost"
          >
            {intl.formatMessage({ id: "settings.teams.members.refresh" })}
          </Button>
        }
      />

      {teams.members.items.length === 0 ? (
        <p className="border-t border-border px-4 py-3 text-ui-base text-foreground-subtle">
          {intl.formatMessage({
            id: teams.members.loading
              ? "settings.teams.members.loading"
              : "settings.teams.members.empty",
          })}
        </p>
      ) : (
        teams.members.items.map((member) => {
          const isOwner = member.role === "owner";
          // owner 行不渲染下拉框（它由"移交所有权"改变），这里只是给类型一个合法取值。
          const draft: TeamWritableRole =
            roleDrafts[member.userId] ?? (isOwner ? "admin" : member.role);
          const changed = !isOwner && draft !== member.role;
          return (
            <div
              key={member.userId}
              className="flex flex-col gap-2 border-t border-border px-4 py-3 sm:flex-row sm:items-center"
              data-team-member={member.userId}
            >
              <div className="flex min-w-0 flex-1 items-center gap-2">
                {isOwner ? (
                  <CrownIcon
                    aria-hidden="true"
                    className="size-3.5 shrink-0 text-foreground-subtle"
                  />
                ) : null}
                <span className="truncate text-ui-base font-medium text-foreground">
                  {member.userId}
                </span>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {isOwner ? (
                  <span className="rounded-md bg-surface px-2 py-0.5 text-ui-xs text-foreground-subtle">
                    {roleLabel(member.role)}
                  </span>
                ) : (
                  <Select
                    onValueChange={(value) =>
                      setRoleDrafts((previous) => ({
                        ...previous,
                        [member.userId]: value as TeamWritableRole,
                      }))
                    }
                    value={draft}
                  >
                    <SelectTrigger
                      aria-label={intl.formatMessage({ id: "settings.teams.members.roleLabel" })}
                      className="w-[120px]"
                      disabled={!manageable || busy}
                      size="sm"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TEAM_WRITABLE_ROLES.map((role) => (
                        <SelectItem key={role} value={role}>
                          {roleLabel(role)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {changed ? (
                  <Button
                    disabled={busy}
                    onClick={() => void teams.setMemberRole({ role: draft, userId: member.userId })}
                    size="sm"
                    type="button"
                    variant="secondary"
                  >
                    {intl.formatMessage({ id: "settings.teams.members.save" })}
                  </Button>
                ) : null}
                {canTransfer && !isOwner ? (
                  <Button
                    disabled={busy}
                    onClick={() => void requestTransfer(member.userId)}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    {intl.formatMessage({ id: "settings.teams.members.transfer" })}
                  </Button>
                ) : null}
                {manageable && !isOwner ? (
                  <Button
                    disabled={busy}
                    onClick={() => void requestRemoval(member.userId)}
                    size="sm"
                    type="button"
                    variant="destructive"
                  >
                    {intl.formatMessage({ id: "settings.teams.members.remove" })}
                  </Button>
                ) : null}
              </div>
            </div>
          );
        })
      )}

      {hasOwner ? (
        <p className="border-t border-border px-4 py-2 text-ui-xs leading-5 text-foreground-subtle">
          {intl.formatMessage({ id: "settings.teams.members.ownerHint" })}
        </p>
      ) : null}

      {/* 添加成员用整行的表单块，而不是 SettingsRow 的 280px 控制列：
          账号 ID + 角色 + 按钮在窄列里会被挤成两行，与邀请/项目两块也不一致。 */}
      <div className="border-t border-border px-4 py-3">
        <div className="text-ui-base font-medium text-foreground">
          {intl.formatMessage({ id: "settings.teams.members.add.label" })}
        </div>
        <p className="mt-1 text-ui-base leading-6 text-foreground-subtle">
          {intl.formatMessage({ id: "settings.teams.members.add.description" })}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Input
            aria-label={intl.formatMessage({ id: "settings.teams.members.add.userIdLabel" })}
            className="w-[180px]"
            data-team-add-user-id="true"
            disabled={!manageable || busy}
            onChange={(event) => setNewUserId(event.target.value)}
            placeholder={intl.formatMessage({
              id: "settings.teams.members.add.userIdPlaceholder",
            })}
            value={newUserId}
          />
          <Select onValueChange={(value) => setNewRole(value as TeamWritableRole)} value={newRole}>
            <SelectTrigger
              aria-label={intl.formatMessage({ id: "settings.teams.members.roleLabel" })}
              className="w-[110px]"
              disabled={!manageable || busy}
              size="sm"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TEAM_WRITABLE_ROLES.map((role) => (
                <SelectItem key={role} value={role}>
                  {roleLabel(role)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            data-team-add-member="true"
            disabled={!manageable || busy || newUserId.trim() === ""}
            onClick={() => void addMember()}
            size="sm"
            type="button"
            variant="secondary"
          >
            <UserPlusIcon aria-hidden="true" data-icon="inline-start" />
            {intl.formatMessage({ id: "settings.teams.members.add.action" })}
          </Button>
        </div>
      </div>

      {actionError === null ? null : (
        <p
          className="border-t border-border px-4 py-3 text-ui-xs text-destructive"
          data-team-members-error="true"
        >
          {actionError}
        </p>
      )}
      {teams.members.error === null ? null : (
        <p className="border-t border-border px-4 py-3 text-ui-xs text-destructive">
          {intl.formatMessage(
            { id: "settings.teams.members.error" },
            { reason: teams.members.error },
          )}
        </p>
      )}
    </SettingsGroupCard>
  );
}
