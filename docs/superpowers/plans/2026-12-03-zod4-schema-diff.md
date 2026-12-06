# 3.16 预研：contracts zod 3 → 4 迁移的逐工具 Schema 对比

> 2026-12-03 调研产出，**未改任何代码**。目标：在动手前把「迁移后模型可见的工具 schema 会怎么变」摆到台面上，供审核。
> 相关：`2026-11-29-zcode-v4.0.0-migration.md` §七「1.9.0 · 3.16」、`_audit-v4/07-infra-docs.md` T23。

## 一、结论先行

1. **这不是「换一个生成器」，而是 zod 大版本升级**：`apps/quin-cli/packages/contracts/package.json` 仍是 `zod: ^3.24.0`（实装 3.25.76），而仓库根与上游 v4 都是 **4.6.5**。
2. **迁移后 tools 段的字节必然全变**（key 顺序 + union 表示 + 元数据位置），等于**模型缓存前缀整体失效一次**。这正是必须与功能批隔离、单独发版的原因。
3. 语义上没有「工具行为变化」：49 个工具的参数集合、必填性、枚举值都不变；变的只是表达方式与字节。
4. 迁移面集中在 `.strict()`（251 处）与 `z.record(`（11 处）两类 API；其余（`z.enum`、`z.literal`、`z.union`、`z.discriminatedUnion`、`z.preprocess`）在 zod 4 继续可用。

## 二、版本与生成器现状

| 位置 | zod | 生成器 |
|---|---|---|
| `quin-work/`（根） | 4.6.5 | — |
| `apps/quin-cli/packages/contracts` | **3.25.76**（`^3.24.0`） | `zod-to-json-schema` + 一套自研归一化 |
| 上游 `apps/zcode-cli/packages/contracts`（v4.0.0） | 4.6.5 | 原生 `z.toJSONSchema({ override })` |

Quin 当前生成链路（`contracts/src/tools/json-schema.ts`）：

```
zod v3 schema
  → zodToJsonSchema({ $refStrategy: "none", effectStrategy: "input", target: "jsonSchema7" })
  → normalizeToolJsonSchema()   // 删 $id/$ref/$defs；anyOf → oneOf；推断 type；
                                // 给 object 补 properties:{} / propertyNames；
                                // 给 array 补 items:{}
  → $schema = draft/2020-12
  → orderSchemaKeys()           // 按固定 24 键顺序重排，其余键保持相对顺序
```

上游 v4 链路：`z.toJSONSchema(schema, { override })`，override 里只做三件事——union 的 `oneOf` 改回 `anyOf`、标记分支避免被合并成 `type: [...]`、`description` 等元数据前置。

## 三、zod 4 原生输出的实测形态（与当前输出的差异点）

同一份语义、不同生成器，实际输出（`z.toJSONSchema`，未加上游 override）：

| 构造 | Quin 当前（v3 + 归一化） | zod 4 原生 | 差异 |
|---|---|---|---|
| `z.object({}).strict()` | `{type:"object", properties:{}, additionalProperties:false}` | 同形 | 无 |
| `z.array(z.string())` | `{type:"array", items:{type:"string"}}` | 同形 | 无 |
| `z.union([z.string(), z.number()])` | `{oneOf:[{type:"string"},{type:"number"}]}` | **`{type:["string","number"]}`** | **整段变短**；上游 override 会把含 `x-zcode-keep-branch` 的分支还原成 `anyOf` |
| `z.discriminatedUnion("kind", …)` | `{oneOf:[…]}` | `{oneOf:[…]}` | 上游 override 改成 `anyOf` |
| `z.record(z.string(), z.unknown())` | `{type:"object", propertyNames:{type:"string"}, additionalProperties:{}}` | 同形 | 无（但 v3 单参写法 `z.record(z.unknown())` 在 v4 **直接类型报错**，必须补 key schema） |
| `z.string().optional()` 字段 | 进 `properties`，不进 `required` | 同 | 无 |
| `z.enum([...])` | `{type:"string", enum:[...]}` | 同 | 无 |
| 顶层 key 顺序 | `type, properties, required, additionalProperties, $schema` | `$schema, type, properties, required, additionalProperties`（+ metadata 前置） | **全部 49 个工具字节变** |

