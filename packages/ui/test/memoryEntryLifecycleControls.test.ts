import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

import {
  formatMemoryExpiryDate,
  MEMORY_CONFIDENCE_LEVELS,
  memoryConfidenceFromLevel,
  memoryConfidenceToLevel,
  parseMemoryExpiryDateInput,
  type MemoryConfidenceLevel,
} from "../src/settings/memoryEditing.js";

/**
 * 记忆条目详情里的生命周期控件（PRD-Luan-Work.md FR-18.M3 的界面写入侧）。
 *
 * 两条底线：
 * 1. 界面能**写**，不只是能看：失效、过期、置信度三项都必须接到 `setProjectMemoryLifecycle`，
 *    且不新开写盘路径（pin / ignore 的既有通道原样保留）；
 * 2. 写进去的值要能被界面**读回来**，所以换算函数按往返（round-trip）验。
 */

const uiRoot = resolve(import.meta.dirname, "..");

function read(relativePath: string): string {
  return readFileSync(resolve(uiRoot, relativePath), "utf8");
}

test("置信度换算是双射：四档各自回到自己，外部分值按最近档位归位", () => {
  for (const level of MEMORY_CONFIDENCE_LEVELS) {
    assert.equal(memoryConfidenceToLevel(memoryConfidenceFromLevel(level) ?? undefined), level);
  }
  // 未评分写出去的是 null（清字段），不是 0。
  const serviceSide: Record<MemoryConfidenceLevel, number | null> = {
    unrated: null,
    low: 0.2,
    medium: 0.5,
    high: 0.8,
  };
  assert.deepEqual(
    Object.fromEntries(
      MEMORY_CONFIDENCE_LEVELS.map((level) => [level, memoryConfidenceFromLevel(level)]),
    ),
    serviceSide,
  );
  // 未评过 ≠ 低分：缺省归「未评分」。
  assert.equal(memoryConfidenceToLevel(undefined), "unrated");
  // 抽取器写的任意分值按最近档位，不显示成空白。
  assert.equal(memoryConfidenceToLevel(0.79), "high");
  assert.equal(memoryConfidenceToLevel(0.51), "medium");
  assert.equal(memoryConfidenceToLevel(0.05), "low");
});

test("过期时间：本地日期往返，写出去的是当天最后一毫秒", () => {
  const iso = parseMemoryExpiryDateInput("2026-09-30");
  assert.ok(iso, "合法日期应产出 ISO 时间");
  const parsed = new Date(iso);
  assert.equal(parsed.getFullYear(), 2026);
  assert.equal(parsed.getMonth(), 8);
  assert.equal(parsed.getDate(), 30);
  assert.equal(parsed.getHours(), 23);
  assert.equal(parsed.getMinutes(), 59);
  assert.equal(formatMemoryExpiryDate(parsed.getTime()), "2026-09-30", "读回来还是同一天");
  // 空串与不存在的日期都表示清空，不写一个用户没选过的日子。
  assert.equal(parseMemoryExpiryDateInput(""), null);
  assert.equal(parseMemoryExpiryDateInput("2026-02-31"), null);
  assert.equal(formatMemoryExpiryDate(undefined), "");
});

test("详情面板把三项生命周期控件接到 applyLifecycle，且不改动既有 pin / ignore 通道", () => {
  const rows = read("src/settings/MemoryEntryLifecycleRows.tsx");
  // 失效标记
  assert.match(rows, /data-testid=\{TID_SETTINGS_MEMORY_INVALIDATED_SWITCH\}/u);
  assert.match(rows, /checked=\{file\.invalidated === true\}/u);
  assert.match(rows, /onApplyLifecycle\(\{ invalidated: checked \}\)/u);
  // 过期时间
  assert.match(rows, /data-testid=\{TID_SETTINGS_MEMORY_EXPIRES_AT_INPUT\}/u);
  assert.match(rows, /type="date"/u);
  assert.match(rows, /value=\{formatMemoryExpiryDate\(file\.expiresAtMs\)\}/u);
  assert.match(rows, /expiresAt: parseMemoryExpiryDateInput\(event\.target\.value\)/u);
  // 置信度
  assert.match(rows, /data-testid=\{TID_SETTINGS_MEMORY_CONFIDENCE_SELECT\}/u);
  assert.match(rows, /confidence: memoryConfidenceFromLevel\(/u);

  const source = read("src/settings/MemoryEntryDetail.tsx");
  assert.match(source, /<MemoryEntryLifecycleRows/u, "详情面板要真的挂上这三行");
  // 既有通道原样保留，三项新控件都走同一个 IMemoryService 写入路径。
  assert.match(source, /void applyFlags\(\{ pinned: checked \}\)/u);
  assert.match(source, /void applyFlags\(\{ ignored: checked \}\)/u);
  assert.match(source, /service\.setProjectMemoryLifecycle\(/u);
  // 只有一条写入路径：新组件自己不碰服务，patch 一律交回详情容器。
  assert.equal(/IMemoryService|setProjectMemory/u.test(rows), false);
});

test("控件用到的文案键在中英两套 locale 里都存在", () => {
  const source = [
    read("src/settings/MemoryEntryDetail.tsx"),
    read("src/settings/MemoryEntryLifecycleRows.tsx"),
  ].join("\n");
  const staticKeys = [...source.matchAll(/id: "(settings\.memory\.editor\.[a-zA-Z.]+)"/gu)].map(
    (match) => match[1]!,
  );
  // 置信度档位是按 level 拼出来的，静态扫描看不到，这里补上。
  const levelKeys = MEMORY_CONFIDENCE_LEVELS.map(
    (level) => `settings.memory.editor.confidence.${level}`,
  );
  const keys = [...new Set([...staticKeys, ...levelKeys])];
  assert.ok(keys.includes("settings.memory.editor.invalidated"));
  assert.ok(keys.includes("settings.memory.editor.expiresAt"));
  assert.ok(keys.includes("settings.memory.editor.confidence"));
  for (const file of ["src/i18n/locales/zh-CN.ts", "src/i18n/locales/en-US.ts"]) {
    const locale = read(file);
    for (const key of keys) {
      assert.ok(locale.includes(`"${key}":`), `${file} 缺少文案键 ${key}`);
    }
  }
});
