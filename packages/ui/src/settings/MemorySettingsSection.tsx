import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type IMemoryService, type ProjectMemoryWorkspaceSummary } from "@luan/services";
import { TID_SETTINGS_MEMORY_SWITCH } from "@luan/shared";
import { runUserAction, runUserActionAsync } from "@/lib/userActionTelemetry.js";
import { Input } from "@/components/ui/input.js";
import { Switch } from "@/components/ui/switch.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import { getPathLeaf } from "@/lib/path.js";
import {
  MemorySettingsViewer,
  type MemoryViewerLoadingState,
} from "@/settings/MemorySettingsViewer.js";
import { type MemoryEntryDetailService } from "@/settings/MemoryEntryDetail.js";
import { SettingsGroupCard, SettingsRow } from "@/settings/SettingsPageParts.js";
import {
  normalizeMemoryWorkspaceSlug,
  resolveMemoryWorkspaceIdForName,
} from "@/settings/memorySessionJump.js";
import { normalizeMemorySweepIntervalHoursInput } from "@/lib/memorySweepIntervalInput.js";
import { useLuanSessionStore } from "@/store/luanSessionStore.js";

type MemoryCatalogService = Pick<IMemoryService, "listProjectMemories"> & MemoryEntryDetailService;

/** 与记忆目录的项目名同一套折算规则（`memorySessionJump.ts` 里有完整理由）。 */
function normalizeWorkspaceDisplayName(value: string): string {
  return normalizeMemoryWorkspaceSlug(value) || "project";
}