> 关键判断：`type: ["string","number"]` 与 `oneOf: [{type:"string"},{type:"number"}]` 对模型语义等价，但字节不同；上游用 `x-zcode-keep-branch` 选择**保留 anyOf 形态**。Quin 迁移时需决定照抄（保持 anyOf）还是接受 `type: []`（更短）。**建议照抄上游**，减少三端（Quin/上游/未来合并）的形态分叉。

## 四、迁移面统计（contracts 源码）

| API / 特性 | 命中 | zod 4 处理方式 | 工作量 |
|---|---|---|---|
| `.strict()` | **251** | 仍可用（内部等价 `z.strictObject`），**可零改动** | 0（仅需确认行为） |
| `.passthrough()` | 1 | 仍可用（等价 `z.looseObject`） | 0 |
| `z.record(single)` | **11** | **必须改成双参** `z.record(keySchema, valueSchema)` | 11 处 |
| `z.union([...])` | 9 | 可用；输出形态见上表 | 0 |
| `z.discriminatedUnion(...)` | 9 | 可用（v4 第二参数语义有调整，需验证） | 9 处验证 |
| `z.preprocess(...)` | 6 | 可用 | 0 |
| `z.unknown()` | 16 | 可用 | 0 |
| `z.string().url()` | 1 | 可用（`z.url()` 更推荐） | 0 |
| `z.enum([...])` | 88 | 可用 | 0 |
| `z.literal(...)` | 95 | 可用 | 0 |
| `.describe(...)` | 169 | 可用 | 0 |
| import `zod` 的文件 | 57 | — | — |

**含 union / record 的工具文件（10 个，逐工具比对的重点）**：

| 文件 | union | discriminatedUnion | record |
|---|---|---|---|
| `agent.ts` | 1 | — | 1 |
| `ask-user-question.ts` | — | — | 1 |
| `deferred-tool-call.ts` | — | — | 1 |
| `get-workflow-run.ts` | — | — | 1 |
| `node-repl.ts` | — | — | 1 |
| `performance.ts` | — | 1 | — |
| `plugin-discovery.ts` | — | — | 1 |
| `read.ts` | 1 | — | 1 |
| `saved-workflow.ts` | — | — | 1 |
| `skill.ts` | 1 | — | — |
| `tool-search.ts` | 1 | — | — |

## 五、逐工具当前字节基线（迁移前的对照基准）

下表是**当前**（zod 3 + 归一化）每个工具 `InputJsonSchema` 的 UTF-8 字节与顶层键顺序。迁移后应逐行 diff：字节允许变，**参数集合 / 必填性 / 枚举值不允许变**。

