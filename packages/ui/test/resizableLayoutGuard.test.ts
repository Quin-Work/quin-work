/**
 * 布局持久化的退化值守卫（resizable.tsx 的读写两侧共用）。
 *
 * 为什么必须守：`react-resizable-panels` 会把持久化布局原样还原。组宽极窄的那一帧，
 * 多个 collapsible 面板可能被一起折叠成全 0——这个值一旦写进 localStorage，之后每次挂载
 * 都还原成"所有面板 0 宽"，界面黑屏且没有自愈路径。
 */

import { describe, expect, it } from "vitest";
import type { Layout } from "react-resizable-panels";
import { isUsableLayout } from "@/components/ui/resizableLayout.js";

const layout = (sizes: Record<string, number>): Layout => sizes as Layout;

describe("isUsableLayout", () => {
  it("accepts a normal split", () => {
    expect(isUsableLayout(layout({ conversation: 60, side: 40 }))).toBe(true);
  });

  it("accepts the full-screen split (0 / 100)", () => {
    // 全屏不是退化布局：总和仍是 100，外层靠 persistLayout=false 而不是靠这里拦。
    expect(isUsableLayout(layout({ conversation: 0, side: 100 }))).toBe(true);
  });

  it("accepts three panels whose sizes only add up after rounding", () => {
    expect(isUsableLayout(layout({ a: 33.3, b: 33.3, c: 33.4 }))).toBe(true);
  });

  it("rejects the all-collapsed layout", () => {
    expect(isUsableLayout(layout({ conversation: 0, side: 0 }))).toBe(false);
  });

  it("rejects a total that is not 100", () => {
    expect(isUsableLayout(layout({ conversation: 20, side: 40 }))).toBe(false);
    expect(isUsableLayout(layout({ conversation: 60, side: 60 }))).toBe(false);
  });

  it("rejects missing, empty and non-finite layouts", () => {
    expect(isUsableLayout(undefined)).toBe(false);
    expect(isUsableLayout(layout({}))).toBe(false);
    expect(isUsableLayout(layout({ conversation: Number.NaN, side: 100 }))).toBe(false);
    expect(isUsableLayout(layout({ conversation: Number.POSITIVE_INFINITY, side: 0 }))).toBe(false);
  });
});
