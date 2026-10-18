import { describe, expect, it } from "vitest";
import { BUILTIN_MODEL_PROVIDER_IDS } from "@quin/shared";
import { resolveCodingPlanUpgradeProductsProviderId } from "@/settings/model-provider-section/codingPlanPricingCards.js";
import {
  formatCodingPlanAmount,
  normalizeCodingPlanCardCopyItems,
} from "@/settings/model-provider-section/codingPlanProductPresentation.js";

// 原生购买面板（CodingPlanPurchasePanel / CodingPlanProductCards）已下线，购买流程改为
// webview 弹窗。原文件里针对纯数据层（useCodingPlanProducts 的 ForTest 加载/缓存钩子、
// normalizeErrorMessage、失败快照回退）的用例随那套实现一并删除；这里只保留仍针对活代码
// 的用例：价格格式化、远端卡片文案清洗、升级时选哪个 provider 的商品。

describe("CodingPlanProductCards", () => {
  it("formats coding plan prices by locale and currency", () => {
    expect(formatCodingPlanAmount(48.6, "USD", "en-US")).toBe("US$48.60");
    expect(formatCodingPlanAmount(48.6, "USD", "zh-CN")).toBe("$48.60 美元");
    expect(formatCodingPlanAmount(132.3, "CNY", "en-US")).toBe("CN¥132.30");
    expect(formatCodingPlanAmount(132.3, "CNY", "zh-CN")).toBe("¥132.30 人民币");
  });
});

describe("Z.ai Start products", () => {
  it("ignores malformed remote card copy items", () => {
    expect(
      normalizeCodingPlanCardCopyItems([
        null,
        42,
        {},
        { tooltip: "missing text" },
        " valid ",
        { text: " remote ", tooltip: " detail " },
      ]),
    ).toEqual([{ text: "valid" }, { text: "remote", tooltip: "detail" }]);
  });

  it("uses the Z.ai Coding Plan product source when Start Plan upgrades", () => {
    expect(
      resolveCodingPlanUpgradeProductsProviderId(BUILTIN_MODEL_PROVIDER_IDS.zaiStartPlan),
    ).toBe(BUILTIN_MODEL_PROVIDER_IDS.zaiIndividualCodingPlan);
    expect(
      resolveCodingPlanUpgradeProductsProviderId(
        BUILTIN_MODEL_PROVIDER_IDS.zaiIndividualCodingPlan,
      ),
    ).toBe(BUILTIN_MODEL_PROVIDER_IDS.zaiIndividualCodingPlan);
    expect(
      resolveCodingPlanUpgradeProductsProviderId(
        BUILTIN_MODEL_PROVIDER_IDS.bigmodelIndividualCodingPlan,
      ),
    ).toBe(BUILTIN_MODEL_PROVIDER_IDS.bigmodelIndividualCodingPlan);
    expect(
      resolveCodingPlanUpgradeProductsProviderId(BUILTIN_MODEL_PROVIDER_IDS.bigmodelStartPlan),
    ).toBe(BUILTIN_MODEL_PROVIDER_IDS.bigmodelIndividualCodingPlan);
  });
});
