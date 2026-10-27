import { describe, expect, it } from "vitest";
import {
  ModelOptionMapError,
  RestrictedCelError,
  compileModelOptionMap,
  compileModelOptionMaps,
  type ModelOptionValues,
} from "./contract.js";
import { exampleApplyModelOptions } from "./contract.example.js";

/**
 * model-option-map 契约：纯函数、零 IO。
 * 断言钉住"请求体怎么被改写"与"什么情况下必须拒绝"，而不是分词/解析的内部细节。
 */

describe("model-option-map contract", () => {
  it("applies reasoning before max output without mutating the request body", () => {
    const body = Object.freeze({ model: "example" });
    expect(exampleApplyModelOptions(body)).toEqual({
      model: "example",
      reasoning: { effort: "high" },
      max_output_tokens: 32_000,
    });
    expect(body).toEqual({ model: "example" });
  });

  it("fails closed when the reasoning map has no effective value", () => {
    const maps = compileModelOptionMaps({
      reasoningLevel: { map: "{'reasoning_effort': reasoningLevel}" },
      maxOutputTokens: { map: "{'max_completion_tokens': maxOutputTokens}" },
    });
    expect(() => maps.apply({}, { maxOutputTokens: 1024 } as unknown as ModelOptionValues)).toThrow(
      "reasoningLevel requires an effective value",
    );
  });

  it("rejects two option maps writing the same JSON path", () => {
    const maps = compileModelOptionMaps({
      reasoningLevel: { map: "{'max_tokens': 1}" },
      maxOutputTokens: { map: "{'max_tokens': maxOutputTokens}" },
    });
    expect(() => maps.apply({}, { reasoningLevel: "high", maxOutputTokens: 1024 })).toThrow(
      ModelOptionMapError,
    );
  });

  it("rejects a map whose expression can never produce a JSON object", () => {
    expect(() => compileModelOptionMap("reasoningLevel + '-suffix'", "reasoningLevel")).toThrow(
      RestrictedCelError,
    );
    expect(() => compileModelOptionMap("   ", "maxOutputTokens")).toThrow(RestrictedCelError);
  });
});
