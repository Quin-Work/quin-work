import { useCallback, useEffect, useMemo, useState } from "react";
import type { EvolutionWorkspaceState, IEvolutionService } from "@luan/services";
import {
  TID_SETTINGS_EVOLUTION_APPLY,
  TID_SETTINGS_EVOLUTION_FORCE_APPLY,
  TID_SETTINGS_EVOLUTION_PATH_INPUT,
  TID_SETTINGS_EVOLUTION_PROJECTION,
  TID_SETTINGS_EVOLUTION_PROPOSAL,
  TID_SETTINGS_EVOLUTION_REFRESH,
  TID_SETTINGS_EVOLUTION_REVERT,
  TID_SETTINGS_EVOLUTION_RUNS,
  testId,
} from "@luan/shared";
import { Alert, AlertDescription } from "@/components/ui/alert.js";
import { Badge } from "@/components/ui/badge.js";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import { Spinner } from "@/components/ui/spinner.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import { SettingsGroupCard, SettingsRow } from "@/settings/SettingsPageParts.js";
import { normalizeEvolutionAutoCycleIntervalHoursInput } from "@/lib/evolutionAutoCycleIntervalInput.js";

/**
 * 进化面板（PRD-Luan-Work.md FR-18.E4 的审批界面 / FR-18.E11 的可见性）。
 *
 * 三件事按重要性排序：
 *
 * 1. **先看清楚再点**：每条提案展示"现在是什么样 / 会变成什么样"、依据（rationale + 样本）
 *    与回放判定。没有这些，审批就是盲批——而这是会改工作区文件的操作。
 * 2. **门槛不是装饰**：回放判 `degraded` / 不确定 / 还没验证时，主按钮是**应用**（会先补验证），
 *    被拒绝后显示原因并给一个明确的「仍然应用（留痕）」——强制是一种选择，不是默认。
 * 3. **每一步都可撤**：已应用的记录列在下面，带回滚按钮；回滚在文件被手改过时会拒绝
 *    （拒绝原因原样展示，用户才知道为什么）。
 */

export type EvolutionPanelService = Pick<
  IEvolutionService,
  "readWorkspaceState" | "applyProposal" | "revertApplication"
>;

type LoadState = "idle" | "loading" | "ready" | "error";

