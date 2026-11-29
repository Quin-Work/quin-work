import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip.js";
import { ReadFileChip, type ReadSummary } from "@/ToolCallBlocks/renderers/read.js";

const summary: ReadSummary = {
  path: "/workspace/src/App.tsx",
  fileName: "App.tsx",
  filePath: "/workspace/src/",
  fileIconSrc: "/material-icons/typescript.svg",
  entryType: "file",
};

describe("ReadFileChip", () => {
  it.each([false, true])("uses the subtle filename color (clickable=%s)", (clickable) => {
    // 文件名走 ControlHintTooltip（悬停看完整路径），SSR 下必须有 Provider。
    const html = renderToStaticMarkup(
      createElement(
        TooltipProvider,
        null,
        createElement(ReadFileChip, {
          summary,
          clickable,
          onClick: clickable ? () => undefined : undefined,
        }),
      ),
    );

    expect(html).toContain("data-tool-file-name");
    expect(html).toContain("App.tsx");
    expect(html).toContain("text-foreground");
    expect(html.includes("hover:underline")).toBe(clickable);
  });
});
