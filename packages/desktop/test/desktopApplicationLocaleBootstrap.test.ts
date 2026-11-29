import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  extractBootstrapApplicationLocale,
  readBootstrapApplicationLocale,
  resolveApplicationLocaleBootstrapSettingsFile,
} from "../src/main/desktopApplicationLocaleBootstrap.js";

const tempDirs: string[] = [];

function createSettingsFile(raw: string): string {
  const home = mkdtempSync(join(tmpdir(), "quin-locale-bootstrap-"));
  tempDirs.push(home);
  const dir = join(home, ".quin", "v2");
  mkdirSync(dir, { recursive: true });
  const file = join(dir, "setting.json");
  writeFileSync(file, raw, "utf-8");
  return file;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

describe("desktopApplicationLocaleBootstrap", () => {
  it("应从 bootstrap setting 中提取受支持的界面语言", () => {
    for (const locale of ["zh-CN", "en-US", "ja-JP", "ru-RU", "ko-KR"]) {
      expect(extractBootstrapApplicationLocale({ locale })).toBe(locale);
    }
  });

  it("应忽略无效或不受支持的界面语言", () => {
    expect(extractBootstrapApplicationLocale(null)).toBeUndefined();
    expect(extractBootstrapApplicationLocale([])).toBeUndefined();
    expect(extractBootstrapApplicationLocale("ja-JP")).toBeUndefined();
    expect(extractBootstrapApplicationLocale({ locale: "fr-FR" })).toBeUndefined();
    expect(extractBootstrapApplicationLocale({ locale: 42 })).toBeUndefined();
    expect(extractBootstrapApplicationLocale({})).toBeUndefined();
  });

  it("应拼出 bootstrap setting 路径（与 dataBaseDir bootstrap 同一份文件）", () => {
    const result = resolveApplicationLocaleBootstrapSettingsFile("/Users/tester");
    // Windows 下 path.join 使用反斜杠，统一为正斜杠后再比较
    expect(result.replace(/\\/g, "/")).toBe("/Users/tester/.quin/v2/setting.json");
  });

  it("应从 setting.json 读出持久化语言", () => {
    const file = createSettingsFile(JSON.stringify({ locale: "ja-JP", uiTheme: "dark" }));
    expect(readBootstrapApplicationLocale(file)).toBe("ja-JP");
  });

  it("文件不存在或内容不可解析时返回 undefined，由 app ready 后按系统语言确定", () => {
    const home = mkdtempSync(join(tmpdir(), "quin-locale-bootstrap-missing-"));
    tempDirs.push(home);
    expect(
      readBootstrapApplicationLocale(join(home, ".quin", "v2", "setting.json")),
    ).toBeUndefined();
    expect(readBootstrapApplicationLocale(createSettingsFile(":wq"))).toBeUndefined();
    expect(readBootstrapApplicationLocale(createSettingsFile('{"locale":"fr-FR"}'))).toBeUndefined();
  });
});
