import { describe, expect, it } from "vitest";
import { isEmptyCsvRows, parseDelimitedText } from "@/library/preview/libraryCsv.js";

describe("parseDelimitedText", () => {
  it("保留超长数字（不做数值推断）", () => {
    expect(parseDelimitedText("id\n12345678901234567890\n", ",")).toEqual([
      ["id"],
      ["12345678901234567890"],
    ]);
  });

  it("保留前导零", () => {
    expect(parseDelimitedText("code\n00123\n0007\n", ",")).toEqual([
      ["code"],
      ["00123"],
      ["0007"],
    ]);
  });

  it("等号开头的文本按普通字符串保留，不当作公式", () => {
    expect(parseDelimitedText("formula,value\n=SUM(A1:A2),=cmd|0\n", ",")).toEqual([
      ["formula", "value"],
      ["=SUM(A1:A2)", "=cmd|0"],
    ]);
  });

  it("支持引号、逗号与转义双引号", () => {
    expect(parseDelimitedText('"hello, world","say ""hi"""\n', ",")).toEqual([
      ["hello, world", 'say "hi"'],
    ]);
  });

  it("支持引号内的换行", () => {
    expect(parseDelimitedText('"line1\nline2",x\n', ",")).toEqual([["line1\nline2", "x"]]);
  });

  it("支持 CRLF 并忽略文件末尾换行", () => {
    expect(parseDelimitedText("a,b\r\nc,d\r\n", ",")).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
    // 引号内的 CRLF 属于字段内容，原样保留。
    expect(parseDelimitedText('"a\r\nb",c\r\n', ",")).toEqual([["a\r\nb", "c"]]);
  });

  it("支持空字段与连续分隔符", () => {
    expect(parseDelimitedText("a,,c\n,,\n", ",")).toEqual([
      ["a", "", "c"],
      ["", "", ""],
    ]);
  });

  it("支持 TSV 分隔符", () => {
    expect(parseDelimitedText("a\t\tc\nd\te\tf\n", "\t")).toEqual([
      ["a", "", "c"],
      ["d", "e", "f"],
    ]);
  });

  it("空 CSV 返回空数组", () => {
    expect(parseDelimitedText("", ",")).toEqual([]);
    expect(isEmptyCsvRows([])).toBe(true);
  });

  it("剥离 BOM 且保留各行字段数不一致的情况", () => {
    expect(parseDelimitedText("﻿a,b\nc\n", ",")).toEqual([["a", "b"], ["c"]]);
  });
});
