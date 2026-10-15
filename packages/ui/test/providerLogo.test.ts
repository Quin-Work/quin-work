// @vitest-environment jsdom

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import bigModelLogo from "@/assets/provider-icons/logo-bigmodel.svg";
import openrouterDark from "@/assets/provider-icons/model-provider-openrouter-dark.svg";
import openrouterLight from "@/assets/provider-icons/model-provider-openrouter-light.svg";
import {
  ProviderLogo,
  resolveBuiltinProviderLogoAsset,
} from "@/settings/model-provider-section/ProviderLogo.js";

describe("ProviderLogo", () => {
  it.each(["light", "dark"] as const)("Z.AI 在 %s 主题都能解析到图标", (theme) => {
    expect(resolveBuiltinProviderLogoAsset({ type: "builtin", key: "zai" }, theme)).not.toBeNull();
  });

  it("LobeHub 单色组件跟随 currentColor，深浅主题共用同一个组件", () => {
    expect(resolveBuiltinProviderLogoAsset({ type: "builtin", key: "zai" }, "dark")).toBe(
      resolveBuiltinProviderLogoAsset({ type: "builtin", key: "zai" }, "light"),
    );
  });

  it("Z.AI 渲染 SVG 品牌图标，并保留调用方给的大小与装饰语义", () => {
    const { container } = render(
      createElement(ProviderLogo, {
        logo: { type: "builtin", key: "zai" },
        className: "size-5",
      }),
    );
    const icon = container.querySelector("svg")!;
    expect(icon.classList.contains("size-5")).toBe(true);
    expect(icon.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector("img")).toBeNull();
  });

  it.each(["openrouter", "opencode"])("聚合供应商 %s 在深浅主题下都能解析到图标", (key) => {
    expect(resolveBuiltinProviderLogoAsset({ type: "builtin", key }, "light")).not.toBeNull();
    expect(resolveBuiltinProviderLogoAsset({ type: "builtin", key }, "dark")).not.toBeNull();
  });

  it("OpenRouter 保留官方深浅两套素材，opencode 已改用 LobeHub 单色图标", () => {
    const openrouterLightIcon = resolveBuiltinProviderLogoAsset(
      { type: "builtin", key: "openrouter" },
      "light",
    )!;
    const openrouterDarkIcon = resolveBuiltinProviderLogoAsset(
      { type: "builtin", key: "openrouter" },
      "dark",
    )!;
    expect(openrouterLightIcon).not.toBe(openrouterDarkIcon);

    const light = render(createElement(openrouterLightIcon, { className: "size-5" }));
    expect(light.container.querySelector("img")!.getAttribute("src")).toBe(openrouterLight);
    const dark = render(createElement(openrouterDarkIcon, { className: "size-5" }));
    expect(dark.container.querySelector("img")!.getAttribute("src")).toBe(openrouterDark);

    // opencode 走 LobeHub，组件本身不区分主题。
    expect(resolveBuiltinProviderLogoAsset({ type: "builtin", key: "opencode" }, "dark")).toBe(
      resolveBuiltinProviderLogoAsset({ type: "builtin", key: "opencode" }, "light"),
    );
  });

  it("解析已知资源，并让未知或缺失 key 回退通用图标", () => {
    expect(resolveBuiltinProviderLogoAsset({ type: "builtin", key: "deepseek" }, "light")).toBe(
      resolveBuiltinProviderLogoAsset({ type: "builtin", key: "deepseek" }, "dark"),
    );
    expect(resolveBuiltinProviderLogoAsset({ type: "builtin", key: "future-brand" }, "light")).toBe(
      null,
    );
    expect(resolveBuiltinProviderLogoAsset(undefined, "light")).toBe(null);

    const known = renderToStaticMarkup(
      createElement(ProviderLogo, {
        logo: { type: "builtin", key: "deepseek" },
        className: "size-5",
      }),
    );
    const unknown = renderToStaticMarkup(
      createElement(ProviderLogo, {
        logo: { type: "builtin", key: "future-brand" },
        className: "size-5",
      }),
    );
    expect(known).toContain("<svg");
    expect(unknown).toContain("lucide-package");
  });

  it("LobeHub 没有对应品牌的供应商仍使用打包素材", () => {
    const resolved = resolveBuiltinProviderLogoAsset({ type: "builtin", key: "bigmodel" }, "light")!;
    const { container } = render(createElement(resolved, { className: "size-5" }));
    expect(container.querySelector("img")!.getAttribute("src")).toBe(bigModelLogo);
  });

  it("打包素材加载失败时回退通用图标", () => {
    const { container } = render(
      createElement(ProviderLogo, {
        logo: { type: "builtin", key: "start-plan" },
        className: "size-5",
      }),
    );
    const image = container.querySelector("img");
    expect(image).not.toBeNull();

    fireEvent.error(image!);

    expect(container.querySelector(".lucide-package")).not.toBeNull();
  });
});
