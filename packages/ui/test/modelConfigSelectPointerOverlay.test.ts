import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("model config select pointer overlay", () => {
  it("keeps the upstream transparent pointer layer while the composer menu is open", () => {
    const source = readFileSync(
      resolve(process.cwd(), "packages/ui/src/ModelConfigSelect.tsx"),
      "utf8",
    );
    // 对齐上游 v3.16.2：合并菜单打开时渲染 z-19 透明指针层，收口 webview/底层指针；
    // 调档不闪由 useModelSelectionView 的 retainedCatalog 保证，不应再需要本地 dismiss guard。
    expect(source).toContain("DropdownMenuPortal");
    expect(source).toContain("z-[19] pointer-events-auto");
    expect(source).not.toContain("handleMenuInteractOutside");
  });
});
