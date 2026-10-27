import { genUiStateTargetSchema } from "@quin/shared/gen-ui";
import { describe, expect, it } from "vitest";
import { IGenUiService } from "./contract.js";
import { exampleGenUiPrepare } from "./contract.example.js";
import { genUiServiceModule } from "./module.js";

/** 文档里登记的示例参数，同时充当协议边界的合法样本。 */
function exampleTarget(): Record<string, unknown> {
  const {
    html: _html,
    ownerWebContentsId: _owner,
    instanceKey: _key,
    ...target
  } = exampleGenUiPrepare;
  return target;
}

/**
 * gen-ui-service 契约：频道名是双端约定的线协议，目标字段是宿主与执行端共享的边界。
 * 这两件事一旦漂移，desktop 与 executor Host 会各自"看起来正常"却对不上。
 */

describe("gen-ui-service contract", () => {
  it("exposes exactly one stable RPC channel name", () => {
    expect(IGenUiService).toEqual({ channelName: "gen-ui" });
    expect(Object.keys(IGenUiService)).toEqual(["channelName"]);
    expect(genUiServiceModule.id).toBe("gen-ui-service");
  });

  it("accepts the documented prepare params at the protocol boundary", () => {
    const target = exampleTarget();
    expect(genUiStateTargetSchema.parse(target)).toEqual(target);
    expect(exampleGenUiPrepare.html.length).toBeGreaterThan(0);
    expect(exampleGenUiPrepare.ownerWebContentsId).toBeGreaterThan(0);
    expect(exampleGenUiPrepare.instanceKey.length).toBeGreaterThan(0);
  });

  it("rejects targets that leave the output root or are not generated html", () => {
    const target = exampleTarget();
    for (const path of [
      "/workspace/../secret.html",
      "relative/chart.html",
      "/workspace/chart.txt",
      "/workspace/Chart.html",
    ]) {
      expect(genUiStateTargetSchema.safeParse({ ...target, path }).success).toBe(false);
    }
    expect(genUiStateTargetSchema.safeParse({ ...target, sessionId: "" }).success).toBe(false);
  });
});
