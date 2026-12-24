import { describe, expect, it } from "vitest";
import type { ExternalImportSourceStatus } from "@quin/shared";
import {
  canImportCategory,
  countSelectedItems,
  defaultSelectedCategories,
  EXTERNAL_IMPORT_CATEGORY_ORDER,
  EXTERNAL_IMPORT_VISIBLE_CATEGORY_ORDER,
  formatCategoryCount,
  formatCategoryStatusMessage,
} from "@/settings/externalImportPresentation.js";

/** 构造一个五个类目都受支持且都有新增的默认来源。 */
function source(overrides: Partial<ExternalImportSourceStatus> = {}): ExternalImportSourceStatus {
  return {
    id: "reasonix",
    detected: true,
    sourceDir: "/home/.reasonix",
    sessions: { supported: true, found: true, count: 2 },
    categories: {
      sessions: { supported: true, total: 2 },
      projects: { supported: true, total: 3 },
      automations: { supported: true, total: 1, breakdown: { runs: 5 } },
      memory: { supported: true, total: 4 },
      capabilities: {
        supported: true,
        total: 6,
        breakdown: { skills: 2, mcp: 1, plugins: 1, commands: 2 },
      },
    },
    ...overrides,
  };
}

describe("数据导入页展示逻辑", () => {
  it("类目顺序固定为项目、会话、定时任务、记忆、能力，但界面不再展示项目", () => {
    expect(EXTERNAL_IMPORT_CATEGORY_ORDER).toEqual([
      "projects",
      "sessions",
      "automations",
      "memory",
      "capabilities",
    ]);
    expect(EXTERNAL_IMPORT_VISIBLE_CATEGORY_ORDER).toEqual([
      "sessions",
      "automations",
      "memory",
      "capabilities",
    ]);
  });

  it("默认勾选有新增且受支持的类目，未知原因不勾；隐藏的项目类目永不勾选", () => {
    const s = source();
    s.categories.memory = { supported: false, reason: "notSupported", total: 0 };
    expect(defaultSelectedCategories(s)).toEqual({
      sessions: true,
      projects: false,
      automations: true,
      memory: false,
      capabilities: true,
    });
    expect(countSelectedItems(s, defaultSelectedCategories(s))).toBe(2 + 1 + 6);
  });

  it("没有新增的类目默认不勾，已勾但不受支持的类目不计入已选择总数", () => {
    const s = source();
    s.categories.projects = { supported: true, total: 0 };
    const selected = defaultSelectedCategories(s);
    expect(selected.projects).toBe(false);
    expect(countSelectedItems(s, { ...selected, projects: true })).toBe(2 + 1 + 4 + 6);
    expect(
      countSelectedItems(s, { ...selected, memory: true }),
    ).toBe(2 + 1 + 4 + 6);
    expect(canImportCategory(s, "projects", selected)).toBe(false);
    expect(canImportCategory(s, "sessions", selected)).toBe(true);
    expect(canImportCategory(s, "memory", selected)).toBe(true);
    expect(canImportCategory(s, "memory", { ...selected, memory: false })).toBe(false);
  });

  it("各类目描述带齐全部占位符参数（缺省补 0）", () => {
    const s = source();
    s.categories.capabilities = { supported: true, total: 2, breakdown: { skills: 2 } };
    expect(formatCategoryCount(s.categories.automations, "automations")).toEqual({
      id: "externalImport.category.automationsFound",
      values: { count: 1, runs: 5 },
    });
    expect(formatCategoryCount(s.categories.capabilities, "capabilities")).toEqual({
      id: "externalImport.category.capabilitiesFound",
      values: { skills: 2, mcp: 0, plugins: 0, commands: 0 },
    });
    expect(formatCategoryCount(s.categories.sessions, "sessions")).toEqual({
      id: "externalImport.category.found",
      values: { count: 2 },
    });
    expect(formatCategoryCount(s.categories.projects, "projects")).toEqual({
      id: "externalImport.category.projectsFound",
      values: { count: 3 },
    });
    expect(formatCategoryCount(s.categories.memory, "memory")).toEqual({
      id: "externalImport.category.memoryFound",
      values: { count: 4 },
    });
  });

  it("状态优先级：完成 > 扫描中 > 失败 > 不支持 > 新增/无新增", () => {
    const s = source();
    expect(
      formatCategoryStatusMessage({ source: s, category: "projects", selected: true, completedCount: 3 }),
    ).toEqual({ id: "externalImport.category.done", values: { count: 3 } });
    expect(
      formatCategoryStatusMessage({ source: s, category: "projects", selected: true, scan: { status: "loading" } }),
    ).toEqual({ id: "externalImport.category.scanning" });
    expect(
      formatCategoryStatusMessage({ source: s, category: "projects", selected: true, scan: { status: "error" } }),
    ).toEqual({ id: "externalImport.category.scanFailed" });
    const unsupported = source();
    unsupported.categories.projects = { supported: false, reason: "workspacePathUnavailable", total: 0 };
    expect(
      formatCategoryStatusMessage({ source: unsupported, category: "projects", selected: false }),
    ).toEqual({ id: "externalImport.category.unsupported" });
    // 不支持优先于 total=0 的「无新增」：用户需要知道是能力问题，不是没数据。
    expect(
      formatCategoryStatusMessage({ source: unsupported, category: "projects", selected: true }),
    ).toEqual({ id: "externalImport.category.unsupported" });
  });

  it("无新增与仍显示数量的分支", () => {
    const s = source();
    s.categories.memory = { supported: true, total: 0 };
    expect(
      formatCategoryStatusMessage({ source: s, category: "memory", selected: false }),
    ).toEqual({ id: "externalImport.category.noNew" });
    // 未勾选但有新增时仍显示数量，让用户知道勾上会导入多少。
    expect(
      formatCategoryStatusMessage({ source: s, category: "projects", selected: false }),
    ).toEqual({ id: "externalImport.category.projectsFound", values: { count: 3 } });
    // 已完成计数为 0 不视为完成，继续走后续分支（这里是不支持）。
    const unsupported = source();
    unsupported.categories.projects = { supported: false, reason: "notSupported", total: 0 };
    expect(
      formatCategoryStatusMessage({
        source: unsupported,
        category: "projects",
        selected: false,
        completedCount: 0,
      }),
    ).toEqual({ id: "externalImport.category.unsupported" });
  });

  it("检测阶段 provider 抛错（reason=scanFailed）显示检测失败而不是无新增", () => {
    const s = source();
    s.categories.memory = { supported: true, total: 0, reason: "scanFailed" };
    expect(
      formatCategoryStatusMessage({ source: s, category: "memory", selected: false }),
    ).toEqual({ id: "externalImport.category.scanFailed" });
    // 已完成优先于检测失败：重扫失败不抹掉已成功落库的完成态。
    expect(
      formatCategoryStatusMessage({
        source: s,
        category: "memory",
        selected: false,
        completedCount: 2,
      }),
    ).toEqual({ id: "externalImport.category.done", values: { count: 2 } });
  });
});