export function EvolutionSettingsSection({
  initialWorkspacePath,
  service,
  autoCycleIntervalHours,
  onAutoCycleIntervalHoursChange,
}: {
  initialWorkspacePath: string;
  service: EvolutionPanelService;
  /** 自动进化周期（小时）；0 = 关闭。缺省时不显示这一行（旧宿主/未装配设置时）。 */
  autoCycleIntervalHours?: number | undefined;
  onAutoCycleIntervalHoursChange?: ((hours: number) => void) | undefined;
}) {
  const { intl } = useLuanIntl();
  const [workspacePath, setWorkspacePath] = useState(initialWorkspacePath);
  const [loadState, setLoadState] = useState<LoadState>("idle");
  const [state, setState] = useState<EvolutionWorkspaceState | undefined>(undefined);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [refusal, setRefusal] = useState<{ proposalId: string; reason: string } | null>(null);

  const load = useCallback(async (): Promise<void> => {
    const target = workspacePath.trim();
    if (!target) {
      setLoadState("idle");
      setState(undefined);
      return;
    }
    setLoadState("loading");
    setErrorMessage(null);
    try {
      const next = await service.readWorkspaceState({ workspacePath: target });
      setState(next);
      setLoadState("ready");
    } catch (error) {
      setState(undefined);
      setLoadState("error");
      setErrorMessage(error instanceof Error ? error.message : String(error));
    }
  }, [service, workspacePath]);

  useEffect(() => {
    if (initialWorkspacePath) void load();
    // 只在首次拿到工作区路径时自动加载一次；之后由用户点刷新。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialWorkspacePath]);

  const replayByProposalId = useMemo(() => {
    const index = new Map<string, EvolutionWorkspaceState["replays"][number]>();
    for (const replay of state?.replays ?? []) index.set(replay.proposalId, replay);
    return index;
  }, [state]);

  const apply = useCallback(
    async (proposalId: string, force: boolean): Promise<void> => {
      setBusyKey(`apply:${proposalId}`);
      setErrorMessage(null);
      setNotice(null);
      setRefusal(null);
      try {
        const result = await service.applyProposal({
          ...(force ? { force: true } : {}),
          proposalId,
          workspacePath: workspacePath.trim(),
        });
        setNotice(
          intl.formatMessage(
            { id: "settings.evolution.applied" },
            { path: result.application.targetPath, verdict: result.replay.verdict },
          ),
        );
        await load();
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        setRefusal({ proposalId, reason: message });
      } finally {
        setBusyKey(null);
      }
    },
    [intl, load, service, workspacePath],
  );

  const revert = useCallback(
    async (applicationId: string): Promise<void> => {
      setBusyKey(`revert:${applicationId}`);
      setErrorMessage(null);
      setNotice(null);
      try {
        const reverted = await service.revertApplication({
          applicationId,
          workspacePath: workspacePath.trim(),
        });
        setNotice(
          intl.formatMessage({ id: "settings.evolution.reverted" }, { path: reverted.targetPath }),
        );
        await load();
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : String(error));
      } finally {
        setBusyKey(null);
      }
    },
    [intl, load, service, workspacePath],
  );

  const proposals = state?.proposals ?? [];
  const applications = state?.applications ?? [];

  return (
    <div className="space-y-6">
      {autoCycleIntervalHours === undefined ||
      onAutoCycleIntervalHoursChange === undefined ? null : (
        <SettingsGroupCard>
          <SettingsRow
            label={intl.formatMessage({ id: "settings.evolution.autoCycleInterval" })}
            description={intl.formatMessage({
              id: "settings.evolution.autoCycleIntervalDescription",
            })}
            control={
              <Input
                aria-label={intl.formatMessage({ id: "settings.evolution.autoCycleInterval" })}
                className="w-24"
                data-evolution-auto-cycle-interval="true"
                max={720}
                min={0}
                onChange={(event) => {
                  // 0 表示关闭；非法输入一律不动（让用户看到自己填的值被拒，而不是被悄悄夹成别的数）。
                  const next = normalizeEvolutionAutoCycleIntervalHoursInput(event.target.value);
                  if (next === null) return;
                  onAutoCycleIntervalHoursChange(next);
                }}
                type="number"
                value={autoCycleIntervalHours}
              />
            }
          />
        </SettingsGroupCard>
      )}
      <SettingsGroupCard>
        <div className="space-y-3 px-4 py-3">
          <label
            className="block text-ui-base font-medium text-foreground"
            htmlFor="evolution-workspace"
          >
            {intl.formatMessage({ id: "settings.evolution.workspaceLabel" })}
          </label>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Input
              className="min-w-0 flex-1"
              data-testid={TID_SETTINGS_EVOLUTION_PATH_INPUT}
              id="evolution-workspace"
              placeholder={intl.formatMessage({ id: "settings.evolution.workspacePlaceholder" })}
              value={workspacePath}
              onChange={(event) => setWorkspacePath(event.target.value)}
            />
            <Button
              data-testid={TID_SETTINGS_EVOLUTION_REFRESH}
              disabled={loadState === "loading"}
              size="sm"
              type="button"
              variant="outline"
              onClick={() => void load()}
            >
              {loadState === "loading"
                ? intl.formatMessage({ id: "settings.evolution.loading" })
                : intl.formatMessage({ id: "settings.evolution.refresh" })}
            </Button>
          </div>
          <p className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "settings.evolution.description" })}
          </p>
        </div>
      </SettingsGroupCard>

      {errorMessage ? (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}
      {notice ? (
        <Alert>
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      ) : null}
      {refusal ? (
        <Alert>
          <AlertDescription className="flex flex-wrap items-center gap-2">
            <span>
              {intl.formatMessage({ id: "settings.evolution.refused" }, { reason: refusal.reason })}
            </span>
            <Button
              data-testid={TID_SETTINGS_EVOLUTION_FORCE_APPLY}
              disabled={busyKey !== null}
              size="sm"
              type="button"
              variant="outline"
              onClick={() => void apply(refusal.proposalId, true)}
            >
              {intl.formatMessage({ id: "settings.evolution.forceApply" })}
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      {loadState === "loading" && !state ? (
        <div className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
          <Spinner />
          {intl.formatMessage({ id: "settings.evolution.loading" })}
        </div>
      ) : null}

      {state ? (
        <section className="space-y-3">
          <h3 className="text-ui-base font-medium text-foreground">
            {intl.formatMessage({ id: "settings.evolution.proposalsTitle" })}
          </h3>
          {proposals.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-ui-sm text-foreground-subtle">
              {intl.formatMessage({ id: "settings.evolution.empty" })}
            </div>
          ) : (
            proposals.map((proposal) => {
              const replay = replayByProposalId.get(proposal.id);
              const current = state.currentContents[proposal.targetPath] ?? null;
              return (
                <div
                  key={proposal.id}
                  className="space-y-3 rounded-xl bg-surface px-4 py-3"
                  data-testid={testId(TID_SETTINGS_EVOLUTION_PROPOSAL, proposal.id)}
                >
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <Badge variant="secondary">{proposal.kind}</Badge>
                    <Badge variant={proposal.risk === "high" ? "destructive" : "outline"}>
                      {proposal.risk}
                    </Badge>
                    <Badge variant={replay?.verdict === "degraded" ? "destructive" : "outline"}>
                      {replay
                        ? intl.formatMessage(
                            { id: "settings.evolution.replayVerdict" },
                            { verdict: replay.verdict },
                          )
                        : intl.formatMessage({ id: "settings.evolution.replayMissing" })}
                    </Badge>
                    <span className="min-w-0 flex-1 truncate text-ui-base font-medium text-foreground">
                      {proposal.summary}
                    </span>
                  </div>
                  <p className="text-ui-sm text-foreground-subtle">
                    {proposal.targetPath} · {proposal.rationale}
                  </p>
                  {proposal.evidence.length > 0 ? (
                    <p className="truncate text-ui-sm text-foreground-subtle">
                      {intl.formatMessage({ id: "settings.evolution.evidence" })}:{" "}
                      {proposal.evidence.join("; ")}
                    </p>
                  ) : null}
                  <div className="grid gap-2 md:grid-cols-2">
                    <div className="min-w-0">
                      <div className="mb-1 text-ui-sm text-foreground-subtle">
                        {intl.formatMessage({ id: "settings.evolution.before" })}
                      </div>
                      <pre
                        className="max-h-56 overflow-auto rounded-lg bg-background px-3 py-2 text-ui-sm whitespace-pre-wrap"
                        data-testid={testId(
                          TID_SETTINGS_EVOLUTION_PROJECTION,
                          `${proposal.id}:before`,
                        )}
                      >
                        {current ?? intl.formatMessage({ id: "settings.evolution.beforeMissing" })}
                      </pre>
                    </div>
                    <div className="min-w-0">
                      <div className="mb-1 text-ui-sm text-foreground-subtle">
                        {intl.formatMessage({ id: "settings.evolution.after" })}
                      </div>
                      <pre
                        className="max-h-56 overflow-auto rounded-lg bg-background px-3 py-2 text-ui-sm whitespace-pre-wrap"
                        data-testid={testId(
                          TID_SETTINGS_EVOLUTION_PROJECTION,
                          `${proposal.id}:after`,
                        )}
                      >
                        {proposal.after}
                      </pre>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <Button
                      data-testid={testId(TID_SETTINGS_EVOLUTION_APPLY, proposal.id)}
                      disabled={busyKey !== null}
                      size="sm"
                      type="button"
                      onClick={() => void apply(proposal.id, false)}
                    >
                      {intl.formatMessage({ id: "settings.evolution.apply" })}
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </section>
      ) : null}

      {state && applications.length > 0 ? (
        <section className="space-y-3">
          <h3 className="text-ui-base font-medium text-foreground">
            {intl.formatMessage({ id: "settings.evolution.applicationsTitle" })}
          </h3>
          <div className="space-y-2">
            {applications.map((application) => (
              <div
                key={application.applicationId}
                className="flex min-w-0 flex-wrap items-center gap-2 rounded-xl bg-surface px-4 py-2"
              >
                <Badge variant={application.status === "applied" ? "secondary" : "outline"}>
                  {application.status}
                </Badge>
                <span className="min-w-0 flex-1 truncate text-ui-sm text-foreground">
                  {application.targetPath} · {application.rationale}
                </span>
                {application.status === "applied" ? (
                  <Button
                    data-testid={testId(TID_SETTINGS_EVOLUTION_REVERT, application.applicationId)}
                    disabled={busyKey !== null}
                    size="sm"
                    type="button"
                    variant="outline"
                    onClick={() => void revert(application.applicationId)}
                  >
                    {intl.formatMessage({ id: "settings.evolution.revert" })}
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {state && state.runs.length > 0 ? (
        <section className="space-y-2" data-testid={TID_SETTINGS_EVOLUTION_RUNS}>
          <h3 className="text-ui-base font-medium text-foreground">
            {intl.formatMessage({ id: "settings.evolution.runsTitle" })}
          </h3>
          {state.runs
            .slice(-3)
            .reverse()
            .map((run) => (
              <div key={run.runId} className="rounded-xl bg-surface px-4 py-2 text-ui-sm">
                <div className="truncate text-foreground">
                  {run.runId} · {run.window.days}d
                </div>
                <div className="mt-1 flex flex-wrap gap-2">
                  {run.steps.map((step) => (
                    <span key={step.step} className="text-foreground-subtle">
                      {step.step}:{step.status}
                    </span>
                  ))}
                </div>
              </div>
            ))}
        </section>
      ) : null}
    </div>
  );
}
