import { ChevronRightIcon } from "lucide-react";
import { CodeBlock } from "@/components/ai-elements/code-block.js";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible.js";
import { cn } from "@/components/lib/utils.js";
import type { IntlInstance } from "@/i18n/IntlProvider.js";

/**
 * 工具卡里可折叠的「脚本原文」区。
 *
 * 从 `create-workflow.tsx` 拆出来有两个原因：
 * 1. 那个文件触到 400 行上限，而这是一块自洽的呈现单元（折叠头 + 代码块 + 文案）；
 * 2. 「没有 run 就没有详情页的 Script 区，脚本原文只能在这里读」这条规则属于它自己，
 *    放在大组件的 JSX 深处时，读的人要顺着 400 行才能确认它到底受谁控制。
 */
export function WorkflowCardScriptSection({
  intl,
  onOpenChange,
  open,
  scriptText,
}: {
  intl: IntlInstance;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  scriptText: string;
}) {
  return (
    <Collapsible open={open} onOpenChange={onOpenChange}>
      <CollapsibleTrigger
        className="flex min-w-0 items-center gap-1 rounded-md py-0.5 text-start text-ui-xs font-medium text-foreground-subtlest transition-colors hover:text-foreground-subtle"
        data-testid="workflow-card-script-toggle"
      >
        <ChevronRightIcon
          className={cn("size-3.5 shrink-0 transition-transform", open && "rotate-90")}
        />
        <span className="min-w-0 truncate">
          {intl.formatMessage({
            id: open
              ? "chat.permission.workflow.hideScript"
              : "chat.permission.workflow.showScript",
          })}
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent className="pt-1.5">
        <div className="max-h-72 overflow-auto">
          <CodeBlock
            code={scriptText}
            language="typescript"
            renderMermaid={false}
            showLineNumbers
          />
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
