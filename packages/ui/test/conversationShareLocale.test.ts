import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * 分享文案覆盖守卫。
 *
 * 回归背景：一次「清理死键」的批量删除把仍在使用的键（`issue.requestIdMissing` 等）
 * 一起删掉，界面会直接显示 `conversationShare.xxx` 这样的 id。这条用例从源码里
 * 收集所有静态使用的 `conversationShare.*` id，逐一核对中英两份语言包。
 */
function collectSourceIds(dir: string, out: Set<string>): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "dist" || entry.name === "node_modules" || entry.name === "locales") continue;
      collectSourceIds(full, out);
      continue;
    }
    if (!/\.(ts|tsx)$/u.test(entry.name)) continue;
    const source = readFileSync(full, "utf8");
    // 不能只匹配 `id: "..."`：分享模块里有三元表达式直接选字符串键
    // （`cond ? "conversationShare.preflight.reviewIssues" : ...`），漏掉就会误删在用文案。
    for (const match of source.matchAll(/"(conversationShare\.[A-Za-z0-9_.]+)"/gu)) {
      const key = match[1]!;
      if (/\.(js|ts|tsx|json)$/u.test(key)) continue; // 导入路径
      if (key.endsWith(".")) continue; // 动态前缀
      out.add(key);
    }
  }
}

function localeKeys(locale: "zh-CN" | "en-US"): Set<string> {
  const source = readFileSync(
    resolve(process.cwd(), `packages/ui/src/i18n/locales/${locale}.ts`),
    "utf8",
  );
  return new Set(
    [...source.matchAll(/^\s*"(conversationShare\.[^"]+)":/gmu)].map((match) => match[1]!),
  );
}

describe("分享文案覆盖", () => {
  const used = new Set<string>();
  collectSourceIds(resolve(process.cwd(), "packages/ui/src"), used);

  it("能从源码里收集到分享文案 id", () => {
    expect(used.size).toBeGreaterThan(30);
  });

  for (const locale of ["zh-CN", "en-US"] as const) {
    it(`${locale} 覆盖源码用到的全部 conversationShare 文案`, () => {
      const keys = localeKeys(locale);
      const missing = [...used].filter((id) => !keys.has(id)).sort();

      expect(missing).toEqual([]);
    });
  }

  it("中英语言包的分享文案键保持一致", () => {
    const zh = localeKeys("zh-CN");
    const en = localeKeys("en-US");

    expect([...zh].filter((key) => !en.has(key)).sort()).toEqual([]);
    expect([...en].filter((key) => !zh.has(key)).sort()).toEqual([]);
  });
});
