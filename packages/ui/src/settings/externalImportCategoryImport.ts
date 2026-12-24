/**
 * 外部导入「非会话类目」的落库编排。
 *
 * 只在 renderer 运行：main 返回结构化条目，这里调用现有服务写入真实业务库，
 * 并把成功落库的条目键交回给调用方去提交导入台账。导入失败不吞错，按类目计数上报。
 */
import {
  isAutomationCreateLimitError,
  type ExternalImportAutomationItem,
  type ExternalImportAutomationTrigger,
  type ExternalImportCapabilityItem,
  type ExternalImportMemoryItem,
  type ExternalImportProjectItem,
  type QuinAutomationScheduleRule,
} from "@quin/shared";
import type { IServiceAccessor } from "@quin/services";
import { PROJECT_MEMORY_FILE_EXISTS_ERROR_CODE } from "@quin/services";
import type { AutomationProjectOption } from "@/hooks/useAutomationProjectOptions.js";

/**
 * 跨平台路径归一化键：统一分隔符、折叠重复斜杠、去掉 `.` 段与尾斜杠；
 * Windows 形态的路径（盘符或反斜杠）整体小写，保证大小写不敏感的比较一致。
 */
export function normalizeExternalImportPathKey(path: string): string {
  const windowsShape = /^[a-z]:/iu.test(path) || path.includes("\\");
  const collapsed = path
    .replace(/\\/gu, "/")
    .split("/")
    .filter((segment, index) => segment !== "" || index === 0)
    .filter((segment) => segment !== ".")
    .join("/")
    .replace(/\/+$/u, "");
  const normalized = collapsed === "" ? "/" : collapsed;
  return windowsShape || /^[a-z]:[\\/]/iu.test(path) ? normalized.toLowerCase() : normalized;
}

export interface CategoryImportOutcome {
  importedKeys: string[];
  imported: number;
  skipped: number;
  failed: number;
}

/** 项目服务最小结构接口：只声明本编排用到的读写入口，便于单测替身（UI 传入真实服务同样满足）。 */
export interface ExternalImportProjectService {
  readProjects(): Promise<Array<{ roots: Array<{ rootPath: string }> }>>;
  saveProject(input: { roots?: string[]; reuseExistingRoot?: boolean }): Promise<unknown>;
}

export interface ProjectImportOutcome {
  importedKeys: string[];
  /** 已落库（新建 + 复用）的项目数，与 Task 8 读取 `outcome.imported` 的契约一致。 */
  imported: number;
  created: number;
  reused: number;
  skipped: number;
  failed: number;
}

export async function importExternalProjects(params: {
  items: readonly ExternalImportProjectItem[];
  projectService: ExternalImportProjectService | null | undefined;
}): Promise<ProjectImportOutcome> {
  const importedKeys: string[] = [];
  let created = 0;
  let reused = 0;
  let skipped = 0;
  let failed = 0;
  const projectService = params.projectService;
  if (!projectService) {
    return { importedKeys, imported: 0, created, reused, skipped: 0, failed: params.items.length };
  }
  const existingRootKeys = new Set<string>();
  try {
    const projects = await projectService.readProjects();
    for (const project of projects) {
      for (const root of project.roots) {
        existingRootKeys.add(normalizeExternalImportPathKey(root.rootPath));
      }
    }
  } catch {
    // 读取失败时按空集合继续：saveProject 的 reuseExistingRoot 仍会在同事务里复用已存在 root。
  }
  for (const item of params.items) {
    if (!item.exists) {
      skipped += 1;
      continue;
    }
    const key = normalizeExternalImportPathKey(item.path);
    if (existingRootKeys.has(key)) {
      reused += 1;
      importedKeys.push(item.key);
      continue;
    }
    try {
      await projectService.saveProject({ roots: [item.path], reuseExistingRoot: true });
      existingRootKeys.add(key);
      created += 1;
      importedKeys.push(item.key);
    } catch {
      failed += 1;
    }
  }
  return { importedKeys, imported: importedKeys.length, created, reused, skipped, failed };
}

