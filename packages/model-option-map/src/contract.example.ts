/**
 * model-option-map 标准调用示例：Model 创建时编译一次，每个请求只绑定本轮冻结的 Option 值。
 *
 * 调用方永远只拿 `contract.ts` 的符号——分词、解析、求值是模块内部顺序，不属于契约。
 */
import {
  compileModelOptionMaps,
  type CompiledModelOptionMaps,
  type JsonObject,
  type ModelOptionMapSpecs,
} from "./contract.js";

/** 真实 provider 配置里的写法：把抽象 Option 映射成厂商请求体的字段。 */
export const exampleModelOptionSpecs: ModelOptionMapSpecs = {
  reasoningLevel: { map: "{'reasoning': {'effort': reasoningLevel}}" },
  maxOutputTokens: { map: "{'max_output_tokens': maxOutputTokens}" },
};

/** 已编译的映射对请求体做一次有序 JSON Merge Patch，返回新对象。 */
export function exampleApplyModelOptions(body: JsonObject): JsonObject {
  const maps: CompiledModelOptionMaps = compileModelOptionMaps(exampleModelOptionSpecs);
  return maps.apply(body, { reasoningLevel: "high", maxOutputTokens: 32_000 });
}
