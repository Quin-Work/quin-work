import { nudgeSelection } from "./selection.js";
import { isVisible } from "./visibility.js";
import type { BoardEditor } from "./Editor.js";
import type { BoardToolId } from "./tools.js";

/** 方向键的步长（页面单位）：一步 1，按 Shift 一步 10——多数设计工具的默认。 */
const NUDGE_STEPS: Readonly<Record<string, number>> = {
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -1,
};

export function attachKeyboardHandlers(editor: BoardEditor): void {
    const container = editor.container;
    const onKeyDown = (event: KeyboardEvent): void => keyDown(editor, event);
    const onKeyUp = (event: KeyboardEvent): void => {
      if (event.key === " ") {
        editor.spaceHeld = false;
      }
    };
    container.addEventListener("keydown", onKeyDown);
    container.addEventListener("keyup", onKeyUp);
    editor.bound.push({
      remove: () => {
        container.removeEventListener("keydown", onKeyDown);
        container.removeEventListener("keyup", onKeyUp);
      },
    });
  }


export function keyDown(editor: BoardEditor, event: KeyboardEvent): void {
    if (event.key === " ") {
      editor.spaceHeld = true;
      return;
    }
    const meta = event.ctrlKey || event.metaKey;
    if (meta && event.key.toLowerCase() === "z") {
      event.preventDefault();
      if (event.shiftKey) editor.store.redo();
      else editor.store.undo();
      return;
    }
    if (meta && event.key.toLowerCase() === "a") {
      event.preventDefault();
      // 全选：看得见的都要（含产物卡片），藏起来的不选——否则选中框会画在一个看不见的框上。
      editor.setSelection(
        editor.store
          .all()
          .filter((record) => isVisible(record))
          .map((record) => record.id),
      );
      return;
    }
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      editor.deleteSelection();
      return;
    }
    // 方向键微调（FR-20.32）：一步 1 个页面单位，按 Shift 一步 10 个（多数设计工具的默认）。
    const nudge = NUDGE_STEPS[event.key];
    if (nudge !== undefined && !meta) {
      event.preventDefault();
      const step = event.shiftKey ? nudge * 10 : nudge;
      const axis = event.key === "ArrowUp" || event.key === "ArrowDown" ? "y" : "x";
      nudgeSelection(editor.store, [...editor.selection], axis === "x" ? step : 0, axis === "y" ? step : 0);
      editor.requestRender();
      return;
    }
    if (!meta) {
      const toolBySingleKey: Record<string, BoardToolId> = {
        v: "select",
        h: "hand",
        d: "draw",
        e: "eraser",
        a: "arrow",
        l: "line",
        g: "geo",
        t: "text",
        n: "note",
      };
      const tool = toolBySingleKey[event.key.toLowerCase()];
      if (tool !== undefined) editor.setTool(tool);
    }
  }
