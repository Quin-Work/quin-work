import { useState } from "react";
import { FolderPlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import type { SelfHostedTeams } from "@/hooks/useSelfHostedTeams.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import { SettingsGroupCard, SettingsRow } from "@/settings/SettingsPageParts.js";
import { canManageTeam } from "@/settings/teamSettingsPresentation.js";

/**
 * 团队项目（PRD FR-5.1 的项目面）。
 *
 * `workspacePath` 是 `/api/server-info` 里工作区列表的来源：**不填就只是一个名字**，
 * 客户端打不开它。所以这一栏的说明写清楚了它决定什么，而不是留一个空白的可选框。
 *
 * 建项目需要 `manage_team`（服务端就是按这个权限判的），因此只有 owner 看得到输入框。
 */
export function TeamProjectsCard({ teams }: { teams: SelfHostedTeams }) {
  const { intl } = useLuanIntl();
  const [name, setName] = useState("");
  const [workspacePath, setWorkspacePath] = useState("");

  const manageable = canManageTeam(teams.selectedTeam?.role);
  const createState = teams.actionState("createProject");

  const create = async (): Promise<void> => {
    if (name.trim() === "") return;
    const succeeded = await teams.createProject({
      name: name.trim(),
      ...(workspacePath.trim() === "" ? {} : { workspacePath: workspacePath.trim() }),
    });
    if (succeeded) {
      setName("");
      setWorkspacePath("");
    }
  };

  return (
    <SettingsGroupCard>
      <SettingsRow
        label={
          <span className="inline-flex items-center gap-2">
            <FolderPlusIcon aria-hidden="true" className="size-4" />
            {intl.formatMessage({ id: "settings.teams.projects.title" })}
          </span>
        }
        description={intl.formatMessage({ id: "settings.teams.projects.description" })}
        control={
          <Button
            disabled={teams.projects.loading}
            onClick={() => void teams.projects.refresh()}
            size="sm"
            type="button"
            variant="ghost"
          >
            {intl.formatMessage({ id: "settings.teams.projects.refresh" })}
          </Button>
        }
      />

      {teams.projects.items.length === 0 ? (
        <p className="border-t border-border px-4 py-3 text-ui-base text-foreground-subtle">
          {intl.formatMessage({
            id: teams.projects.loading
              ? "settings.teams.projects.loading"
              : "settings.teams.projects.empty",
          })}
        </p>
      ) : (
        teams.projects.items.map((project) => (
          <div
            key={project.projectId}
            className="flex flex-col gap-1 border-t border-border px-4 py-3"
            data-team-project={project.projectId}
          >
            <span className="truncate text-ui-base font-medium text-foreground">
              {project.name}
            </span>
            <span className="truncate text-ui-xs text-foreground-subtle">
              {project.workspacePath ??
                intl.formatMessage({ id: "settings.teams.projects.noPath" })}
            </span>
          </div>
        ))
      )}

      <div className="border-t border-border px-4 py-3">
        <div className="text-ui-base font-medium text-foreground">
          {intl.formatMessage({ id: "settings.teams.projects.create" })}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Input
            aria-label={intl.formatMessage({ id: "settings.teams.projects.nameLabel" })}
            className="w-[200px]"
            data-team-project-name="true"
            disabled={!manageable || createState.pending}
            onChange={(event) => setName(event.target.value)}
            placeholder={intl.formatMessage({ id: "settings.teams.projects.namePlaceholder" })}
            value={name}
          />
          <Input
            aria-label={intl.formatMessage({ id: "settings.teams.projects.pathLabel" })}
            className="w-[260px]"
            disabled={!manageable || createState.pending}
            onChange={(event) => setWorkspacePath(event.target.value)}
            placeholder={intl.formatMessage({ id: "settings.teams.projects.pathPlaceholder" })}
            value={workspacePath}
          />
          <Button
            data-team-project-create="true"
            disabled={!manageable || createState.pending || name.trim() === ""}
            onClick={() => void create()}
            size="sm"
            type="button"
            variant="secondary"
          >
            {intl.formatMessage({ id: "settings.teams.projects.create" })}
          </Button>
        </div>
        {manageable ? null : (
          <p className="mt-2 text-ui-xs text-foreground-subtle">
            {intl.formatMessage({ id: "settings.teams.projects.readOnly" })}
          </p>
        )}
        {createState.error === null ? null : (
          <p className="mt-2 text-ui-xs text-destructive" data-team-projects-error="true">
            {createState.error}
          </p>
        )}
        {teams.projects.error === null ? null : (
          <p className="mt-2 text-ui-xs text-destructive">
            {intl.formatMessage(
              { id: "settings.teams.projects.error" },
              { reason: teams.projects.error },
            )}
          </p>
        )}
      </div>
    </SettingsGroupCard>
  );
}
