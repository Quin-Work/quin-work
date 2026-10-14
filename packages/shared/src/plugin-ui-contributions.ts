/**
 * 插件的**声明式 UI 贡献**（PRD-Luan-Work.md FR-11：插件此前没有 UI 扩展点）。
 *
 * 设计只有一条硬约束：**插件不能往界面里塞代码**。
 * 因此这里定义的是一份**纯数据**契约——标题、说明、若干"标签 / 值"条目——
 * 由宿主渲染成既有组件，插件无法注入 HTML、脚本、样式或事件处理器。
 *
 * 这也是与仓库既有安全姿态一致的唯一选择：UI 层只接受经过校验的字符串，
 * 既不新增 HTML 注入面（`sinks:check` 守的就是这个），也不给插件任何执行能力。
 *
 * 校验刻意收紧（都进 `problems` 而不是静默丢弃）：
 * - 必填 `id` / `title`；`id` 在同一插件内唯一且只用 `[a-z0-9._-]`；
 * - 数量与长度有上限（分区 ≤ 8、条目 ≤ 20、单条标签 ≤ 120、单条值 ≤ 500）；
 * - 拒绝控制字符与换行（它们是"看起来像多行渲染"的常见来源，而宿主只渲染单行）。
 */

export const PLUGIN_UI_MAX_SECTIONS = 8;
export const PLUGIN_UI_MAX_ITEMS_PER_SECTION = 20;
export const PLUGIN_UI_MAX_LABEL_CHARS = 120;
export const PLUGIN_UI_MAX_VALUE_CHARS = 500;
export const PLUGIN_UI_MAX_TITLE_CHARS = 120;
export const PLUGIN_UI_MAX_DESCRIPTION_CHARS = 500;

const PLUGIN_UI_ID_PATTERN = /^[a-z0-9._-]+$/u;

/**
 * 用 codePointAt 判定而不是正则字符类：`no-control-regex` 规则会拒绝在字符类里写控制字符
 * （它防的是"肉眼看不见的模式"），而这些字符恰恰是我们要**拒绝**的输入，所以这里换个写法。
 */
function hasControlCharacters(value: string): boolean {
  for (const char of value) {
    const codePoint = char.codePointAt(0) ?? 0;
    if (codePoint <= 0x1f || codePoint === 0x7f) return true;
  }
  return false;
}

export interface PluginUiItem {
  label: string;
  value: string;
}

export interface PluginUiSection {
  id: string;
  title: string;
  description?: string;
  items: PluginUiItem[];
}

export interface PluginUiContributions {
  settingsSections: PluginUiSection[];
}

export interface ParsedPluginUiContributions {
  contributions: PluginUiContributions;
  /** 逐条问题说明；界面与日志都用它解释"为什么某个分区没出现"。 */
  problems: string[];
}

export function parsePluginUiContributions(manifest: unknown): ParsedPluginUiContributions {
  const problems: string[] = [];
  const empty: ParsedPluginUiContributions = { contributions: { settingsSections: [] }, problems };
  if (typeof manifest !== "object" || manifest === null || Array.isArray(manifest)) {
    return empty;
  }
  const ui = (manifest as Record<string, unknown>).ui;
  if (ui === undefined) return empty;
  if (typeof ui !== "object" || ui === null || Array.isArray(ui)) {
    problems.push("ui 必须是对象");
    return empty;
  }

  const rawSections = (ui as Record<string, unknown>).settingsSections;
  if (rawSections === undefined) return empty;
  if (!Array.isArray(rawSections)) {
    problems.push("ui.settingsSections 必须是数组");
    return empty;
  }
  if (rawSections.length > PLUGIN_UI_MAX_SECTIONS) {
    problems.push(
      `ui.settingsSections 最多 ${PLUGIN_UI_MAX_SECTIONS} 个（收到 ${rawSections.length}）`,
    );
    return empty;
  }

  const sections: PluginUiSection[] = [];
  const seenIds = new Set<string>();
  for (const [index, raw] of rawSections.entries()) {
    const section = parseSection(raw, index, problems);
    if (!section) continue;
    if (seenIds.has(section.id)) {
      problems.push(`分区 id 重复：${section.id}`);
      continue;
    }
    seenIds.add(section.id);
    sections.push(section);
  }

  return { contributions: { settingsSections: sections }, problems };
}

function parseSection(
  raw: unknown,
  index: number,
  problems: string[],
): PluginUiSection | undefined {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    problems.push(`分区 #${index} 必须是对象`);
    return undefined;
  }
  const record = raw as Record<string, unknown>;
  const id = readText(record.id, `分区 #${index} 的 id`);
  if (!id || !PLUGIN_UI_ID_PATTERN.test(id)) {
    problems.push(`分区 #${index} 的 id 必须是 [a-z0-9._-]`);
    return undefined;
  }
  const title = readText(record.title, `分区 ${id} 的 title`, PLUGIN_UI_MAX_TITLE_CHARS);
  if (!title) {
    problems.push(`分区 ${id} 缺少 title`);
    return undefined;
  }
  const description = readText(
    record.description,
    `分区 ${id} 的 description`,
    PLUGIN_UI_MAX_DESCRIPTION_CHARS,
    problems,
  );

  const items: PluginUiItem[] = [];
  const rawItems = record.items;
  if (rawItems !== undefined) {
    if (!Array.isArray(rawItems)) {
      problems.push(`分区 ${id} 的 items 必须是数组`);
    } else if (rawItems.length > PLUGIN_UI_MAX_ITEMS_PER_SECTION) {
      problems.push(
        `分区 ${id} 的 items 最多 ${PLUGIN_UI_MAX_ITEMS_PER_SECTION} 条（收到 ${rawItems.length}）`,
      );
    } else {
      for (const [itemIndex, rawItem] of rawItems.entries()) {
        if (typeof rawItem !== "object" || rawItem === null || Array.isArray(rawItem)) {
          problems.push(`分区 ${id} 的第 ${itemIndex} 条不是对象`);
          continue;
        }
        const itemRecord = rawItem as Record<string, unknown>;
        const label = readText(
          itemRecord.label,
          `分区 ${id} 第 ${itemIndex} 条的 label`,
          PLUGIN_UI_MAX_LABEL_CHARS,
          problems,
        );
        const value = readText(
          itemRecord.value,
          `分区 ${id} 第 ${itemIndex} 条的 value`,
          PLUGIN_UI_MAX_VALUE_CHARS,
          problems,
        );
        if (!label || value === undefined) {
          // 缺字段与"字段非法"要分开：后者已经在 readText 里给出具体原因，
          // 再补一句泛泛的"需要 label 与 value"只会把真正的原因淹掉。
          if (itemRecord.label === undefined || itemRecord.value === undefined) {
            problems.push(`分区 ${id} 第 ${itemIndex} 条需要 label 与 value`);
          }
          continue;
        }
        items.push({ label, value });
      }
    }
  }

  return {
    id,
    items,
    title,
    ...(description ? { description } : {}),
  };
}

function readText(
  value: unknown,
  what: string,
  maxChars = Number.POSITIVE_INFINITY,
  problems?: string[],
): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string") {
    problems?.push(`${what} 必须是字符串`);
    return undefined;
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) return undefined;
  if (hasControlCharacters(trimmed)) {
    problems?.push(`${what} 不能包含控制字符或换行`);
    return undefined;
  }
  if (trimmed.length > maxChars) {
    problems?.push(`${what} 超过 ${maxChars} 字符`);
    return undefined;
  }
  return trimmed;
}
