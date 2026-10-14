import { useState } from "react";
import { CodeBlock } from "@/components/ai-elements/code-block.js";
import { Button } from "@/components/ui/button.js";
import { HTML_ARTIFACT_IFRAME_SANDBOX } from "@/app-shell/workflow-artifacts/htmlArtifactSandbox.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";

/**
 * HTML 产物的沙箱渲染（PRD-Quin-Work.md FR-6.15 / NFR-S14）。
 *
 * 在此之前，HTML 产物**故意不 iframe**（见 `WorkflowArtifactBody` 的文件头）：
 * renderer 没有 CSP 时，`allow-scripts allow-same-origin` 的 sandbox 组合等价于逃逸。
 * CSP 已落地（FR-6.11），这里按 PRD 的裁决补上真正的渲染。
 *
 * 安全不变量（**不给 `allow-same-origin`**）连同它的理由住在
 * `htmlArtifactSandbox.ts` 里——那是一条必须被测试钉住的规则，不该埋在组件文件里。
 */

export function SandboxedHtmlArtifactBody({
  html,
  onOpenBrowserUrl,
}: {
  html: string;
  onOpenBrowserUrl?: (url: string) => void;
}) {
  const { intl } = useQuinIntl();
  const [showSource, setShowSource] = useState(false);

  return (
    <div className="flex h-full min-h-0 flex-col" data-artifact-body="html-sandboxed">
      <div className="flex shrink-0 items-center justify-end gap-2 border-b border-border px-2 py-1">
        <Button
          data-testid="workflow-artifact-html-toggle-source"
          size="sm"
          type="button"
          variant="ghost"
          onClick={() => setShowSource((previous) => !previous)}
        >
          {intl.formatMessage({
            id: showSource ? "artifact.html.showPreview" : "artifact.html.showSource",
          })}
        </Button>
        {onOpenBrowserUrl === undefined ? null : (
          <Button
            data-testid="workflow-artifact-html-open-browser"
            size="sm"
            type="button"
            variant="ghost"
            onClick={() => onOpenBrowserUrl("about:blank")}
          >
            {intl.formatMessage({ id: "chat.toolCall.workflow.run.artifacts.openInBrowser" })}
          </Button>
        )}
      </div>

      {showSource ? (
        <div className="min-h-0 flex-1 overflow-auto">
          <CodeBlock appTheme="dark" code={html} language="html" showLineNumbers />
        </div>
      ) : (
        <iframe
          className="h-full w-full flex-1 border-0 bg-white"
          data-testid="workflow-artifact-html-frame"
          // 不透明源：见上方不变量说明。少了这一条，整个沙箱等于没有。
          sandbox={HTML_ARTIFACT_IFRAME_SANDBOX}
          // 不可信 HTML 只进带 sandbox 的 iframe：常量不含 allow-same-origin（有测试钉住）。
          // @html-sink-reviewed: 帧内容拿不到应用源、读不到 cookie/DOM，注入被隔离在帧内。
          srcDoc={html}
          referrerPolicy="no-referrer"
          title={intl.formatMessage({ id: "artifact.html.frameTitle" })}
        />
      )}
    </div>
  );
}
