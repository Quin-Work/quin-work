import { useCallback, useEffect, useState, type RefObject } from "react";
import { $isCodeNode } from "@lexical/code";
import { $isHeadingNode } from "@lexical/rich-text";
import {
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  type LexicalEditor,
  type LexicalNode,
} from "lexical";
import type { MarkdownOutlineItem } from "@/library/preview/viewers/markdownOutlineModel.js";

/** 块左侧 hover 控件位置（相对滚动内容容器）。 */
export interface BlockGutterState {
  key: string;
  top: number;
  kind: "full" | "add";
}

/** 代码块行号槽的位置（相对编辑器内容容器）。 */
export interface MarkdownCodeLineGutter {
  key: string;
  top: number;
  left: number;
  lines: number;
}

/** 找到鼠标所在的最外层块元素（contenteditable 的直接子节点）。 */
function findTopLevelBlock(root: HTMLElement, target: Node): HTMLElement | null {
  let element: HTMLElement | null =
    target instanceof HTMLElement ? target : target.parentElement;
  while (element !== null && element.parentElement !== root) {
    element = element.parentElement;
  }
  return element !== null && element.parentElement === root ? element : null;
}

/** 用 DOM 子节点序号换算出 Lexical 顶层节点 key。 */
function resolveBlockKey(
  editor: LexicalEditor,
  root: HTMLElement,
  block: HTMLElement,
): string | null {
  const index = Array.from(root.children).indexOf(block);
  if (index < 0) return null;
  return editor.getEditorState().read(() => $getRoot().getChildren()[index]?.getKey() ?? null);
}

/** 从 Lexical 状态提取 H1-H6 大纲，并在内容变化时刷新。 */
export function useMarkdownOutline(editor: LexicalEditor | null) {
  const [outline, setOutline] = useState<ReadonlyArray<MarkdownOutlineItem>>([]);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!editor) return;
    const updateOutline = () => {
      setOutline(
        editor.getEditorState().read(() => {
          const items: MarkdownOutlineItem[] = [];
          const visit = (node: LexicalNode) => {
            if ($isHeadingNode(node)) {
              const level = Number(node.getTag().slice(1));
              items.push({ index: items.length, level, text: node.getTextContent() });
              return;
            }
            if ($isElementNode(node)) node.getChildren().forEach(visit);
          };
          $getRoot().getChildren().forEach(visit);
          return items;
        }),
      );
    };
    updateOutline();
    return editor.registerUpdateListener(({ dirtyElements, dirtyLeaves }) => {
      if (dirtyElements.size === 0 && dirtyLeaves.size === 0) return;
      updateOutline();
    });
  }, [editor]);

  // 滚动高亮：判定线取视口顶部 20%，与 WorkBuddy TOC 阅读位置一致。
  useEffect(() => {
    if (!editor) return;
    const root = editor.getRootElement();
    if (!root) return;
    const scroller = root.closest(".library-markdown");
    if (!(scroller instanceof HTMLElement)) return;

    const updateActive = () => {
      const headings = Array.from(
        root.querySelectorAll<HTMLElement>("h1,h2,h3,h4,h5,h6"),
      );
      const scrollerRect = scroller.getBoundingClientRect();
      const probe = scroller.scrollTop + scroller.clientHeight * 0.2;
      let next: number | null = null;
      for (let index = 0; index < headings.length; index += 1) {
        const heading = headings[index]!;
        const top =
          heading.getBoundingClientRect().top - scrollerRect.top + scroller.scrollTop;
        if (top <= probe) next = index;
        else break;
      }
      setActiveIndex(next);
    };

    let frame: number | null = null;
    const schedule = () => {
      if (frame !== null) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        updateActive();
      });
    };

    updateActive();
    scroller.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const unregister = editor.registerUpdateListener(schedule);
    return () => {
      scroller.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      unregister();
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [editor]);

  const scrollToOutlineItem = useCallback(
    (item: MarkdownOutlineItem) => {
      const root = editor?.getRootElement();
      const heading = root?.querySelectorAll<HTMLElement>("h1,h2,h3,h4,h5,h6")[item.index];
      if (!heading) return;
      const scroller = root?.closest(".library-markdown");
      const reveal = () => {
        heading.classList.remove("library-markdown-heading-flash");
        // 强制重排，让连续点击同一标题也能重新播放闪烁。
        void heading.offsetWidth;
        heading.classList.add("library-markdown-heading-flash");
        window.setTimeout(() => {
          heading.classList.remove("library-markdown-heading-flash");
        }, 1500);
      };
      if (scroller instanceof HTMLElement) {
        const hostRect = scroller.getBoundingClientRect();
        const rect = heading.getBoundingClientRect();
        scroller.scrollTo({
          top: scroller.scrollTop + rect.top - hostRect.top - 48,
          behavior: "smooth",
        });
        reveal();
        return;
      }
      heading.scrollIntoView({ block: "start" });
      reveal();
    },
    [editor],
  );

  return { outline, activeIndex, scrollToOutlineItem };
}

