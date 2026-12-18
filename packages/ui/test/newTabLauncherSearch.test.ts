/**
 * 起始页搜索的网址解析规则：裸域名、localhost 与显式网址的默认动作差异，
 * 直接决定用户输入文件名时会不会被误当成网站打开。
 */

import { describe, expect, it } from "vitest";
import { resolveWebUrl } from "@/new-tab-launcher/useFileSearch.js";

describe("resolveWebUrl", () => {
  it("显式 http/https 一律可打开", () => {
    expect(resolveWebUrl("https://example.test/docs?a=1")).toBe(
      "https://example.test/docs?a=1",
    );
    expect(resolveWebUrl("http://example.test/")).toBe("http://example.test/");
  });

  it("裸域名默认补 https", () => {
    expect(resolveWebUrl("example.test")).toBe("https://example.test/");
    expect(resolveWebUrl("docs.example.test/path")).toBe("https://docs.example.test/path");
  });

  it("localhost 类默认补 http", () => {
    expect(resolveWebUrl("localhost:3000")).toBe("http://localhost:3000/");
    expect(resolveWebUrl("127.0.0.1:8080/app")).toBe("http://127.0.0.1:8080/app");
  });

  it("allowBareDomain=false 时只认显式网址与 localhost", () => {
    expect(resolveWebUrl("example.test", false)).toBeNull();
    expect(resolveWebUrl("https://example.test", false)).toBe("https://example.test/");
    expect(resolveWebUrl("localhost", false)).toBe("http://localhost/");
  });

  it("文件名、含空格输入与盘符路径不当作网址", () => {
    // 解析器不校验顶级域，`notes.txt` 这种「点 + 两字母」也会被当成域名（上游既有行为）；
    // 真正的兜底是搜索：文件查询有结果时优先给文件，只有结果为空才退化成网址。
    expect(resolveWebUrl("README")).toBeNull();
    expect(resolveWebUrl("src/utils")).toBeNull();
    expect(resolveWebUrl("example .test")).toBeNull();
    expect(resolveWebUrl("C:\\tmp\\page.html")).toBeNull();
    expect(resolveWebUrl("")).toBeNull();
  });

  it("带凭据或非 http(s) 协议的输入被拒绝", () => {
    expect(resolveWebUrl("https://user:pass@example.test/")).toBeNull();
    expect(resolveWebUrl("file:///C:/tmp/page.html")).toBeNull();
  });
});
