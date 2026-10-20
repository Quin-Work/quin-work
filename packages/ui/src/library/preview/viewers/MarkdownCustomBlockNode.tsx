import { useState, type ReactElement } from "react";
import katex from "katex";
import {
  $applyNodeReplacement,
  $getNodeByKey,
  DecoratorNode,
  type EditorConfig,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  type SerializedLexicalNode,
  type Spread,
} from "lexical";
import type { ElementTransformer } from "@lexical/markdown";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import {
  CUSTOM_BLOCK_TAG_REGEXP,
  createDefaultCustomBlock,
  decodeCustomBlockTag,
  serializeCustomBlock,
  type MarkdownCalloutBlockData,
  type MarkdownColumnsBlockData,
  type MarkdownCustomBlockData,
  type MarkdownEquationBlockData,
  type MarkdownTableBlockData,
  type MarkdownToggleBlockData,
} from "@/library/preview/viewers/markdownCustomBlocks.js";

export type SerializedMarkdownCustomBlockNode = Spread<
  {
    data: MarkdownCustomBlockData;
  },
  SerializedLexicalNode
>;

/**
 * 表格 / 公式 / Callout / 折叠块 / 分栏的统一装饰节点。
 *
 * 数据层只保存结构化字段，DOM 由 React 装饰器绘制；Markdown 持久化在
 * `markdownCustomBlocks.ts` 中完成（导出为标准 Markdown/HTML，导入前再编码回来）。
 */
export class MarkdownCustomBlockNode extends DecoratorNode<ReactElement> {
  __data: MarkdownCustomBlockData;

  static getType(): string {
    return "markdown-custom-block";
  }

  static clone(node: MarkdownCustomBlockNode): MarkdownCustomBlockNode {
    return new MarkdownCustomBlockNode(node.__data, node.__key);
  }

  static importJSON(serialized: SerializedMarkdownCustomBlockNode): MarkdownCustomBlockNode {
    return $createMarkdownCustomBlockNode(serialized.data);
  }

  constructor(data: MarkdownCustomBlockData, key?: NodeKey) {
    super(key);
    this.__data = data;
  }

  exportJSON(): SerializedMarkdownCustomBlockNode {
    return {
      type: this.getType(),
      version: 1,
      data: this.__data,
    };
  }

  createDOM(): HTMLElement {
    const div = document.createElement("div");
    div.className = "library-markdown-custom-block-node";
    div.setAttribute("contenteditable", "false");
    return div;
  }

  updateDOM(): false {
    return false;
  }

  isInline(): boolean {
    return false;
  }

  isKeyboardSelectable(): boolean {
    return true;
  }

  getData(): MarkdownCustomBlockData {
    return this.getLatest().__data;
  }

  setData(next: MarkdownCustomBlockData): void {
    this.getWritable().__data = next;
  }

  getTextContent(): string {
    const data = this.__data;
    switch (data.kind) {
      case "table":
        return data.rows.map((row) => row.join(" | ")).join("\n");
      case "equation":
        return data.tex;
      case "callout":
      case "toggle":
        return data.text;
      case "columns":
        return data.columns.join("\n");
    }
  }

  decorate(editor: LexicalEditor, _config: EditorConfig): ReactElement {
    return (
      <MarkdownCustomBlockView editor={editor} nodeKey={this.getKey()} data={this.__data} />
    );
  }
}

