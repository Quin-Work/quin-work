// @vitest-environment jsdom
import { createElement, type ReactNode } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ServiceProvider } from "@/hooks/useServices.js";
import { ConversationUserInputContent } from "@/v4/ConversationUserInputContent.js";

vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({
    intl: {
      formatMessage: ({ id }: { id: string }) => id,
    },
  }),
}));

const IMAGE_PREVIEW_CONTEXT = {
  workspacePath: "/workspace",
  workspaceIdentity: "local:/workspace",
};

function renderInServices(node: ReactNode, services: Record<string, unknown> | null) {
  return render(
    services
      ? createElement(ServiceProvider, { services: services as never }, node)
      : createElement("div", null, node),
  );
}

function createFileService() {
  return {
    readMediaPreview: vi.fn(async () => ({
      mediaType: "image/png",
      dataBase64: "AAAA",
    })),
  };
}

// 预览对话框挂载后会用 ResizeObserver 观察画布；jsdom 不提供，测试里给最小桩。
class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as never;

/**
 * ConversationImageFileMention：用户消息里的图片引用可点开原图预览。
 * 之前组件缺失，`image-preview-editor/module.ts` 里的 public entrypoint 是悬空引用，
 * 消息层只能显示成普通文件 chip。
 */
describe("ConversationUserInputContent 图片引用", () => {
  afterEach(cleanup);

  it("非图片文件引用不渲染预览按钮", () => {
    renderInServices(
      createElement(ConversationUserInputContent, {
        text: "查看 [notes.txt](./notes.txt)",
        imagePreviewContext: IMAGE_PREVIEW_CONTEXT,
      }),
      { fileService: createFileService() },
    );

    expect(document.querySelector("[data-image-file-mention]")).toBeNull();
    expect(screen.getByText("notes.txt")).toBeTruthy();
  });

  it("图片引用按当前 workspace 读原图后打开预览", async () => {
    const fileService = createFileService();
    renderInServices(
      createElement(ConversationUserInputContent, {
        text: "看这张 [shot.png](./shot.png)",
        imagePreviewContext: IMAGE_PREVIEW_CONTEXT,
      }),
      { fileService },
    );

    const button = await screen.findByRole("button");
    expect(button.getAttribute("data-image-file-mention")).toBe("");
    expect(button.getAttribute("aria-label")).toBe("chat.attachments.preview.open: shot.png");

    fireEvent.click(button);
    await waitFor(() => expect(fileService.readMediaPreview).toHaveBeenCalledTimes(1));
    expect(fileService.readMediaPreview).toHaveBeenCalledWith({ path: "/workspace/shot.png" });
    // 预览对话框按读取结果打开；src 走 data URL，绝不直接用文件系统路径。
    await waitFor(() => expect(screen.getByRole("dialog")).toBeTruthy());
  });

  it("没有服务时图片引用退化为普通文本，不抛错也不出现按钮", () => {
    renderInServices(
      createElement(ConversationUserInputContent, {
        text: "看这张 [shot.png](./shot.png)",
        imagePreviewContext: IMAGE_PREVIEW_CONTEXT,
      }),
      null,
    );

    expect(document.querySelector("[data-image-file-mention]")).toBeNull();
    expect(screen.getByText("shot.png")).toBeTruthy();
  });
});