function buildTriggerCronAndRule(
  trigger: ExternalImportAutomationTrigger,
  nowMs: number,
): { cronExpr: string; recurring: boolean; maxRuns?: number; scheduleRule?: QuinAutomationScheduleRule } {
  switch (trigger.kind) {
    case "once": {
      const date = new Date(trigger.atMs);
      return {
        cronExpr: `${date.getMinutes()} ${date.getHours()} ${date.getDate()} ${date.getMonth() + 1} *`,
        recurring: false,
        maxRuns: 1,
      };
    }
    case "interval": {
      const minutes = Math.max(1, Math.floor(trigger.intervalMinutes));
      return {
        cronExpr: minutes <= 59 ? `*/${minutes} * * * *` : "0 0 1 1 *",
        recurring: true,
        scheduleRule: { unit: "minute", interval: minutes, hour: 0, minute: 0, anchorAt: nowMs },
      };
    }
    case "daily":
      return {
        cronExpr: `${trigger.minute} ${trigger.hour} * * *`,
        recurring: true,
        scheduleRule: { unit: "daily", interval: 1, hour: trigger.hour, minute: trigger.minute, anchorAt: nowMs },
      };
    case "weekly":
      return {
        cronExpr: `${trigger.minute} ${trigger.hour} * * ${trigger.weekdays.join(",")}`,
        recurring: true,
        scheduleRule: {
          unit: "weekly",
          interval: 1,
          hour: trigger.hour,
          minute: trigger.minute,
          anchorAt: nowMs,
          weekdays: [...trigger.weekdays],
        },
      };
  }
}

export interface AutomationCreatePayload {
  workspacePath: string;
  create: {
    title: string;
    prompt: string;
    cronExpr: string;
    recurring: boolean;
    maxRuns?: number;
    scheduleRule?: QuinAutomationScheduleRule;
  };
}

export function buildAutomationCreatePayload(
  item: ExternalImportAutomationItem,
  context: {
    nowMs: number;
    workspacePath: string | null;
    workspaceOptions: readonly AutomationProjectOption[];
    workspaceIdentity?: string;
  },
): AutomationCreatePayload | { skipReason: string } {
  if (item.trigger.kind === "once" && item.trigger.atMs <= context.nowMs) {
    return { skipReason: "expired" };
  }
  const matchedWorkspace = item.workspacePath
    ? context.workspaceOptions.find(
        (option) =>
          normalizeExternalImportPathKey(option.workspacePath) ===
          normalizeExternalImportPathKey(item.workspacePath ?? ""),
      )?.workspacePath
    : undefined;
  const targetWorkspacePath = matchedWorkspace ?? context.workspacePath ?? null;
  if (!targetWorkspacePath) {
    return { skipReason: "noWorkspace" };
  }
  const trigger = buildTriggerCronAndRule(item.trigger, context.nowMs);
  return {
    workspacePath: targetWorkspacePath,
    create: { title: item.title, prompt: item.prompt, ...trigger },
  };
}