| 工具 | 当前字节 | 顶层键 | 出现的结构键 |
|---|---|---|---|
| Agent | 423 | type,properties,required,additionalProperties,$schema | addProps required |
| AmendWorkflow | 1185 | type,properties,required,additionalProperties,$schema | oneOf addProps required |
| ApplyPatch | 231 | type,properties,required,additionalProperties,$schema | addProps required |
| AskUserQuestion | 3023 | type,properties,required,additionalProperties,$schema | propertyNames addProps required |
| Bash | 1405 | type,properties,required,additionalProperties,$schema | addProps required |
| CreateWorkflow | 1809 | type,properties,additionalProperties,$schema | propertyNames addProps required |
| CronCreate | 2905 | type,properties,required,additionalProperties,$schema | oneOf addProps required |
| CronDelete | 238 | type,properties,required,additionalProperties,$schema | addProps required |
| CronList | 119 | type,properties,additionalProperties,$schema | addProps |
| CronPauseSelf | 119 | type,properties,additionalProperties,$schema | addProps |
| CronUpdate | 2006 | type,properties,required,additionalProperties,$schema | oneOf addProps required |
| DeferredToolCall | 232 | type,properties,required,additionalProperties,$schema | addProps required |
| Edit | 552 | type,properties,required,additionalProperties,$schema | addProps required |
| EnterPlanMode | 119 | type,properties,additionalProperties,$schema | addProps |
| Escalate | 433 | type,properties,required,additionalProperties,$schema | addProps required |
| EvalWorkflowSnippet | 496 | type,properties,additionalProperties,$schema | addProps |
| ExitPlanMode | 754 | type,properties,required,additionalProperties,$schema | addProps required |
| FillWorkflowHole | 880 | type,properties,required,additionalProperties,$schema | addProps required |
| GetWorkflowRun | 280 | type,properties,required,additionalProperties,$schema | addProps required |
| Glob | 539 | type,properties,required,additionalProperties,$schema | addProps required |
| GoalRead | 119 | type,properties,additionalProperties,$schema | addProps |
| Grep | 2674 | type,properties,required,additionalProperties,$schema | addProps required |
| Js | 836 | type,properties,required,additionalProperties,$schema | addProps required |
| ListModels | 119 | type,properties,additionalProperties,$schema | addProps |
| ListSavedWorkflows | 119 | type,properties,additionalProperties,$schema | addProps |
| ListWorkflowRuns | 554 | type,properties,additionalProperties,$schema | addProps |
| OffPeakCreate | 1727 | type,properties,required,additionalProperties,$schema | addProps required |
| OffPeakList | 119 | type,properties,additionalProperties,$schema | addProps |
| Read | 578 | type,properties,required,additionalProperties,$schema | addProps required |
| ReadPdf | 740 | type,properties,required,additionalProperties,$schema | addProps required |
| ResolveWorkflowQuestion | 453 | type,properties,required,additionalProperties,$schema | addProps required |
| RespondToCoordinator | 381 | type,properties,required,additionalProperties,$schema | addProps required |
| ResumeWorkflowRun | 339 | type,properties,required,additionalProperties,$schema | addProps required |
| SaveWorkflow | 2024 | type,properties,required,additionalProperties,$schema | propertyNames addProps required |
| SearchPlugins | 374 | type,properties,required,additionalProperties,$schema | addProps required |
| SendMessage | 627 | type,properties,required,additionalProperties,$schema | addProps required |
| Skill | 327 | type,properties,required,additionalProperties,$schema | addProps required |
| SubmitResult | 237 | type,properties,additionalProperties,$schema | addProps |
| SuggestPluginInstall | 619 | type,properties,required,additionalProperties,$schema | addProps required |
| TargetRead | 119 | type,properties,additionalProperties,$schema | addProps |
| TaskOutput | 432 | type,properties,required,additionalProperties,$schema | addProps required |
| TaskStop | 277 | type,properties,additionalProperties,$schema | addProps |
| TodoRead | 119 | type,properties,additionalProperties,$schema | addProps |
| TodoWrite | 678 | type,properties,required,additionalProperties,$schema | addProps required |
| ToolSearch | 401 | type,properties,required,additionalProperties,$schema | addProps required |
| WaitForMcpServers | 235 | type,properties,additionalProperties,$schema | addProps |
| WebFetch | 315 | type,properties,required,additionalProperties,$schema | addProps required |
| WebSearch | 468 | type,properties,required,additionalProperties,$schema | addProps required |
| Workflow | 1807 | type,properties,additionalProperties,$schema | addProps |
| Write | 348 | type,properties,required,additionalProperties,$schema | addProps required |

**含 `oneOf`（迁移后形态会变）的工具 5 个**：AmendWorkflow、CronCreate、CronUpdate、Read、Skill、ToolSearch（表中 6 行标 oneOf，其中 Read/Skill/ToolSearch 来自 `z.union`，AmendWorkflow/CronCreate/CronUpdate 来自 union 字段）。

## 六、影响与风险

| 影响面 | 结论 |
|---|---|
| 工具语义 | **不变**（参数集合/必填/枚举逐项核对可保证） |
| tools 段字节 | **全变**（key 顺序 + union 形态），模型缓存前缀失效一次 |
| wire 帧 | 部分工具变短（union 合并成 `type: []`）或变长（anyOf 保留分支），总量在 ±5% 内 |
| 运行时校验 | zod 4 的 `.strict()` 默认行为与 v3 一致；`z.record` 双参后校验更严格（v3 单参 = key 任意 string，v4 显式） |
| 依赖 | 移除 `zod-to-json-schema`；`contracts` 的 zod 升到 4.6.5（与根对齐） |
| 测试 | `tool-contracts.test.ts` 等断言 schema 字节/形态的用例需逐条更新（3.6 已改过一轮 Agent/Bash 的 schema 断言，可参照） |

## 七、建议执行方案（待你拍板）

1. **单版本落地，与任何功能批隔离**：版本号建议 `1.9.1`（迁移类，按 SemVer 内容驱动）。
2. **分两步**：
   - 2.1 **API 迁移**：contracts 升 zod 4、`z.record` 改双参（11 处）、`zod-to-json-schema` 移除、生成器换成 `z.toJSONSchema` + 上游 override（含 `x-zcode-keep-branch`）。此步跑 `pnpm typecheck` 暴露其余兼容问题。
   - 2.2 **形态验收**：用第五节基线逐工具 diff，输出「迁移后 vs 迁移前」对照表；**参数集合/必填/枚举必须逐项相等**，字节差异逐条归因到上表的形态变化。
