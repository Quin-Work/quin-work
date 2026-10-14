import { mkdir, readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import type { AppSettings } from "@quin/shared";
import { atomicWriteText } from "../fs/atomicFileUtils.js";

/**
 * 称呼与身份同步进 agent 配置（PRD-Quin-Work.md N7）。
 *
 * 为什么要"同步"而不是让 agent 直接读设置：设置（`AppSettings`）属于桌面/服务层，
 * 而 agent 读的是它自己的配置文件（`~/.quin/cli/config.json`）。两者是不同的文件、
 * 不同的进程，必须有一步显式搬运——MCP 服务器也走同一条路（`mcp-sync`）。
 *
 * 两条实现约定：
 * 1. **读改写**：先读回整份配置再改 `persona` 键，绝不整份覆盖——那个文件里还有用户的
 *    MCP 服务器、权限模式等别人的字段，写丢一个就是"我的 MCP 配置莫名消失"；
 * 2. **空即删除**：配置被清空时把 `persona` 键整个删掉，而不是留一个空对象
 *    （空对象在 schema 里合法但无意义，会让"没配"看起来像"配过"）。
 */

export function getUserCliConfigPath(homeDir: string = homedir()): string {
  return join(homeDir, ".quin", "cli", "config.json");
}

export interface PersonaSyncResult {
  /** 实际写入的 persona（空对象表示删除了该键）。 */
  persona: NonNullable<AppSettings["persona"]> | undefined;
  /** 实际写入的 outputStyleRef；`undefined` 表示这一项本次没被改动。 */
  outputStyleRef?: string;
  /** 实际写入的 usageBudget；`undefined` 表示这一项本次没被改动。 */
  usageBudget?: AppSettings["usageBudget"];
  /** 实际写入的 usageRouting；`undefined` 表示这一项本次没被改动。 */
  usageRouting?: AppSettings["usageRouting"];
  /** 实际写入的 imageSafety（FR-15.10）；`undefined` 表示这一项本次没被改动。 */
  imageSafety?: AppSettings["imageSafety"];
  path: string;
  written: boolean;
}

export async function syncPersonaToAgentConfig(
  persona: AppSettings["persona"],
  options: {
    homeDir?: string;
    /**
     * 选中的插件人设（FR-19.18）。
     *
     * 与 `persona` 共用同一次读改写：两个写者对同一份 `config.json` 做「读—改—写」会互相覆盖，
     * 所以这里一次写完两个键，而不是开第二个同步函数。
     *
     * - `undefined`：本次**不动**这一项（用户只改了 persona 时不能顺手把选择清掉）；
     * - `null` / 空串：删键（等于"跟随身份文件"）；
     * - 非空字符串：写入。
     */
    outputStyleRef?: string | null;
    /**
     * 用量预算与告警（FR-10.6），同样共用这一次读改写。
     *
     * - `undefined`：本次不动这一项；
     * - 空对象 / `undefined` 之外的空值：删键（等于"不设预算"）；
     * - 有内容：写入。
     */
    usageBudget?: AppSettings["usageBudget"];
    /** 路由策略（FR-10.7），同样共用这一次读改写；`undefined` = 本次不动这一项。 */
    usageRouting?: AppSettings["usageRouting"];
    /**
     * 本地生成内容过滤（FR-15.10）。`undefined` = 本次不动这一项；
     * 给值时**整段替换** `media.imageSafety`（三个字段是一组策略，半份配置比没配更难懂）。
     */
    imageSafety?: AppSettings["imageSafety"];
    /**
     * 沙箱档位（FR-6.5）。`undefined` = 本次不动；给值时按并集写入 CLI 配置
     * （CLI 侧 `resolveSandboxProfile` 逐轴取严，所以这里多写一个名字只会更严）。
     */
    sandboxPresets?: readonly string[] | undefined;
    /**
     * OS 级沙箱开关（FR-6.2）。`undefined` = 本次不动；`false` 会**写入显式的 false**
     * ——删键会让 CLI 回落到默认（关闭），与"用户刚关掉"结果一样，但不如写清楚可读。
     */
    sandboxOsEnabled?: boolean | undefined;
  } = {},
): Promise<PersonaSyncResult> {
  const path = getUserCliConfigPath(options.homeDir);
  const config = await readConfigObject(path);
  const normalized = normalizePersona(persona);
  const nextRef = normalizeOutputStyleRef(options.outputStyleRef);
  const nextBudget = normalizeUsageBudget(options.usageBudget);
  const nextRouting = normalizeUsageRouting(options.usageRouting);
  const nextImageSafety = normalizeImageSafety(options.imageSafety);

  const hadPersona = "persona" in config;
  const hadRef = "outputStyleRef" in config;
  const hadBudget = "usageBudget" in config;
  const hadRouting = "usageRouting" in config;
  const existingMedia = config["media"] as { imageSafety?: unknown } | undefined;
  const existingSandbox = config["sandbox"] as
    | { osEnabled?: boolean; presets?: readonly string[] }
    | undefined;
  const hadSandbox = JSON.stringify(existingSandbox?.presets ?? []);
  const hadSandboxOsEnabled = existingSandbox?.osEnabled;

  if (normalized === undefined) {
    delete config["persona"];
  } else {
    config["persona"] = normalized;
  }

  if (options.outputStyleRef !== undefined) {
    if (nextRef === undefined) {
      delete config["outputStyleRef"];
    } else {
      config["outputStyleRef"] = nextRef;
    }
  }

  if (options.usageBudget !== undefined) {
    if (nextBudget === undefined) {
      delete config["usageBudget"];
    } else {
      config["usageBudget"] = nextBudget;
    }
  }

  if (options.usageRouting !== undefined) {
    if (nextRouting === undefined) {
      delete config["usageRouting"];
    } else {
      config["usageRouting"] = nextRouting;
    }
  }

  if (options.sandboxPresets !== undefined || options.sandboxOsEnabled !== undefined) {
    // 空数组 = 用户显式选了"不设任何限制"= 删键？**不**：删键会让 CLI 回落到默认档
    // （workspace-write + network-deny），与用户刚选的"none"相反。所以这里写显式的
    // 一行 `presets: ["none"]`——"none" 在并集语义下不会抵消任何东西，但它让
    // "用户选了不限制"在配置里是一条可读的事实，而不是一片空白。
    //
    // 两个字段一起写：`sandbox` 是**整块替换**，只写一个会把另一个抹掉
    // （用户刚开的 OS 沙箱会在改档位时被清掉，反之亦然）。
    const presets =
      options.sandboxPresets === undefined
        ? [...(existingSandbox?.presets ?? [])]
        : [...options.sandboxPresets];
    const osEnabled =
      options.sandboxOsEnabled === undefined ? existingSandbox?.osEnabled : options.sandboxOsEnabled;
    config["sandbox"] = {
      ...(osEnabled === undefined ? {} : { osEnabled }),
      presets,
    };
  }

  const hadImageSafety = existingMedia?.imageSafety !== undefined;
  if (options.imageSafety !== undefined) {
    if (nextImageSafety === undefined) {
      // 显式清空（或全空对象）：删掉 imageSafety，而不是写一个空对象——
      // 空对象在 schema 里合法但无意义，会让"没配"看起来像"配过"。
      if (existingMedia && hadImageSafety) {
        const { imageSafety: _removed, ...restMedia } = existingMedia;
        void _removed;
        if (Object.keys(restMedia).length === 0) delete config["media"];
        else config["media"] = restMedia;
      }
    } else {
      config["media"] = { ...existingMedia, imageSafety: nextImageSafety };
    }
  }

  const changed =
    (normalized === undefined ? hadPersona : true) ||
    (options.outputStyleRef !== undefined && (nextRef === undefined ? hadRef : true)) ||
    (options.usageBudget !== undefined && (nextBudget === undefined ? hadBudget : true)) ||
    (options.usageRouting !== undefined && (nextRouting === undefined ? hadRouting : true)) ||
    (options.imageSafety !== undefined && (nextImageSafety === undefined ? hadImageSafety : true)) ||
    (options.sandboxPresets !== undefined && hadSandbox !== JSON.stringify([...options.sandboxPresets])) ||
    // 只改开关（不动档位）也是一次真实变更：漏了这一项会被判成"无变化"直接早退，
    // 表现是"设置页勾了、配置文件里没变"（本机就是这条用例抓到的）。
    (options.sandboxOsEnabled !== undefined && hadSandboxOsEnabled !== options.sandboxOsEnabled);
  if (!changed) {
    return { path, persona: normalized, written: false };
  }

  await mkdir(dirname(path), { recursive: true });
  await atomicWriteText(path, `${JSON.stringify(config, null, 2)}\n`);
  return {
    path,
    persona: normalized,
    ...(nextRef === undefined ? {} : { outputStyleRef: nextRef }),
    ...(options.usageBudget === undefined ? {} : { usageBudget: nextBudget }),
    ...(options.usageRouting === undefined ? {} : { usageRouting: nextRouting }),
    ...(options.imageSafety === undefined ? {} : { imageSafety: nextImageSafety }),
    ...(options.sandboxPresets === undefined ? {} : { sandboxPresets: [...options.sandboxPresets] }),
    written: true,
  };
}

/**
 * 空对象 = "用户清空了预算" = 删键（不是写一个空对象进去）：
 * 空对象在 schema 里合法但无意义，会让"没配"看起来像"配过"。
 */
function normalizeUsageBudget(
  value: AppSettings["usageBudget"],
): AppSettings["usageBudget"] | undefined {
  if (!value) return undefined;
  return Object.keys(value).length === 0 ? undefined : value;
}

/** 空串/null 都表示"没选"；`undefined` 只用于"本次不动这一项"（在调用处区分）。 */
function normalizeOutputStyleRef(value: string | null | undefined): string | undefined {
  if (value === null || value === undefined) return undefined;
  const trimmed = value.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

/** 空串表示"没配"；只有真有值的字段才写进去（逐字段显式列出，不靠索引签名）。 */
function normalizePersona(persona: AppSettings["persona"]): Record<string, string> | undefined {
  if (!persona) return undefined;
  const result: Record<string, string> = {};
  for (const key of ["assistantName", "userName", "tone", "autonomy"] as const) {
    const value = persona[key]?.trim();
    if (value) result[key] = value;
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

async function readConfigObject(path: string): Promise<Record<string, unknown>> {
  try {
    const parsed = JSON.parse(await readFile(path, "utf8")) as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? { ...(parsed as Record<string, unknown>) }
      : {};
  } catch {
    // 文件不存在或内容坏掉：从空配置开始（agent 侧也会按默认值处理缺失字段）。
    return {};
  }
}

/**
 * 路由策略（FR-10.7）：空对象或没有 strategy 都等于"没配" → 删键。
 * 删键而不是写默认值进去：agent 侧对缺省的解读就是默认策略，
 * 写死一份默认会让"我什么都没改"变成"我显式设过 local-first"。
 */
function normalizeUsageRouting(
  value: AppSettings["usageRouting"],
): AppSettings["usageRouting"] | undefined {
  if (!value || value.strategy === undefined) return undefined;
  return value;
}

/**
 * 过滤设置（FR-15.10）：三个字段是一组策略，**整段替换**而不是逐字段合并。
 *
 * 逐字段合并会让"用户在设置页清空地址"变成"地址还留着"——那是最难查的一种不一致：
 * 界面显示空了、agent 还在往旧地址发图。
 * `enabled` 缺省补 false（结构体在但没写开关 = 关闭，与 config 侧的默认一致）。
 */
function normalizeImageSafety(
  value: AppSettings["imageSafety"],
): AppSettings["imageSafety"] | undefined {
  if (!value) return undefined;
  const url = value.classifierUrl?.trim();
  return {
    enabled: value.enabled === true,
    ...(url ? { classifierUrl: url } : {}),
    ...(value.threshold === undefined ? {} : { threshold: value.threshold }),
  };
}
