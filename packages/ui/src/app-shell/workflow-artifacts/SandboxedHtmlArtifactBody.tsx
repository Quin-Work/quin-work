import { useState } from "react";
import { CodeBlock } from "@/components/ai-elements/code-block.js";
import { Button } from "@/components/ui/button.js";
import { HTML_ARTIFACT_IFRAME_SANDBOX } from "@/app-shell/workflow-artifacts/htmlArtifactSandbox.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { toFileUrl } from "@/lib/path.js";

/**
 * HTML 产物的沙箱渲染（PRD-Quin-Work.md FR-6.15 / NFR-S14）。
 *
 * 在此之前，HTML 产物**故意不 iframe**（见 `WorkflowArtifactBody` 的文件头）：
 * renderer 没有 CSP 时，`allow-scripts allow-same-origin` 的 sandbox 组合等价于逃逸。
 * CSP 已落地（FR-6.11），这里按 PRD 的裁决补上真正的渲染。
 *
 * 安全不变量（**不给 `allow-same-origin`**）连同它的理由住在
 * `htmlArtifactSandbox.ts` 里——那是一条必须被测试钉住的规则，不该埋在组件文件里。
 *
 * ## 「在浏览器中打开」为什么指向**工作区原路径**而不是这一版钉住的字节
 *
 * store 的句柄是 `quin-artifact://…`，浏览器 tab 打不开它；唯一能变成 `file://` 的是
 * `sourcePath`（工作区相对的原路径）。代价因此也要说清楚：那是工作区**当前**的文件，
 * 不是这一版被钉住的字节——所以帧上方一直写着这句话，而按钮只在**最新版**上出现：
 * 旧版的原文件早被同名覆盖，拿它冒充历史版本会是一个安静的谎。远程工作区拿不到本地
 * 文件路径，此时既不能打开也不能 reveal，只留那句「仅本地工作区可预览」。
 */
export function SandboxedHtmlArtifactBody({
  html,
  isLatestVersion = false,
  localSourcePath,
  onOpenBrowserUrl,
  onReveal,
}: {
  html: string;
  /** 查看的是不是最新版。缩略预览没有版本语境，缺省按「不是最新版」处理（也就不给打开）。 */
  isLatestVersion?: boolean;
  /** 本地文件系统上的绝对路径（desktop-local ∧ `sourcePath` 在场时才有）。 */
  localSourcePath?: string;
  onOpenBrowserUrl?: (url: string) => void;
  onReveal?: () => void;
}) {
  const { intl } = useQuinIntl();
  const [showSource, setShowSource] = useState(false);
  const openable =
    isLatestVersion && localSourcePath !== undefined && onOpenBrowserUrl !== undefined;
  // 缩略预览（宿主没给任何能力）只要帧，不要一句解释挤在窄框里。
  const hasHostActions = onOpenBrowserUrl !== undefined || onReveal !== undefined;
  const action = openable
    ? {
        label: intl.formatMessage({
          id: "chat.toolCall.workflow.run.artifacts.openInBrowser",
        }),
        onActivate: () => onOpenBrowserUrl(toFileUrl(localSourcePath)),
        testId: "workflow-artifact-html-open-browser",
      }
    : onReveal === undefined
      ? undefined
      : {
          label: intl.formatMessage({ id: "chat.toolCall.workflow.run.artifacts.reveal" }),
          onActivate: onReveal,
          testId: "workflow-artifact-html-reveal",
        };

  return (
    <div className="flex h-full min-h-0 flex-col" data-artifact-body="html-sandboxed">
      <div className="flex shrink-0 items-center gap-2 border-b border-border px-2 py-1">
        {hasHostActions ? (
          <p
            className="min-w-0 flex-1 truncate text-ui-xs text-foreground-subtle"
            data-testid="workflow-artifact-note"
            title={intl.formatMessage({
              id: openable
                ? "chat.toolCall.workflow.run.artifacts.openInBrowserNote"
                : "chat.toolCall.workflow.run.artifacts.localOnly",
            })}
          >
            {intl.formatMessage({
              id: openable
                ? "chat.toolCall.workflow.run.artifacts.openInBrowserNote"
                : "chat.toolCall.workflow.run.artifacts.localOnly",
            })}
          </p>
        ) : null}
        {action === undefined ? null : (
          <Button
            data-testid={action.testId}
            size="sm"
            type="button"
            variant="ghost"
            onClick={action.onActivate}
          >
            {action.label}
          </Button>
        )}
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