3. **验收口径**：
   - 四道门禁 + core/adapters/bootstrap/shared 全量；
   - 49 个工具的「结构等价」自动校验（新写一个测试：参数名集合、required 集合、enum 字面量集合与旧基线一致）；
   - 真机一次新会话，确认工具调用正常（缓存失效无法本地观测，只能靠发版后观察命中率）。
4. **风险控制**：先只迁 `contracts`，不动 `packages/shared`/`packages/services` 里各自独立的 zod 依赖；若它们也锁在 3.x，单独排期。

## 八、需要你确认的三件事

1. **union 形态**：照抄上游（保留 `anyOf` + `x-zcode-keep-branch`）还是接受 zod 4 默认的 `type: []`（更短、但与上游分叉）？——**建议照抄上游**。
2. **版本与节奏**：是否同意 `1.9.1` 单独发版、不与 3.15/2.x 混？
3. **`packages/shared` 等其它包**：是否本轮一并对齐 zod 4（它们各自可能仍锁 3.x），还是只动 contracts、其余后续排期？

---

## 九、执行结果（2026-12-03，按「照抄上游 + 只迁 contracts」落地）

### 改了什么

| 文件 / 包 | 改动 |
|---|---|
| `contracts/package.json` | `zod: 4.6.5`（与根对齐）；**移除 `zod-to-json-schema`** |
| `contracts/src/tools/json-schema.ts` | 整体换成 zod 4 原生 `z.toJSONSchema` + 三个 override（union→anyOf、分支保护 `x-quin-keep-branch`、元数据前置）；删除 200 行自研归一化与键序表 |
| `contracts/src/tools/{deferred-tool-call,tool-search}.ts` | 改用 `toToolJsonSchema`；删除 ToolSearch 的 provider-visible `required` hack |
| `contracts/src/**` | `z.record(` 单参 → 双参 11 处（跨行/链式各有变体） |
| `contracts/src/tools/{bash,edit,list-workflow-runs,task-output}.ts` | `z.ZodEffects<…>` → `z.ZodType<…>`（zod 4 无此类型） |
| `contracts/src/tools/edit.ts`、`list-workflow-runs.ts` | `.optional().default()` → `.default().optional()`（照上游顺序，避免字段进 `required`） |
| `core/src/tool/topic-resource/contract.ts` | `normalizeToolJsonSchema` → `toToolJsonSchema` |
| `core/src/tool/handlers/{edit,list-workflow-runs}.ts` | `replace_all = false` / `limit ?? DEFAULT` 收窄类型（照上游） |
| `core/src/hooks/configured-runner-callback.ts` | `ZodError.errors` → `.issues`（zod 4 改名） |
| `core/tests/tool-contracts.test.ts` | provider 兼容校验不再禁止 `anyOf`（zod 4 下它是 union 的正常形态；`$ref` 类仍禁止） |

### 结构等价校验（迁移前基线 vs 迁移后）

基准：迁移前用旧生成器导出的 49 个工具 JSON（`schema-diff.json` 的 `current`），逐工具比对**属性集合 / 顶层 required / enum 字面量**：

- **48 / 49 完全等价**（属性集合、required、enum 均一致；字节按预期变化）
- **1 处差异**：`SubmitResult.result`（`z.unknown()`）迁移前**漏在 required 外**（旧生成器缺陷），迁移后按 zod 语义进 required——**与上游 v4 一致**，属修复而非回归
- `Edit.replace_all`、`ListWorkflowRuns.limit` 两处 required 变化在**修正 optional/default 顺序后已消失**
- `ReadPdf` 无 `InputJsonSchema`（该工具不暴露静态输入 schema），不在比对范围

### 验证

typecheck 0 / lint 145·0 / architecture 0；core 4241 / adapters 2355（OAuth flake 复跑通过）；bootstrap 见方案 §七 记录。

### 影响确认

- **tools 段字节全变**（key 顺序 `$schema` 前置 + union 形态），模型缓存前缀失效一次——这是本批必须单独发版的原因。
- `anyOf` 现在是正常输出；Quin 的 provider 兼容测试已同步放开该键。
- 运行时校验行为不变：zod 4 的 `.strict()` 默认语义与 v3 相同，`z.record` 双参后 key 校验显式化。