function MarkdownCustomBlockView({
  editor,
  nodeKey,
  data,
}: {
  editor: LexicalEditor;
  nodeKey: string;
  data: MarkdownCustomBlockData;
}) {
  const { intl } = useQuinIntl();
  const update = (next: MarkdownCustomBlockData) => {
    editor.update(
      () => {
        const node = $getNodeByKey(nodeKey);
        if ($isMarkdownCustomBlockNode(node)) node.setData(next);
      },
      { discrete: true },
    );
  };

  return (
    <div
      className={`library-custom-block library-custom-block--${data.kind}`}
      contentEditable={false}
      onMouseDown={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      {data.kind === "table" ? <TableView data={data} update={update} /> : null}
      {data.kind === "equation" ? <EquationView data={data} update={update} /> : null}
      {data.kind === "callout" ? <CalloutView data={data} update={update} /> : null}
      {data.kind === "toggle" ? <ToggleView data={data} update={update} /> : null}
      {data.kind === "columns" ? <ColumnsView data={data} update={update} /> : null}
      <span className="sr-only">{intl.formatMessage({ id: `library.editor.block.${data.kind}` })}</span>
    </div>
  );
}

function TableView({
  data,
  update,
}: {
  data: MarkdownTableBlockData;
  update(next: MarkdownTableBlockData): void;
}) {
  const { intl } = useQuinIntl();
  const rows = data.rows.length > 0 ? data.rows : [["", ""]];
  const columnCount = Math.max(1, ...rows.map((row) => row.length));

  const setCell = (rowIndex: number, columnIndex: number, value: string) => {
    const next = rows.map((row) => [...row]);
    while (next[rowIndex]!.length <= columnIndex) next[rowIndex]!.push("");
    next[rowIndex]![columnIndex] = value;
    update({ ...data, rows: next });
  };
  const addRow = () => {
    update({ ...data, rows: [...rows, Array.from({ length: columnCount }, () => "")] });
  };
  const removeRow = () => {
    if (rows.length <= 1) return;
    update({ ...data, rows: rows.slice(0, -1) });
  };
  const addColumn = () => {
    update({ ...data, rows: rows.map((row) => [...row, ""]) });
  };
  const removeColumn = () => {
    if (columnCount <= 1) return;
    update({ ...data, rows: rows.map((row) => row.slice(0, -1)) });
  };

  return (
    <>
      <div className="library-custom-block-toolbar">
        <button type="button" onClick={addRow}>{intl.formatMessage({ id: "library.editor.table.addRow" })}</button>
        <button type="button" onClick={addColumn}>{intl.formatMessage({ id: "library.editor.table.addColumn" })}</button>
        <button type="button" onClick={removeRow}>{intl.formatMessage({ id: "library.editor.table.removeRow" })}</button>
        <button type="button" onClick={removeColumn}>{intl.formatMessage({ id: "library.editor.table.removeColumn" })}</button>
      </div>
      <div className="library-custom-table-scroll">
        <table className="library-custom-table">
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {Array.from({ length: columnCount }, (_, columnIndex) => (
                  <td key={columnIndex}>
                    <input
                      value={row[columnIndex] ?? ""}
                      aria-label={`${rowIndex + 1}-${columnIndex + 1}`}
                      onChange={(event) => setCell(rowIndex, columnIndex, event.target.value)}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function EquationView({
  data,
  update,
}: {
  data: MarkdownEquationBlockData;
  update(next: MarkdownEquationBlockData): void;
}) {
  const { intl } = useQuinIntl();
  const [editing, setEditing] = useState(false);
  let html = "";
  try {
    html = katex.renderToString(data.tex, { displayMode: true, throwOnError: false });
  } catch {
    html = "";
  }
  return (
    <div className="library-custom-equation">
      <button
        type="button"
        className="library-custom-equation-preview"
        aria-label={intl.formatMessage({ id: "library.editor.equation.edit" })}
        onClick={() => setEditing((current) => !current)}
        dangerouslySetInnerHTML={{ __html: html || data.tex }}
      />
      {editing ? (
        <textarea
          value={data.tex}
          rows={2}
          aria-label={intl.formatMessage({ id: "library.editor.equation.source" })}
          onChange={(event) => update({ ...data, tex: event.target.value })}
        />
      ) : null}
    </div>
  );
}

function CalloutView({
  data,
  update,
}: {
  data: MarkdownCalloutBlockData;
  update(next: MarkdownCalloutBlockData): void;
}) {
  const { intl } = useQuinIntl();
  return (
    <div className="library-custom-callout" data-variant={data.variant}>
      <select
        value={data.variant}
        aria-label={intl.formatMessage({ id: "library.editor.callout.variant" })}
        onChange={(event) =>
          update({ ...data, variant: event.target.value as MarkdownCalloutBlockData["variant"] })
        }
      >
        <option value="note">Note</option>
        <option value="tip">Tip</option>
        <option value="warning">Warning</option>
        <option value="caution">Caution</option>
      </select>
      <textarea
        value={data.text}
        rows={2}
        aria-label={intl.formatMessage({ id: "library.editor.callout.text" })}
        onChange={(event) => update({ ...data, text: event.target.value })}
      />
    </div>
  );
}

function ToggleView({
  data,
  update,
}: {
  data: MarkdownToggleBlockData;
  update(next: MarkdownToggleBlockData): void;
}) {
  const { intl } = useQuinIntl();
  return (
    <div className="library-custom-toggle">
      <input
        value={data.summary}
        aria-label={intl.formatMessage({ id: "library.editor.toggle.summary" })}
        onChange={(event) => update({ ...data, summary: event.target.value })}
      />
      <textarea
        value={data.text}
        rows={2}
        aria-label={intl.formatMessage({ id: "library.editor.toggle.text" })}
        onChange={(event) => update({ ...data, text: event.target.value })}
      />
    </div>
  );
}

function ColumnsView({
  data,
  update,
}: {
  data: MarkdownColumnsBlockData;
  update(next: MarkdownColumnsBlockData): void;
}) {
  const { intl } = useQuinIntl();
  const setCount = (count: number) => {
    const next = Array.from({ length: count }, (_, index) => data.columns[index] ?? "");
    update({ ...data, columns: next });
  };
  return (
    <div className="library-custom-columns">
      <label>
        {intl.formatMessage({ id: "library.editor.columns.count" })}
        <select value={data.columns.length} onChange={(event) => setCount(Number(event.target.value))}>
          {[2, 3, 4, 5].map((count) => (
            <option key={count} value={count}>
              {count}
            </option>
          ))}
        </select>
      </label>
      <div className="library-custom-columns-grid" style={{ gridTemplateColumns: `repeat(${data.columns.length}, minmax(0, 1fr))` }}>
        {data.columns.map((column, index) => (
          <textarea
            key={index}
            value={column}
            rows={3}
            aria-label={`${intl.formatMessage({ id: "library.editor.columns.count" })} ${index + 1}`}
            onChange={(event) => {
              const next = [...data.columns];
              next[index] = event.target.value;
              update({ ...data, columns: next });
            }}
          />
        ))}
      </div>
    </div>
  );
}

export function $createMarkdownCustomBlockNode(
  data: MarkdownCustomBlockData,
): MarkdownCustomBlockNode {
  return $applyNodeReplacement(new MarkdownCustomBlockNode(data));
}

export function $isMarkdownCustomBlockNode(
  node: LexicalNode | null | undefined,
): node is MarkdownCustomBlockNode {
  return node instanceof MarkdownCustomBlockNode;
}

export const MARKDOWN_CUSTOM_BLOCK_TRANSFORMER: ElementTransformer = {
  dependencies: [MarkdownCustomBlockNode],
  export: (node) => {
    if (!$isMarkdownCustomBlockNode(node)) return null;
    return serializeCustomBlock(node.getData());
  },
  regExp: CUSTOM_BLOCK_TAG_REGEXP,
  replace: (parentNode, _children, match) => {
    const data = decodeCustomBlockTag(match[1] ?? "");
    if (!data) return;
    parentNode.replace($createMarkdownCustomBlockNode(data));
  },
  type: "element",
};

/** 供菜单层按 kind 快速创建默认数据。 */
export { createDefaultCustomBlock };
