import assert from "node:assert/strict";
import test from "node:test";
import { hasCodingPlanUpgradePath } from "../src/settings/CodingPlanUpgradeDialogProvider.js";

/**
 * 购买通路的可见性判据（D3「购买面板随官方商业集成移除」的界面侧收敛）。
 *
 * 之前的形态是"按钮在、点了没反应"——no-op 只解决了崩，没解决"看起来是坏的"。
 * 现在判据收成一个函数：**Provider 挂着才有购买入口**。这条必须钉住，因为它决定了
 * 设置页 / 工具栏 / 自动化 / 配额横幅里所有"升级"入口的生死；
 * 反过来，Provider 回来时入口要能自动恢复，不需要在各处再改一遍（所以判据不能写死 false）。
 */

test("没有 Provider：没有购买通路（所有购买入口据此整块不渲染）", () => {
  assert.equal(hasCodingPlanUpgradePath(null), false);
});

test("Provider 挂着：有购买通路（入口自动恢复，不是写死关闭）", () => {
  assert.equal(
    hasCodingPlanUpgradePath({
      inventory: { entryPlanList: [], status: "idle" } as never,
      openCodingPlanUpgrade: () => true,
    }),
    true,
  );
});