export async function importExternalAutomations(params: {
  items: readonly ExternalImportAutomationItem[];
  agentService: IServiceAccessor["quinAgentService"] | null | undefined;
  currentWorkspacePath: string | null;
  currentWorkspaceIdentity?: string;
  workspaceOptions: readonly AutomationProjectOption[];
  nowMs?: number;
}): Promise<CategoryImportOutcome> {
  const importedKeys: string[] = [];
  let imported = 0;
  let skipped = 0;
  let failed = 0;
  const nowMs = params.nowMs ?? Date.now();
  if (!params.agentService) {
    return { importedKeys, imported, skipped: 0, failed: params.items.length };
  }
  for (let index = 0; index < params.items.length; index += 1) {
    const item = params.items[index]!;
    const payload = buildAutomationCreatePayload(item, {
      nowMs,
      workspacePath: params.currentWorkspacePath,
      workspaceOptions: params.workspaceOptions,
    });
    if ("skipReason" in payload) {
      skipped += 1;
      continue;
    }
    const sameAsCurrent =
      params.currentWorkspacePath !== null &&
      normalizeExternalImportPathKey(payload.workspacePath) ===
        normalizeExternalImportPathKey(params.currentWorkspacePath);
    const workspaceIdentity = sameAsCurrent ? params.currentWorkspaceIdentity : undefined;
    let createdAutomationId: string | null = null;
    try {
      const created = await params.agentService.createAutomation({
        ...payload.create,
        workspacePath: payload.workspacePath,
        ...(workspaceIdentity ? { workspaceIdentity } : {}),
      });
      createdAutomationId = created.automationId;
      await params.agentService.setAutomationEnabled({
        workspacePath: payload.workspacePath,
        ...(workspaceIdentity ? { workspaceIdentity } : {}),
        automationId: created.automationId,
        enabled: false,
      });
      imported += 1;
      importedKeys.push(item.key);
    } catch (error) {
      if (createdAutomationId !== null) {
        // 任务已创建但没能立刻暂停：尽力删除做补偿，避免留下处于启用态的任务。
        // 补偿本身失败也继续按本条目 failed 计，不让一条的清理问题拖垮整批导入。
        if (typeof params.agentService.deleteAutomation === "function") {
          try {
            await params.agentService.deleteAutomation({
              workspacePath: payload.workspacePath,
              ...(workspaceIdentity ? { workspaceIdentity } : {}),
              automationId: createdAutomationId,
            });
          } catch {
            // 补偿删除失败：保持 failed 计数，不吞掉本条失败事实。
          }
        }
      } else if (isAutomationCreateLimitError(error)) {
        skipped += params.items.length - index;
        break;
      }
      failed += 1;
    }
  }
  return { importedKeys, imported, skipped, failed };
}

function ensureProjectMemoryFileName(fileName: string): string {
  const cleaned = fileName.replace(/[\\/]+/gu, "_").trim();
  const withExt = cleaned.toLowerCase().endsWith(".md") ? cleaned : `${cleaned}.md`;
  return withExt.toLowerCase() === "memory.md" ? "imported-memory.md" : withExt;
}

export async function importExternalMemory(params: {
  items: readonly ExternalImportMemoryItem[];
  memoryService: IServiceAccessor["memoryService"] | null | undefined;
  currentWorkspacePath: string | null;
}): Promise<CategoryImportOutcome> {
  const importedKeys: string[] = [];
  if (!params.memoryService) {
    return { importedKeys, imported: 0, skipped: 0, failed: params.items.length };
  }
  let failed = 0;
  let skipped = 0;
  const globalItems = params.items.filter((item) => item.scope === "global");
  const projectItems = params.items.filter((item) => item.scope === "project");

  if (globalItems.length > 0) {
    try {
      const loadWorkspace = params.currentWorkspacePath ?? "";
      const loaded = await params.memoryService.loadMemory({ workspacePath: loadWorkspace, agentId: "claude" });
      const sections = globalItems.map((item) => `## ${item.title}\n\n${item.content.trim()}`);
      const previous = loaded.memory?.content?.trim() ?? "";
      const content = [previous, ...sections].filter(Boolean).join("\n\n");
      await params.memoryService.saveMemory({
        workspacePath: loadWorkspace,
        agentId: "claude",
        config: { content, enabled: true },
      });
      importedKeys.push(...globalItems.map((item) => item.key));
    } catch {
      failed += globalItems.length;
    }
  }

  for (const item of projectItems) {
    if (!item.workspaceId) {
      skipped += 1;
      continue;
    }
    const fileName = ensureProjectMemoryFileName(item.fileName);
    try {
      // 走「独占新建」服务入口：文件不存在时自动建目录并创建，同名已存在则拒绝（不覆盖）。
      await params.memoryService.importProjectMemoryFile({
        workspaceId: item.workspaceId,
        fileName,
        content: item.content,
      });
      importedKeys.push(item.key);
    } catch (error) {
      if (isProjectMemoryAlreadyExistsError(error)) {
        skipped += 1;
      } else {
        failed += 1;
      }
    }
  }

  return {
    importedKeys,
    imported: importedKeys.length,
    skipped,
    failed,
  };
}

