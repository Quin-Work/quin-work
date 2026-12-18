import { describe, expect, it } from "vitest";
import {
  extractQuinFileCitations,
  projectQuinFileCitations,
  resolveQuinFileCitationPreviewKind,
} from "@/lib/quinFileCitation.js";

describe("quin-file-citation parser", () => {
  it("只保留 path、purpose 和 artifact_kind，并容忍其它定位参数", () => {
    const content = [
      '前文 ::quin-file-citation{path="docs/年度 报告.docx" purpose="output" artifact_kind="document" page_number=4 future_locator="ignored"} 后文',
      String.raw`::quin-file-citation{path='C:\Users\张三\演示 文稿.pptx', artifact_kind=presentation, slide_number=3}`,
      ':quin-file-citation{path="sheets/年度 总结.xlsx" purpose="source" artifact_kind="workbook" sheet_name="总览"}',
      ':::quin-file-citation{path="reports/论文.pdf" purpose="source"}',
    ].join("\n");

    expect(extractQuinFileCitations(content)).toEqual([
      {
        artifactKind: "document",
        end: content.indexOf("} 后文") + 1,
        path: "docs/年度 报告.docx",
        purpose: "output",
        raw: '::quin-file-citation{path="docs/年度 报告.docx" purpose="output" artifact_kind="document" page_number=4 future_locator="ignored"}',
        start: 3,
      },
      {
        artifactKind: "presentation",
        end: content.indexOf("\n:quin-file-citation"),
        path: String.raw`C:\Users\张三\演示 文稿.pptx`,
        purpose: undefined,
        raw: String.raw`::quin-file-citation{path='C:\Users\张三\演示 文稿.pptx', artifact_kind=presentation, slide_number=3}`,
        start: content.indexOf("\n::quin-file-citation") + 1,
      },
      {
        artifactKind: "workbook",
        end: content.indexOf("\n:::quin-file-citation"),
        path: "sheets/年度 总结.xlsx",
        purpose: "source",
        raw: ':quin-file-citation{path="sheets/年度 总结.xlsx" purpose="source" artifact_kind="workbook" sheet_name="总览"}',
        start: content.indexOf("\n:quin-file-citation") + 1,
      },
      {
        end: content.length,
        path: "reports/论文.pdf",
        purpose: "source",
        raw: ':::quin-file-citation{path="reports/论文.pdf" purpose="source"}',
        start: content.indexOf("\n:::quin-file-citation") + 1,
      },
    ]);
  });

  it("支持 citation 参数使用中文智能单双引号", () => {
    const content = [
      '::quin-file-citation{path=“docs/年度 报告.docx” purpose=‘output’ artifact_kind="document"}',
      "::quin-file-citation{path='docs/普通 报告.pdf' purpose=\"output\"}",
    ].join("\n");

    expect(
      extractQuinFileCitations(content).map(({ path, purpose, artifactKind }) => ({
        path,
        purpose,
        artifactKind,
      })),
    ).toEqual([
      {
        path: "docs/年度 报告.docx",
        purpose: "output",
        artifactKind: "document",
      },
      {
        path: "docs/普通 报告.pdf",
        purpose: "output",
        artifactKind: undefined,
      },
    ]);
  });

  it("忽略未闭合、参数格式错误和缺少 path 的指令", () => {
    expect(
      extractQuinFileCitations(
        [
          '::quin-file-citation{purpose="output"}',
          '::quin-file-citation{path "missing equals.pdf"}',
          '::quin-file-citation{path="unclosed.pdf"',
          ':quin-file-citation{path "single-colon-missing-equals.pdf"}',
          '::::quin-file-citation{path="too-many-colons.pdf"}',
        ].join("\n"),
      ),
    ).toEqual([]);
  });

  it("错配智能引号时 fail closed", () => {
    expect(extractQuinFileCitations("::quin-file-citation{path=“docs/report.pdf'}")).toEqual([]);
  });

  it("错位弯引号跨行即断，不与下一条 citation 合成畸形卡片", () => {
    const content = [
      "::quin-file-citation{path=“docs/a.pdf",
      "后文 引号” 说明",
      '::quin-file-citation{path="docs/b.pdf"}',
    ].join("\n");
    // 第一行的 `“` 会被第二行的 `”` 闭合、吞掉换行和下一行的 directive 起点，两条合成一条畸形
    // citation；弯引号值跨行即断后，第一条按原文保留，第二条单独解析。
    expect(extractQuinFileCitations(content).map(({ path }) => path)).toEqual(["docs/b.pdf"]);
  });

  it("streaming 隐藏最后一行未闭合 citation，但不吞掉异常输出后的正文", () => {
    const incomplete = projectQuinFileCitations(
      '正文\n::quin-file-citation{path="reports/result.pdf"',
      { streaming: true },
    );
    expect(incomplete.visibleText).toBe("正文\n");

    const inlineIncomplete = projectQuinFileCitations(
      '请注意 ::quin-file-citation{path="reports/result.pdf"',
      { streaming: true },
    );
    expect(inlineIncomplete.visibleText).toBe("请注意 ");

    const malformedWithFollowingText = projectQuinFileCitations(
      '正文\n::quin-file-citation{path="reports/result.pdf"\n后续说明仍然可见',
      { streaming: true },
    );
    expect(malformedWithFollowingText.visibleText).toContain("后续说明仍然可见");
    expect(malformedWithFollowingText.visibleText).toContain("::quin-file-citation");

    const inlineMalformed = projectQuinFileCitations(
      '请注意 ::quin-file-citation{path="reports/result.pdf" 后续说明',
      { streaming: true },
    );
    expect(inlineMalformed.visibleText).toContain("请注意");
    expect(inlineMalformed.visibleText).toContain("后续说明");

    const legacyIncomplete = projectQuinFileCitations(
      '正文\n:quin-file-citation{path="reports/legacy.pdf"',
      { streaming: true },
    );
    expect(legacyIncomplete.visibleText).toBe("正文\n");

    const legacyMalformed = projectQuinFileCitations(
      '正文\n:quin-file-citation{path="reports/legacy.pdf"\n后续说明仍然可见',
      { streaming: true },
    );
    expect(legacyMalformed.visibleText).toContain("后续说明仍然可见");
    expect(legacyMalformed.visibleText).toContain(":quin-file-citation");

    const tripleIncomplete = projectQuinFileCitations(
      '正文\n:::quin-file-citation{path="reports/triple.pdf"',
      { streaming: true },
    );
    expect(tripleIncomplete.visibleText).toBe("正文\n");
  });

  it("streaming 在 citation 名称尚未闭合前暂存协议前缀", () => {
    expect(projectQuinFileCitations("正文\n::", { streaming: true }).visibleText).toBe("正文\n");
    expect(
      projectQuinFileCitations("正文\n::quin-file-cit", { streaming: true }).visibleText,
    ).toBe("正文\n");
    expect(projectQuinFileCitations("正文\n:", { streaming: true }).visibleText).toBe("正文\n:");
    expect(
      projectQuinFileCitations("正文\n:quin-file-cit", { streaming: true }).visibleText,
    ).toBe("正文\n");
    expect(
      projectQuinFileCitations("正文\n:::quin-file-cit", { streaming: true }).visibleText,
    ).toBe("正文\n");
    expect(
      projectQuinFileCitations("正文\n::quin-file-citationX", { streaming: true }).visibleText,
    ).toContain("::quin-file-citationX");
    expect(
      projectQuinFileCitations("正文\n:quin-file-citationX", { streaming: true }).visibleText,
    ).toContain(":quin-file-citationX");
  });

  it("智能引号未闭合时仍隐藏流式 citation 尾部", () => {
    const result = projectQuinFileCitations("正文\n::quin-file-citation{path=“docs/report.pdf”", {
      streaming: true,
    });
    expect(result.visibleText).toBe("正文\n");
  });

  it("artifact_kind 优先映射且必须与后缀兼容，未设置时按后缀推断", () => {
    expect(
      resolveQuinFileCitationPreviewKind({
        artifactKind: "document",
        path: "report.docx",
      }),
    ).toBe("docx");
    expect(
      resolveQuinFileCitationPreviewKind({
        artifactKind: "presentation",
        path: "deck.pptx",
      }),
    ).toBe("pptx");
    expect(
      resolveQuinFileCitationPreviewKind({
        artifactKind: "workbook",
        path: "book.xlsx",
      }),
    ).toBe("xlsx");
    expect(resolveQuinFileCitationPreviewKind({ path: "paper.PDF" })).toBe("pdf");
    expect(resolveQuinFileCitationPreviewKind({ path: "README.md" })).toBeNull();
    expect(
      resolveQuinFileCitationPreviewKind({
        artifactKind: "document",
        path: "paper.pdf",
      }),
    ).toBeNull();
    expect(
      resolveQuinFileCitationPreviewKind({
        artifactKind: "unknown",
        path: "paper.pdf",
      }),
    ).toBeNull();
    expect(
      resolveQuinFileCitationPreviewKind({
        artifactKind: "",
        path: "paper.pdf",
      }),
    ).toBeNull();
  });
});
