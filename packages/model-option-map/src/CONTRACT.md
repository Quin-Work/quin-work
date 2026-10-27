# model-option-map

把"模型抽象 Option"（`reasoningLevel` / `maxOutputTokens`）映射成厂商请求体字段的**纯函数库**
（PRD-Quin-Work.md FR-12.5 / 12.12）。零仓库内依赖、零 IO、零单例状态。

## 公开入口

跨模块只从 `packages/model-option-map/src/contract.ts` 进入（包级入口 `index.ts` 服务既有调用方）：

- `compileModelOptionMaps(specs)`：Model 创建时编译一次，返回可复用的 `apply(body, values)`；
- `compileModelOptionMap(source, optionName)`：编译单个 option map（结果为 JSON 对象）；
- `compileRestrictedCel(source, optionName)`：编译受限 CEL 表达式（结果为任意 JSON 值）；
- `applyOrderedJsonMergePatches(body, patches)` / `NamedJsonMergePatch`：有序 JSON Merge Patch（RFC 7396）；
- `tokenizeRestrictedCel`：分词结果（调试/诊断用）；
- 类型与错误：`JsonObject`、`JsonValue`、`ModelOptionValues`、`ModelOptionMapSpecs`、
  `RestrictedCelError`、`ModelOptionMapError`。

## 最小示例

```ts
const maps = compileModelOptionMaps({
  reasoningLevel: { map: "{'reasoning': {'effort': reasoningLevel}}" },
  maxOutputTokens: { map: "{'max_output_tokens': maxOutputTokens}" },
});

maps.apply({ model: "example" }, { reasoningLevel: "high", maxOutputTokens: 32_000 });
// { model: "example", reasoning: { effort: "high" }, max_output_tokens: 32000 }
```

完整可编译版本见 `contract.example.ts`。

## 关键不变量

- **不改写入参**：`apply` / `applyOrderedJsonMergePatches` 克隆后返回新对象，调用方的请求体保持不变。
- **有序且冲突即拒绝**：reasoning 先于 max output；两个 map 写到同一 JSON 路径（含父子路径重叠）时抛
  `ModelOptionMapError`，不静默覆盖。
- **没有有效值就失败**：`reasoningLevel` 缺失时抛 `ModelOptionMapError`，不允许把请求体原样发出去。
- **映射必须产出对象**：`compileModelOptionMap` 在编译期拒绝不可能返回 JSON 对象的表达式（如 `x + '-suffix'`）。
- **缓存不共享执行状态**：相同表达式 + 相同变量名返回同一个冻结 program；`evaluate` 每次只读输入。
- **CEL 是受限子集**：只支持字面量、对象/数组、一元/二元运算、三元与短路；数值结果必须 JSON-safe。

## 边界

- 不读配置、不访问网络、不决定"哪个 Option 生效"——那是 `provider` / `provider-node` 的职责。
- 不解析厂商私有语法；厂商差异全部写进 map 字符串。
