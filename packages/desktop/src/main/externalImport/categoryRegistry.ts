/**
 * 外部导入「多类目」provider 注册表。
 *
 * 约定：每个类目 provider 只做「读取 + 归一化」，不写任何业务库；
 * 台账过滤、是否受支持、IPC 胶水统一由 desktopExternalImport.ts 处理。
 */
import type {
  ExternalImportCategoryId,
  ExternalImportCategoryItem,
  ExternalImportSourceId,
} from "@quin/shared";
import { capabilityCategoryProviders } from "./capabilityCategory.js";
import { codexAutomationsProvider } from "./codexAutomationsProvider.js";
import { codexMemoryProvider } from "./codexMemoryProvider.js";
import { projectCategoryProviders } from "./projectCategory.js";
import { reasonixAutomationsProvider } from "./reasonixAutomationsProvider.js";
import { reasonixMemoryProvider } from "./reasonixMemoryProvider.js";
import { workbuddyAutomationsProvider } from "./workbuddyAutomationsProvider.js";
import { workbuddyMemoryProvider } from "./workbuddyMemoryProvider.js";

/** 可扫描类目（不含会话；会话走专属的 scanSessions/run 链路）。 */
export type ExternalImportLedgerCategory = Exclude<ExternalImportCategoryId, "sessions">;

export interface ExternalImportCategoryScanContext {
  nowMs: number;
  /** 当前 workspace（用于附带扫描工作区级能力/项目过滤）。 */
  workspacePath?: string;
}

export interface ExternalImportCategoryProvider {
  sourceId: ExternalImportSourceId;
  category: ExternalImportLedgerCategory;
  scan(context: ExternalImportCategoryScanContext): Promise<{
    items: ExternalImportCategoryItem[];
    skipped: number;
    breakdown?: Record<string, number>;
  }>;
}

/** 各任务向此数组注册 provider（顺序无关，按 sourceId+category 查找）。 */
export const EXTERNAL_IMPORT_CATEGORY_PROVIDERS: ExternalImportCategoryProvider[] = [];
EXTERNAL_IMPORT_CATEGORY_PROVIDERS.push(
  ...projectCategoryProviders,
  ...capabilityCategoryProviders,
  codexAutomationsProvider,
  codexMemoryProvider,
  reasonixAutomationsProvider,
  reasonixMemoryProvider,
  workbuddyAutomationsProvider,
  workbuddyMemoryProvider,
);

/** 明确不支持的原因；未列出的缺省为 notSupported。 */
export const EXTERNAL_IMPORT_CATEGORY_UNSUPPORTED_REASONS: Partial<
  Record<`${ExternalImportSourceId}:${ExternalImportLedgerCategory}`, string>
> = {
  "minimax-code:projects": "workspacePathUnavailable",
  "trae:projects": "workspacePathUnavailable",
};

export function resolveExternalImportCategoryProvider(
  sourceId: ExternalImportSourceId,
  category: ExternalImportLedgerCategory,
): ExternalImportCategoryProvider | null {
  return (
    EXTERNAL_IMPORT_CATEGORY_PROVIDERS.find(
      (provider) => provider.sourceId === sourceId && provider.category === category,
    ) ?? null
  );
}

/** 解析某来源+类目的不支持原因；默认 notSupported。 */
export function resolveUnsupportedCategoryReason(
  sourceId: ExternalImportSourceId,
  category: ExternalImportLedgerCategory,
): string {
  return EXTERNAL_IMPORT_CATEGORY_UNSUPPORTED_REASONS[`${sourceId}:${category}`] ?? "notSupported";
}
