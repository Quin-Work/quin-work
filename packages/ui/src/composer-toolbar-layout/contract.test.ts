import { describe, expect, it, vi } from "vitest";
import type { ComposerToolbarLayoutContract } from "@/composer-toolbar-layout/contract.js";
import { exampleComposerToolbarLayout } from "@/composer-toolbar-layout/contract.example.js";
import { fitComposerToolbar } from "@/prompt-editor/useComposerToolbarFit.js";

/**
 * 契约测试：本模块只登记既有布局入口，不得自持尺寸状态或第二套观察器。
 * 断言的是「转发关系」，布局档位本身由浏览器/桌面验收覆盖（见 CONTRACT.md）。
 */
describe("composer-toolbar-layout 契约", () => {
  it("例子只把 root 交给契约里的 fit", () => {
    const fit = vi.fn();
    const root = {} as HTMLElement;

    exampleComposerToolbarLayout({ fit }, root);

    expect(fit).toHaveBeenCalledTimes(1);
    expect(fit).toHaveBeenCalledWith(root);
  });

  it("真实布局函数满足契约签名", () => {
    const contract: ComposerToolbarLayoutContract = { fit: fitComposerToolbar };

    expect(contract.fit).toBe(fitComposerToolbar);
  });
});