function buildWorkspaceDisplayNameMap(names: readonly string[]): ReadonlyMap<string, string> {
  const matches = new Map<string, string>();
  const ambiguous = new Set<string>();
  for (const candidate of names) {
    const displayName = candidate.trim();
    const slug = normalizeWorkspaceDisplayName(displayName);
    if (!displayName || !slug || ambiguous.has(slug)) continue;
    const existing = matches.get(slug);
    if (existing && existing !== displayName) {
      matches.delete(slug);
      ambiguous.add(slug);
      continue;
    }
    matches.set(slug, displayName);
  }
  return matches;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function MemorySettingsSection({
  activeWorkspaceIdentity,
  activeWorkspacePath,
  memoryEnabled,
  memoryService,
  onCloseSettings,
  onMemoryEnabledChange,
  onSweepIntervalHoursChange,
  projectMemoryViewerAvailable,
  sweepIntervalHours,
  workspaceDisplayNames = [],
}: {
  /**
   * **当前打开的工作区**（不是用户在记忆面板里选的那个范围）。
   * 「跳回原会话」要它才能判断条目属不属于当前工作区、并给出正确的会话坐标（FR-18.M4）。
   */
  activeWorkspaceIdentity?: string;
  activeWorkspacePath?: string;
  memoryEnabled: boolean;
  memoryService: MemoryCatalogService;
  /** 关闭设置页（跳回会话前必须离开覆盖层）。由设置页注入，不在这里另造一套关闭机制。 */
  onCloseSettings?: () => void;
  onMemoryEnabledChange: (enabled: boolean) => Promise<void>;
  /** 记忆巡检间隔（小时）；0 = 关闭定时巡检（FR-18.M3）。 */
  onSweepIntervalHoursChange?: (hours: number) => Promise<void>;
  projectMemoryViewerAvailable: boolean;
  sweepIntervalHours?: number;
  workspaceDisplayNames?: readonly string[];
}) {
  const { intl } = useLuanIntl();
  const setActiveTaskId = useLuanSessionStore((state) => state.setActiveTaskId);
  const catalogRequestIdRef = useRef(0);
  const [catalogState, setCatalogState] = useState<MemoryViewerLoadingState>("idle");
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [workspaces, setWorkspaces] = useState<ProjectMemoryWorkspaceSummary[]>([]);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);

  const refreshCatalog = useCallback(async (): Promise<ProjectMemoryWorkspaceSummary[] | null> => {
    const requestId = catalogRequestIdRef.current + 1;
    catalogRequestIdRef.current = requestId;
    setCatalogState("loading");
    setCatalogError(null);
    try {
      const result = await memoryService.listProjectMemories();
      if (catalogRequestIdRef.current !== requestId) {
        return null;
      }
      setWorkspaces(result);
      setCatalogState("ready");
      return result;
    } catch (error) {
      if (catalogRequestIdRef.current !== requestId) {
        return null;
      }
      setWorkspaces([]);
      setSelectedWorkspaceId(null);
      setCatalogError(getErrorMessage(error));
      setCatalogState("error");
      return null;
    }
  }, [memoryService]);

  useEffect(() => {
    if (memoryEnabled && projectMemoryViewerAvailable) {
      void refreshCatalog();
      return;
    }

    catalogRequestIdRef.current += 1;
    setCatalogState("idle");
    setCatalogError(null);
    setWorkspaces([]);
    setSelectedWorkspaceId(null);
  }, [memoryEnabled, projectMemoryViewerAvailable, refreshCatalog]);

  const displayWorkspaces = useMemo(() => {
    const displayNameBySlug = buildWorkspaceDisplayNameMap(workspaceDisplayNames);
    const orderBySlug = new Map<string, number>();
    for (const [index, name] of workspaceDisplayNames.entries()) {
      const slug = normalizeWorkspaceDisplayName(name);
      if (!orderBySlug.has(slug)) orderBySlug.set(slug, index);
    }
    return workspaces
      .map((workspace, catalogIndex) => {
        const slug = normalizeWorkspaceDisplayName(workspace.label);
        return {
          catalogIndex,
          order: orderBySlug.get(slug) ?? Number.POSITIVE_INFINITY,
          workspace: {
            ...workspace,
            label: displayNameBySlug.get(slug) ?? workspace.label,
          },
        };
      })
      .sort((left, right) => left.order - right.order || left.catalogIndex - right.catalogIndex)
      .map(({ workspace }) => workspace);
  }, [workspaceDisplayNames, workspaces]);
  const selectedWorkspace = useMemo(
    () => displayWorkspaces.find((workspace) => workspace.id === selectedWorkspaceId),
    [displayWorkspaces, selectedWorkspaceId],
  );

  useEffect(() => {
    const firstWorkspace = displayWorkspaces[0];
    if (!firstWorkspace) {
      setSelectedWorkspaceId(null);
      return;
    }
    if (
      !selectedWorkspaceId ||
      !displayWorkspaces.some((workspace) => workspace.id === selectedWorkspaceId)
    ) {
      setSelectedWorkspaceId(firstWorkspace.id);
    }
  }, [displayWorkspaces, selectedWorkspaceId]);

  const handleRefresh = useCallback(async () => {
    await runUserActionAsync({
      input: { featureId: "settings.memory", action: "refresh_memory", trigger: "button" },
      operation: refreshCatalog,
      completed: { resultSource: "platform_result" },
      failureStage: "catalog_refresh",
    });
  }, [refreshCatalog]);

  // 当前工作区对应哪一个记忆工作区：只按可读前缀反查（拿不到哈希，见 memorySessionJump.ts）。
  // 反查不唯一/为空时给 null，跳转决策会落到"不可跳"，界面如实提示而不是硬跳。
  const activeMemoryWorkspaceId = useMemo(
    () =>
      resolveMemoryWorkspaceIdForName({
        workspaces: displayWorkspaces,
        workspaceName: getPathLeaf(activeWorkspacePath ?? ""),
      }),
    [activeWorkspacePath, displayWorkspaces],
  );

  /**
   * 跳回原会话（FR-18.M4）：**先选中会话，再关掉设置页**。
   *
   * 顺序不能反：设置层是覆盖层，先关会先回到工作区、按旧的 activeTaskId 渲染一次，
   * 再切会话——用户会看到一次没必要的闪烁。会话坐标用**当前工作区**的 path/identity，
   * 决策已经确认条目属于它（`resolveMemorySessionJump` 不给跨工作区的 jump）。
   */
  const handleJumpToOriginSession = useCallback(
    (taskId: string) => {
      if (!activeWorkspacePath) return;
      setActiveTaskId(activeWorkspacePath, taskId, activeWorkspaceIdentity);
      onCloseSettings?.();
    },
    [activeWorkspaceIdentity, activeWorkspacePath, onCloseSettings, setActiveTaskId],
  );

  return (
    <div className="space-y-6">
      <SettingsGroupCard>
        <SettingsRow
          label={intl.formatMessage({
            id: "settings.memory.workspaceMemory",
          })}
          description={intl.formatMessage({
            id: "settings.memoryDescription",
          })}
          control={
            <Switch
              aria-label={intl.formatMessage({
                id: "settings.memory.workspaceMemory",
              })}
              checked={memoryEnabled}
              data-testid={TID_SETTINGS_MEMORY_SWITCH}
              onCheckedChange={(checked) => {
                void onMemoryEnabledChange(checked);
              }}
            />
          }
        />
        {sweepIntervalHours === undefined || !onSweepIntervalHoursChange ? null : (
          <SettingsRow
            label={intl.formatMessage({ id: "settings.memory.sweepInterval" })}
            description={intl.formatMessage({ id: "settings.memory.sweepIntervalDescription" })}
            control={
              <Input
                type="number"
                min={0}
                max={720}
                className="w-24"
                aria-label={intl.formatMessage({ id: "settings.memory.sweepInterval" })}
                value={sweepIntervalHours}
                onChange={(event) => {
                  // 0 表示关闭；非数字/越界一律不动（让用户看到自己填的值被拒，
                  // 而不是悄悄夹成一个他没输入过的数）。
                  const next = normalizeMemorySweepIntervalHoursInput(event.target.value);
                  if (next === null) return;
                  void onSweepIntervalHoursChange(next);
                }}
              />
            }
          />
        )}
      </SettingsGroupCard>

      {!projectMemoryViewerAvailable ? (
        <div className="rounded-xl border border-dashed border-border bg-transparent px-4 py-8 text-center text-ui-base text-foreground-subtle">
          {intl.formatMessage({ id: "settings.memory.viewer.localOnly" })}
        </div>
      ) : !memoryEnabled ? null : (
        <MemorySettingsViewer
          catalogError={catalogError}
          catalogState={catalogState}
          selectedWorkspace={selectedWorkspace}
          service={memoryService}
          workspaces={displayWorkspaces}
          activeMemoryWorkspaceId={activeMemoryWorkspaceId}
          onJumpToOriginSession={handleJumpToOriginSession}
          onRefresh={handleRefresh}
          onScopeKeyChange={(workspaceId) =>
            runUserAction({
              input: {
                featureId: "settings.memory",
                action: "change_memory_scope",
                trigger: "select",
              },
              operation: () => setSelectedWorkspaceId(workspaceId),
              completed: { resultSource: "local_commit" },
              failureStage: "local_commit",
            })
          }
        />
      )}
    </div>
  );
}
