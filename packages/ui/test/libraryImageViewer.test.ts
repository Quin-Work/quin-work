// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { ImageViewer } from "@/library/preview/viewers/ImageViewer.js";

afterEach(cleanup);

function renderViewer(url: string, fileName = "a.png") {
  return render(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(ImageViewer, { url, fileName }),
    ),
  );
}

describe("ImageViewer", () => {
  it("渲染图片并在点击放大后更新百分比", () => {
    renderViewer("data:image/png;base64,iVBORw0KGgo=");

    expect(screen.getByRole("img", { name: "a.png" })).toBeTruthy();
    expect(screen.getByText("100%")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "放大" }));
    expect(screen.getByText("110%")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "缩小" }));
    expect(screen.getByText("100%")).toBeTruthy();
  });

  it("提供旋转与镜像按钮", () => {
    renderViewer("data:image/png;base64,iVBORw0KGgo=");

    expect(screen.getByRole("button", { name: "向左旋转" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "向右旋转" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "水平镜像" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "垂直镜像" })).toBeTruthy();
  });

  it("空 URL 时渲染兜底提示而不是空 img", () => {
    const { container } = renderViewer("");

    expect(screen.getByText("该格式暂不支持内置预览。")).toBeTruthy();
    expect(container.querySelector("img")).toBeNull();
  });
});
