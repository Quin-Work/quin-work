import { useState } from "react";
import type { TeamRole } from "@luan/services";
import { MailPlusIcon } from "lucide-react";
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
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import { SettingsGroupCard, SettingsRow } from "@/settings/SettingsPageParts.js";
import {
  MAX_INVITE_EXPIRY_DAYS,
  MAX_INVITE_USES,
  TEAM_WRITABLE_ROLES,
  canManageMembers,
  inviteDisplayName,
  inviteRemainingUses,
  isInvitePending,
  resolveInviteExpiryDraft,
  resolveInviteMaxUsesDraft,
  teamInviteStatusMessageId,
  teamRoleMessageId,
  type TeamWritableRole,
} from "@/settings/teamSettingsPresentation.js";

/**
 * 团队邀请（PRD FR-5.2）。
 *
 * 三件事必须说清楚，否则用户会以为系统把码弄丢了：
 * - **明文码只显示一次**（库里只有摘要，列表也刻意不回带码），所以创建成功后就地展示，
 *   并明确写"关掉就看不到"；复制走的是浏览器剪贴板，环境不允许时如实报错；
 * - **状态是服务端派生的**（待接受 / 已用完 / 已过期 / 已撤销），界面只负责显示，
 *   不自己按时间推算——两处各算一次必然漂移；
 * - **次数与天数在提交前就地校验**：非法输入禁用按钮并说明原因，而不是把它发给服务端换一个 400。
 */
