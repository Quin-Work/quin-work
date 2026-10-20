// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import {
  imageFileBase64,
  insertMarkdownImageFromFile,
  resolvePastedImageName,
  type MarkdownImageInsertView,
} from "@/library/preview/viewers/markdownImagePaste.js";

/**
 * Markdown 图片粘贴完整链路：
 * 剪贴板 File → base64 → writeAsset 落盘 → 编辑器插入 `![name](assets/...)`。
 *
 * 用假 view 记录 dispatch/focus，避免为纯逻辑测试引入真实编辑器渲染。
 */
function createFakeView(from = 3, to = 5) {
  const dispatch = vi.fn();
  const focus = vi.fn();
  const view: MarkdownImageInsertView = {
    state: { selection: { main: { from, to } } },
    dispatch,
    focus,
  };
  return { view, dispatch, focus };
}

function createImageFile(
  bytes: readonly number[],
  name: string,
  type: string,
): File {
  return new File([new Uint8Array(bytes)], name, { type });
}

describe("insertMarkdownImageFromFile", () => {
  it("写入附件成功后把 assets 图片语法插入编辑器并聚焦", async () => {
    const { view, dispatch, focus } = createFakeView();
    const writeAsset = vi.fn(async () => "assets/pasted.png");
    const file = createImageFile([65, 66, 67], "pasted.png", "image/png");

    await expect(
      insertMarkdownImageFromFile({ file, view, writeAsset }),
    ).resolves.toBe(true);

    expect(writeAsset).toHaveBeenCalledOnce();
    expect(writeAsset).toHaveBeenCalledWith("QUJD", "pasted.png");

    const snippet = "![pasted.png](assets/pasted.png)";
    expect(dispatch).toHaveBeenCalledOnce();
    expect(dispatch).toHaveBeenCalledWith({
      changes: { from: 3, to: 5, insert: snippet },
      selection: { anchor: 3 + snippet.length },
    });
    expect(focus).toHaveBeenCalledOnce();
  });

  it("writeAsset 返回 null 时不插入任何内容", async () => {
    const { view, dispatch, focus } = createFakeView();
    const file = createImageFile([1], "shot.png", "image/png");

    await expect(
      insertMarkdownImageFromFile({
        file,
        view,
        writeAsset: async () => null,
      }),
    ).resolves.toBe(false);

    expect(dispatch).not.toHaveBeenCalled();
    expect(focus).not.toHaveBeenCalled();
  });

  it("writeAsset 抛错时吞掉异常并保持编辑器原样", async () => {
    const { view, dispatch, focus } = createFakeView();
    const file = createImageFile([1], "shot.png", "image/png");

    await expect(
      insertMarkdownImageFromFile({
        file,
        view,
        writeAsset: async () => {
          throw new Error("disk full");
        },
      }),
    ).resolves.toBe(false);

    expect(dispatch).not.toHaveBeenCalled();
    expect(focus).not.toHaveBeenCalled();
  });
});

describe("图片文件 base64 与文件名归一", () => {
  it("把文件字节编码为不含前缀的 base64", async () => {
    const file = createImageFile([65, 66, 67], "a.png", "image/png");
    expect(await imageFileBase64(file)).toBe("QUJD");
  });

  it("无文件名时按 MIME 生成 pasted-image.<ext>", () => {
    expect(resolvePastedImageName(createImageFile([1], "", "image/png"))).toBe(
      "pasted-image.png",
    );
    expect(resolvePastedImageName(createImageFile([1], "", "image/jpeg"))).toBe(
      "pasted-image.jpg",
    );
    expect(resolvePastedImageName(createImageFile([1], "", "image/svg+xml"))).toBe(
      "pasted-image.svg",
    );
  });

  it("文件名缺少扩展名时按 MIME 补全", () => {
    expect(resolvePastedImageName(createImageFile([1], "截图", "image/jpeg"))).toBe(
      "截图.jpg",
    );
    expect(resolvePastedImageName(createImageFile([1], "clipboard", "image/webp"))).toBe(
      "clipboard.webp",
    );
  });

  it("已有扩展名时保留原文件名（大小写与 MIME 不一致也不改写）", () => {
    expect(
      resolvePastedImageName(createImageFile([1], "custom.WEBP", "image/png")),
    ).toBe("custom.WEBP");
    expect(resolvePastedImageName(createImageFile([1], "a.gif", "image/gif"))).toBe(
      "a.gif",
    );
  });
});
