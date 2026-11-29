import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { ExecuteToolCallBlock } from "../src/ToolCallBlocks/renderers/execute.js";

describe("ExecuteToolCallBlock", () => {
  it("renders execution results from structured output instead of raw JSON", () => {
    const html = renderToStaticMarkup(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(ExecuteToolCallBlock, {
          toolCallNode: {
            toolCall: {
              toolId: "tool-execute",
              kind: "execute",
              title: "运行 npm install",
              input: {
                command: "npm install",
              },
              output: {
                stdout: "packages installed successfully",
                exitCode: 0,
              },
              status: "completed",
              raw: {
                rawOutput: {
                  stdout: "packages installed successfully",
                  exitCode: 0,
                },
              },
            },
            childToolCalls: [],
          },
          workspacePath: "/workspace",
          displayModel: {
            inlinePreview: { type: "none" },
            planResult: null,
            viewerSource: null,
            viewerLabelId: "codeViewer.viewCode",
            showSummaryFileLink: true,
            showInput: false,
            showOutput: true,
            showKind: false,
          },
          viewerSource: null,
          rawFileSummaries: [],
          isRunning: false,
          statusLabel: "Completed",
          childToolList: null,
          forceOpen: true,
          canToggle: true,
          showIcon: true,
        }),
      ),
    );

    // 修复原因：工具卡重构后输出区不再渲染「输出结果」标题，改为统一的吸底输出视口
    // （ExecuteOutput）。断言落到视口本身，仍然守住「结构化 stdout 被渲染、原始 JSON 不外泄」。
    expect(html).toContain('data-testid="bash-output-scroll"');
    expect(html).toContain("packages installed successfully");
    expect(html).not.toContain("&quot;stdout&quot;");
    expect(html).not.toContain("&quot;exitCode&quot;");
  });
});