export function TeamInvitesCard({ teams }: { teams: SelfHostedTeams }) {
  const { intl } = useLuanIntl();
  const confirmDialog = useConfirmDialog();
  const [role, setRole] = useState<TeamWritableRole>("member");
  const [email, setEmail] = useState("");
  const [label, setLabel] = useState("");
  const [maxUsesDraftInput, setMaxUsesDraftInput] = useState("");
  const [expiryDaysInput, setExpiryDaysInput] = useState("");
  const [copyState, setCopyState] = useState<"copied" | "failed" | "idle">("idle");

  const manageable = canManageMembers(teams.selectedTeam?.role);
  const createState = teams.actionState("createInvite");
  const revokeState = teams.actionState("revokeInvite");
  const busy = createState.pending || revokeState.pending;
  // 只判"合法不合法"，不取时间戳：真正的过期时间在点击那一刻才算（见下面的创建动作）。
  const draftsInvalid =
    resolveInviteMaxUsesDraft(maxUsesDraftInput).kind === "invalid" ||
    resolveInviteExpiryDraft(expiryDaysInput, 0).kind === "invalid";

  const roleLabel = (value: TeamRole): string =>
    intl.formatMessage({ id: teamRoleMessageId(value) });

  const copy = async (text: string): Promise<void> => {
    if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
      setCopyState("failed");
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  };

  const create = async (): Promise<void> => {
    const maxUses = resolveInviteMaxUsesDraft(maxUsesDraftInput);
    const expiry = resolveInviteExpiryDraft(expiryDaysInput, Date.now());
    if (maxUses.kind === "invalid" || expiry.kind === "invalid") return;
    const succeeded = await teams.createInvite({
      role,
      ...(email.trim() === "" ? {} : { email: email.trim() }),
      ...(label.trim() === "" ? {} : { label: label.trim() }),
      ...(maxUses.kind === "value" ? { maxUses: maxUses.maxUses } : {}),
      ...(expiry.kind === "value" ? { expiresAt: expiry.expiresAt } : {}),
    });
    if (succeeded) {
      setEmail("");
      setLabel("");
      setMaxUsesDraftInput("");
      setExpiryDaysInput("");
      setCopyState("idle");
    }
  };

  const requestRevoke = async (inviteId: string): Promise<void> => {
    const confirmed = await confirmDialog({
      title: intl.formatMessage({ id: "settings.teams.invites.revoke.confirmTitle" }),
      description: intl.formatMessage({ id: "settings.teams.invites.revoke.confirmDescription" }),
      confirmLabel: intl.formatMessage({ id: "settings.teams.invites.revoke.confirmAction" }),
      confirmVariant: "destructive",
    });
    if (confirmed) await teams.revokeInvite(inviteId);
  };

  const created = teams.createdInvite;
  const createdInviteUrl = created?.inviteUrl;

  return (
    <SettingsGroupCard>
      <SettingsRow
        label={
          <span className="inline-flex items-center gap-2">
            <MailPlusIcon aria-hidden="true" className="size-4" />
            {intl.formatMessage({ id: "settings.teams.invites.title" })}
          </span>
        }
        description={intl.formatMessage({ id: "settings.teams.invites.description" })}
        control={
          <Button
            data-team-invites-refresh="true"
            disabled={teams.invites.loading}
            onClick={() => void teams.invites.refresh()}
            size="sm"
            type="button"
            variant="ghost"
          >
            {intl.formatMessage({ id: "settings.teams.invites.refresh" })}
          </Button>
        }
      />

      {created === null ? null : (
        <div className="border-t border-border px-4 py-3" data-team-invite-code="true">
          <div className="text-ui-base font-medium text-foreground">
            {intl.formatMessage({ id: "settings.teams.invites.code.title" })}
          </div>
          <p className="mt-1 text-ui-xs leading-5 text-foreground-subtle">
            {intl.formatMessage({ id: "settings.teams.invites.code.description" })}
          </p>
          <code className="mt-2 block break-all rounded-md bg-surface px-2 py-1 font-mono text-ui-base text-foreground">
            {created.code}
          </code>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button
              data-team-invite-copy-code="true"
              onClick={() => void copy(created.code)}
              size="sm"
              type="button"
              variant="secondary"
            >
              {intl.formatMessage({ id: "settings.teams.invites.code.copy" })}
            </Button>
            {createdInviteUrl === undefined ? null : (
              <Button
                onClick={() => void copy(createdInviteUrl)}
                size="sm"
                type="button"
                variant="ghost"
              >
                {intl.formatMessage({ id: "settings.teams.invites.link.copy" })}
              </Button>
            )}
            <Button
              onClick={() => teams.clearCreatedInvite()}
              size="sm"
              type="button"
              variant="ghost"
            >
              {intl.formatMessage({ id: "settings.teams.invites.code.dismiss" })}
            </Button>
          </div>
          {copyState === "copied" ? (
            <p className="mt-1 text-ui-xs text-foreground-subtle">
              {intl.formatMessage({ id: "settings.teams.invites.code.copied" })}
            </p>
          ) : null}
          {copyState === "failed" ? (
            <p className="mt-1 text-ui-xs text-destructive">
              {intl.formatMessage({ id: "settings.teams.invites.code.copyFailed" })}
            </p>
          ) : null}
        </div>
      )}

      {teams.invites.items.length === 0 ? (
        <p className="border-t border-border px-4 py-3 text-ui-base text-foreground-subtle">
          {intl.formatMessage({
            id: teams.invites.loading
              ? "settings.teams.invites.loading"
              : "settings.teams.invites.empty",
          })}
        </p>
      ) : (
        teams.invites.items.map((invite) => {
          const pending = isInvitePending(invite.status);
          const remaining = inviteRemainingUses(invite);
          return (
            <div
              key={invite.inviteId}
              className="flex flex-col gap-2 border-t border-border px-4 py-3 sm:flex-row sm:items-center"
              data-team-invite={invite.inviteId}
            >
              <div className="min-w-0 flex-1">
                <div className="truncate text-ui-base font-medium text-foreground">
                  {inviteDisplayName(invite)}
                </div>
                <div className="truncate text-ui-xs text-foreground-subtle">
                  {roleLabel(invite.role)}
                  {" · "}
                  {intl.formatMessage({
                    id: teamInviteStatusMessageId(invite.status ?? "pending"),
                  })}
                  {remaining === undefined
                    ? ""
                    : ` · ${intl.formatMessage(
                        { id: "settings.teams.invites.remaining" },
                        { count: remaining },
                      )}`}
                </div>
              </div>
              {manageable && pending ? (
                <Button
                  disabled={busy}
                  onClick={() => void requestRevoke(invite.inviteId)}
                  size="sm"
                  type="button"
                  variant="destructive"
                >
                  {intl.formatMessage({ id: "settings.teams.invites.revoke" })}
                </Button>
              ) : null}
            </div>
          );
        })
      )}

      <div className="border-t border-border px-4 py-3">
        <div className="text-ui-base font-medium text-foreground">
          {intl.formatMessage({ id: "settings.teams.invites.create" })}
        </div>
        <p className="mt-1 text-ui-base leading-6 text-foreground-subtle">
          {intl.formatMessage({ id: "settings.teams.invites.createDescription" })}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Select onValueChange={(value) => setRole(value as TeamWritableRole)} value={role}>
            <SelectTrigger
              aria-label={intl.formatMessage({ id: "settings.teams.invites.roleLabel" })}
              className="w-[110px]"
              disabled={!manageable || busy}
              size="sm"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TEAM_WRITABLE_ROLES.map((value) => (
                <SelectItem key={value} value={value}>
                  {roleLabel(value)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            aria-label={intl.formatMessage({ id: "settings.teams.invites.emailLabel" })}
            className="w-[200px]"
            disabled={!manageable || busy}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={intl.formatMessage({ id: "settings.teams.invites.emailPlaceholder" })}
            value={email}
          />
          <Input
            aria-label={intl.formatMessage({ id: "settings.teams.invites.labelLabel" })}
            className="w-[160px]"
            disabled={!manageable || busy}
            onChange={(event) => setLabel(event.target.value)}
            placeholder={intl.formatMessage({ id: "settings.teams.invites.labelPlaceholder" })}
            value={label}
          />
          <Input
            aria-label={intl.formatMessage({ id: "settings.teams.invites.maxUsesLabel" })}
            className="w-[90px]"
            disabled={!manageable || busy}
            onChange={(event) => setMaxUsesDraftInput(event.target.value)}
            placeholder={intl.formatMessage({ id: "settings.teams.invites.maxUsesPlaceholder" })}
            value={maxUsesDraftInput}
          />
          <Input
            aria-label={intl.formatMessage({ id: "settings.teams.invites.expiresLabel" })}
            className="w-[90px]"
            disabled={!manageable || busy}
            onChange={(event) => setExpiryDaysInput(event.target.value)}
            placeholder={intl.formatMessage({ id: "settings.teams.invites.expiresPlaceholder" })}
            value={expiryDaysInput}
          />
          <Button
            data-team-invite-create="true"
            disabled={!manageable || busy || draftsInvalid}
            onClick={() => void create()}
            size="sm"
            type="button"
            variant="secondary"
          >
            {intl.formatMessage({ id: "settings.teams.invites.create" })}
          </Button>
        </div>
        {draftsInvalid ? (
          <p className="mt-2 text-ui-xs text-destructive">
            {intl.formatMessage(
              { id: "settings.teams.invites.draftInvalid" },
              { maxDays: MAX_INVITE_EXPIRY_DAYS, maxUses: MAX_INVITE_USES },
            )}
          </p>
        ) : null}
        {createState.error === null && revokeState.error === null ? null : (
          <p className="mt-2 text-ui-xs text-destructive" data-team-invites-error="true">
            {createState.error ?? revokeState.error}
          </p>
        )}
        {teams.invites.error === null ? null : (
          <p className="mt-2 text-ui-xs text-destructive">
            {intl.formatMessage(
              { id: "settings.teams.invites.error" },
              { reason: teams.invites.error },
            )}
          </p>
        )}
      </div>
    </SettingsGroupCard>
  );
}
