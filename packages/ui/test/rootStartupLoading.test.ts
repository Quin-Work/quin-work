import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RootStartupLoading, QuinStartupLogoBadge } from "@/root/RootStartupLoading.js";

describe("RootStartupLoading", () => {
  it("引导使用静态品牌图标时保留外观但不渲染呼吸动画", () => {
    const html = renderToStaticMarkup(createElement(QuinStartupLogoBadge, { animated: false }));
    // 品牌图标已从内联渐变 SVG 演进为打包的应用图标 PNG。
    expect(html).toContain("<img");
    expect(html).toContain("size-24");
    expect(html).not.toContain("animate-[quin-brand-pulse");
  });
  it("启动阻塞态使用整体呼吸的 Quin Work 品牌图标而不是可见 loading 文案", () => {
    const html = renderToStaticMarkup(createElement(RootStartupLoading, { label: "加载中..." }));

    expect(html).toContain('data-testid="root-startup-loading"');
    expect(html).toContain('aria-label="加载中..."');
    expect(html).toContain("<img");
    expect(html).toContain("motion-safe:animate-[quin-brand-pulse_1.5s_ease-in-out_infinite]");
    expect(html).toContain("bg-background");
    expect(html).not.toContain(">加载中...<");
  });
});
