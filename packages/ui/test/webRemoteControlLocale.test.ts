import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

function read(relativePath: string): string {
  return readFileSync(resolve(process.cwd(), relativePath), "utf8");
}

/** 这些文件里用到的全部 `webRemoteControl.*` 文案 id。 */
const MESSAGE_SOURCES = [
  // 侧栏手机图标打开的弹窗（配对面板那份）。
  "packages/ui/src/web-remote-control/WebRemoteControlDialog.tsx",
  // 设置页「移动端」打开的弹窗（relay 回退那份）。
  "packages/ui/src/WebRemoteControlDialog.tsx",
  "packages/ui/src/MobilePairingPane.tsx",
];

const LOCALES = ["zh-CN", "en-US"] as const;

const usedIds = new Set<string>();
for (const source of MESSAGE_SOURCES) {
  for (const match of read(source).matchAll(/id:\s*"(webRemoteControl\.[^"]+)"/gu)) {
    usedIds.add(match[1]!);
  }
}

/**
 * 缺文案时 `formatMessage` 会把 id 原样渲染到界面——手机已连接那张卡片上
 * 「webRemoteControl.pullMobileLogs」就是这样直接以英文 id 出现在按钮上的。
 * 这条用例把「用到的 id」与「语言包里有的 id」对齐，避免同类漏翻再上线。
 */
describe("移动端远程控制文案完整性", () => {
  it("能从源码里找出用例要覆盖的文案 id", () => {
    expect(usedIds.size).toBeGreaterThan(20);
  });

  for (const locale of LOCALES) {
    it(`${locale} 覆盖全部 webRemoteControl 文案`, () => {
      const localeSource = read(`packages/ui/src/i18n/locales/${locale}.ts`);
      const missing = [...usedIds].filter((id) => !localeSource.includes(`"${id}"`));

      expect(missing.sort()).toEqual([]);
    });
  }
});
