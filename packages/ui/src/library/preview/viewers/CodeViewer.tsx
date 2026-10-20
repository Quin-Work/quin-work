import { useMemo } from "react";
import { CodeViewer as QuinCodeViewer } from "@/components/ui/code-viewer.js";
import { resolveLibraryCodeLanguage } from "@/library/preview/libraryCodeLanguage.js";

export interface CodeViewerProps {
  readonly text: string;
  readonly fileName: string;
  /** 显式指定语言时优先使用；否则按文件名扩展名推断。 */
  readonly language?: string;
}

/** 资料库只读代码预览：复用全局 CodeViewer（行号 + 语法高亮 + 自动换行）。 */
export function CodeViewer({ text, fileName, language }: CodeViewerProps) {
  const resolvedLanguage = useMemo(() => {
    if (language) return language;
    const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
    return resolveLibraryCodeLanguage(extension);
  }, [fileName, language]);

  return (
    <div className="h-full overflow-hidden bg-background">
      <QuinCodeViewer
        code={text}
        language={resolvedLanguage}
        showLineNumbers
        wrapLongLines
        fontSizePx={13}
        className="h-full"
      />
    </div>
  );
}