/** 导入项目记忆时判定「同名文件已存在」：服务错误码、底层 EEXIST 或明确文案都算。 */
function isProjectMemoryAlreadyExistsError(error: unknown): boolean {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code?: unknown }).code;
    if (code === PROJECT_MEMORY_FILE_EXISTS_ERROR_CODE || code === "EEXIST") {
      return true;
    }
  }
  const message = error instanceof Error ? error.message : "";
  return /already exists/iu.test(message);
}

const CAPABILITY_CATEGORY: Record<
  ExternalImportCapabilityItem["capabilityKind"],
  "skills" | "commands" | "plugins" | "mcpServers"
> = {
  skill: "skills",
  command: "commands",
  plugin: "plugins",
  mcp: "mcpServers",
};

const CAPABILITY_PATH_FIELD: Record<
  ExternalImportCapabilityItem["capabilityKind"],
  "skillPaths" | "commandPaths" | "pluginPaths" | "mcpServerPaths"
> = {
  skill: "skillPaths",
  command: "commandPaths",
  plugin: "pluginPaths",
  mcp: "mcpServerPaths",
};

export async function importExternalCapabilities(params: {
  items: readonly ExternalImportCapabilityItem[];
  settingsSyncService: IServiceAccessor["settingsSyncService"] | null | undefined;
  workspacePath: string | null;
  /** 当前 workspace 的归属标识（存在时透传给 importSelected）。 */
  workspaceIdentity?: string;
}): Promise<CategoryImportOutcome> {
  const importedKeys: string[] = [];
  if (!params.settingsSyncService) {
    return { importedKeys, imported: 0, skipped: 0, failed: params.items.length };
  }
  const groups = new Map<
    string,
    { item: ExternalImportCapabilityItem; items: ExternalImportCapabilityItem[] }
  >();
  for (const item of params.items) {
    const groupKey = `${item.syncAgent}:${item.capabilityKind}:${item.sourceScope}:${item.targetScope}`;
    const existing = groups.get(groupKey);
    if (existing) existing.items.push(item);
    else groups.set(groupKey, { item, items: [item] });
  }
  let skipped = 0;
  let failed = 0;
  for (const group of groups.values()) {
    const head = group.item;
    const category = CAPABILITY_CATEGORY[head.capabilityKind];
    const pathField = CAPABILITY_PATH_FIELD[head.capabilityKind];
    try {
      const result = await params.settingsSyncService.importSelected({
        ...(params.workspacePath ? { workspacePath: params.workspacePath } : {}),
        ...(params.workspaceIdentity ? { workspaceIdentity: params.workspaceIdentity } : {}),
        selections: [
          {
            agent: head.syncAgent,
            category,
            sourceScope: head.sourceScope,
            targetScope: head.targetScope,
            importMode: "copy",
            [pathField]: group.items.map((item) => item.sourcePath),
          },
        ],
      });
      // 逐条按结果状态归类：imported 收 key，failed 计 failed，其余（skipped/未返回）计 skipped。
      const statusByPath = new Map<string, "imported" | "skipped" | "failed">();
      for (const taskResult of result.taskResults) {
        const results =
          taskResult.skillResults ??
          taskResult.commandResults ??
          taskResult.pluginResults ??
          taskResult.mcpServerResults ??
          [];
        for (const itemResult of results) {
          if ("status" in itemResult && "path" in itemResult) {
            statusByPath.set(itemResult.path, itemResult.status);
          }
        }
      }
      for (const item of group.items) {
        const status = statusByPath.get(item.sourcePath);
        if (status === "imported") {
          importedKeys.push(item.key);
        } else if (status === "failed") {
          failed += 1;
        } else {
          skipped += 1;
        }
      }
    } catch {
      failed += group.items.length;
    }
  }
  return { importedKeys, imported: importedKeys.length, skipped, failed };
}