/**
 * 代码块行号槽。
 *
 * Lexical 的 `CodeNode` 渲染为单个可编辑 `<code>`，无法直接插入行号 DOM。
 * 这里按模型行数计算一个覆盖在代码块左侧的只读槽位：位置取代码块的实测
 * 矩形，行高与代码块完全一致，从而在不干扰 Lexical reconciler 的前提下
 * 复刻 WorkBuddy 的代码行号。
 */
export function useMarkdownCodeLineGutters(
  editor: LexicalEditor | null,
): ReadonlyArray<MarkdownCodeLineGutter> {
  const [gutters, setGutters] = useState<ReadonlyArray<MarkdownCodeLineGutter>>([]);

  useEffect(() => {
    if (!editor) return;
    let root: HTMLElement | null = null;
    let frame: number | null = null;
    let observer: ResizeObserver | null = null;

    const measure = () => {
      frame = null;
      if (!root) return;
      const content = root.parentElement;
      if (!content) return;
      const containerRect = content.getBoundingClientRect();
      const entries = editor.getEditorState().read(() => {
        const result: Array<{ key: string; lines: number }> = [];
        for (const node of $getRoot().getChildren()) {
          if (!$isCodeNode(node)) continue;
          result.push({
            key: node.getKey(),
            lines: Math.max(1, node.getTextContent().split("\n").length),
          });
        }
        return result;
      });

      const next: MarkdownCodeLineGutter[] = [];
      for (const entry of entries) {
        const element = editor.getElementByKey(entry.key);
        if (!(element instanceof HTMLElement)) continue;
        const rect = element.getBoundingClientRect();
        if (rect.height <= 0) continue;
        next.push({
          key: entry.key,
          top: rect.top - containerRect.top,
          left: rect.left - containerRect.left,
          lines: entry.lines,
        });
      }

      setGutters((previous) => {
        const unchanged =
          previous.length === next.length &&
          previous.every((gutter, index) => {
            const item = next[index];
            return (
              item !== undefined &&
              gutter.key === item.key &&
              gutter.lines === item.lines &&
              Math.abs(gutter.top - item.top) < 0.5 &&
              Math.abs(gutter.left - item.left) < 0.5
            );
          });
        return unchanged ? previous : next;
      });
    };

    const schedule = () => {
      if (frame !== null) return;
      frame = requestAnimationFrame(measure);
    };

    const attach = (nextRoot: HTMLElement | null) => {
      root = nextRoot;
      observer?.disconnect();
      observer = null;
      if (root && typeof ResizeObserver !== "undefined") {
        observer = new ResizeObserver(schedule);
        observer.observe(root);
      }
      schedule();
    };

    attach(editor.getRootElement());
    const unregisterRoot = editor.registerRootListener(attach);
    const unregisterUpdate = editor.registerUpdateListener(({ dirtyElements, dirtyLeaves }) => {
      if (dirtyElements.size === 0 && dirtyLeaves.size === 0) return;
      schedule();
    });
    window.addEventListener("resize", schedule);

    return () => {
      unregisterRoot();
      unregisterUpdate();
      window.removeEventListener("resize", schedule);
      observer?.disconnect();
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [editor]);

  return gutters;
}

/**
 * 块左侧 hover 控件状态。
 *
 * 有内容的块在 hover 时显示「拖拽把手 + 加号」；空块只有获得焦点时显示加号。
 * 位置使用块元素相对滚动内容容器的 offsetTop，随内容滚动自然移动。
 */
export function useMarkdownBlockGutter(
  editor: LexicalEditor | null,
  hostRef: RefObject<HTMLDivElement | null>,
  gutterRef: RefObject<HTMLDivElement | null>,
  /** 块工具条也属于当前 hover 区域，移入工具条时不能把块状态清掉。 */
  toolbarRef?: RefObject<HTMLDivElement | null>,
) {
  const [hoveredBlock, setHoveredBlock] = useState<BlockGutterState | null>(null);
  const [focusedEmptyBlock, setFocusedEmptyBlock] = useState<BlockGutterState | null>(null);

  // 有内容的顶层块：hover 时显示完整控件。
  useEffect(() => {
    if (!editor) return;
    const host = hostRef.current;
    if (!host) return;
    let detach: (() => void) | null = null;

    const attach = (root: HTMLElement | null) => {
      detach?.();
      detach = null;
      if (!root) return;

      const handleMove = (event: MouseEvent) => {
        const target = event.target;
        if (!(target instanceof Node)) return;
        // 鼠标移到图标/块工具条上时保持当前块，不要因为离开正文而闪烁。
        if (gutterRef.current?.contains(target) || toolbarRef?.current?.contains(target)) return;
        const block = findTopLevelBlock(root, target);
        if (!block) {
          setHoveredBlock(null);
          return;
        }
        const hasContent =
          (block.textContent?.trim().length ?? 0) > 0 ||
          block.querySelector("img,hr,video") !== null;
        if (!hasContent) {
          setHoveredBlock(null);
          return;
        }
        const key = resolveBlockKey(editor, root, block);
        if (!key) {
          setHoveredBlock(null);
          return;
        }
        setHoveredBlock({ key, top: block.offsetTop, kind: "full" });
      };
      const handleLeave = () => setHoveredBlock(null);

      root.addEventListener("mousemove", handleMove);
      host.addEventListener("mouseleave", handleLeave);
      detach = () => {
        root.removeEventListener("mousemove", handleMove);
        host.removeEventListener("mouseleave", handleLeave);
      };
    };

    attach(editor.getRootElement());
    const unregisterRoot = editor.registerRootListener(attach);
    return () => {
      unregisterRoot();
      detach?.();
    };
  }, [editor, gutterRef, hostRef, toolbarRef]);

  // 空段落获得焦点：只显示一个「+」。
  useEffect(() => {
    if (!editor) return;
    let focused = false;

    const recompute = () => {
      if (!focused) {
        setFocusedEmptyBlock(null);
        return;
      }
      const key = editor.getEditorState().read(() => {
        const selection = $getSelection();
        if (!$isRangeSelection(selection) || !selection.isCollapsed()) return null;
        const block = selection.anchor.getNode().getTopLevelElement();
        if (!$isElementNode(block) || block.getTextContent().trim().length > 0) return null;
        return block.getKey();
      });
      if (!key) {
        setFocusedEmptyBlock(null);
        return;
      }
      const element = editor.getElementByKey(key);
      if (!(element instanceof HTMLElement)) {
        setFocusedEmptyBlock(null);
        return;
      }
      setFocusedEmptyBlock({ key, top: element.offsetTop, kind: "add" });
    };

    const handleFocusIn = () => {
      focused = true;
      recompute();
    };
    const handleFocusOut = () => {
      focused = false;
      setFocusedEmptyBlock(null);
    };

    document.addEventListener("selectionchange", recompute);
    const unregisterRoot = editor.registerRootListener((root, previousRoot) => {
      previousRoot?.removeEventListener("focusin", handleFocusIn);
      previousRoot?.removeEventListener("focusout", handleFocusOut);
      root?.addEventListener("focusin", handleFocusIn);
      root?.addEventListener("focusout", handleFocusOut);
      // 编辑器已处于聚焦态（例如切换条目后自动聚焦）时也要显示加号。
      focused = root?.contains(document.activeElement) ?? false;
      recompute();
    });
    const unregisterUpdate = editor.registerUpdateListener(({ dirtyElements, dirtyLeaves }) => {
      if (dirtyElements.size === 0 && dirtyLeaves.size === 0) return;
      recompute();
    });
    recompute();

    return () => {
      document.removeEventListener("selectionchange", recompute);
      unregisterRoot();
      unregisterUpdate();
    };
  }, [editor]);

  return { hoveredBlock, focusedEmptyBlock };
}
