import { useEffect, useState } from "react";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import {
  isEmptyCsvRows,
  parseDelimitedText,
  type CsvDelimiter,
} from "@/library/preview/libraryCsv.js";
import {
  LibraryViewerEmpty,
  LibraryViewerError,
  LibraryViewerLoading,
} from "@/library/preview/states/LibraryViewerStates.js";

interface ReadyState {
  readonly status: "ready";
  readonly rows: string[][];
}

type CsvParseState = { readonly status: "loading" } | ReadyState | { readonly status: "empty" } | {
  readonly status: "error";
  readonly message: string;
};

function resolveDelimiter(fileName: string): CsvDelimiter {
  return fileName.toLowerCase().endsWith(".tsv") ? "\t" : ",";
}

/**
 * CSV / TSV 查看器：解析为二维数组后用原生表格渲染。
 *
 * 解析放在 effect 中执行：一方面避免在渲染期同步处理大文件导致首帧冻结，
 * 另一方面可以在解析期间展示 loading、失败时展示可读错误，而不是让异常冒泡。
 * 单元格一律按纯文本渲染，不做数字推断与公式解析。
 */
export function CsvSheetViewer({
  text,
  fileName,
  showRowNumbers = true,
}: {
  text: string;
  fileName: string;
  /** 是否显示行号列；默认显示。 */
  showRowNumbers?: boolean;
}) {
  const { intl } = useQuinIntl();
  const [state, setState] = useState<CsvParseState>({ status: "loading" });
  const delimiter = resolveDelimiter(fileName);

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });

    // 使用宏任务让浏览器先绘制 loading 态，再开始同步解析。
    const timer = setTimeout(() => {
      try {
        const rows = parseDelimitedText(text, delimiter);
        if (cancelled) return;
        setState(
          rows.length === 0 || isEmptyCsvRows(rows) ? { status: "empty" } : { status: "ready", rows },
        );
      } catch {
        if (cancelled) return;
        setState({
          status: "error",
          message: intl.formatMessage({ id: "library.preview.csvParseFailed" }),
        });
      }
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [text, delimiter, intl]);

  if (state.status === "loading") return <LibraryViewerLoading />;
  if (state.status === "empty") return <LibraryViewerEmpty />;
  if (state.status === "error") return <LibraryViewerError message={state.message} />;

  const { rows } = state;
  const header = rows[0] ?? [];
  const body = rows.slice(1);
  const columnCount = rows.reduce((max, row) => Math.max(max, row.length), 0);

  return (
    <div className="h-full min-h-0 overflow-auto bg-background">
      <table aria-label={fileName} className="w-max min-w-full border-collapse text-left text-ui-sm">
        <thead className="sticky top-0 z-10">
          <tr>
            {showRowNumbers && (
              <th
                scope="col"
                className="w-10 border-b border-border bg-surface px-2 py-1.5 text-right font-medium text-foreground-subtle"
              />
            )}
            {Array.from({ length: columnCount }, (_, columnIndex) => (
              <th
                key={columnIndex}
                scope="col"
                className="border-b border-border bg-surface px-3 py-1.5 font-medium whitespace-nowrap text-foreground"
              >
                {header[columnIndex] ?? ""}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((row, rowIndex) => (
            <tr key={rowIndex} className="even:bg-surface/40">
              {showRowNumbers && (
                <td className="border-b border-border/60 px-2 py-1.5 text-right text-foreground-subtle tabular-nums">
                  {rowIndex + 1}
                </td>
              )}
              {Array.from({ length: columnCount }, (_, columnIndex) => (
                <td
                  key={columnIndex}
                  className="border-b border-border/60 px-3 py-1.5 whitespace-pre-wrap text-foreground"
                >
                  {row[columnIndex] ?? ""}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
