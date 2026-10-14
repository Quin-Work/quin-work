# 原生端（iOS / Android / HarmonyOS）

这个目录放**为三端原生工程准备的东西**，不参与 Web/桌面的构建。

## design-tokens/：设计令牌生成物（PRD FR-8.22）

| 语言 | 文件 | 形态 |
| --- | --- | --- |
| Swift（SwiftUI） | `design-tokens/swift/LuanTokens.swift` | `LuanTokens.Color.*`（浅色/深色各一套常量）、`Radius`、`Text`、`Font` |
| Kotlin（Compose） | `design-tokens/kotlin/LuanTokens.kt` | `LuanTokens.Colors.*`（`Color(0xAARRGGBB)`）、`Radius`（dp）、`Text`（sp） |
| ArkTS（ArkUI） | `design-tokens/arkts/LuanTokens.ets` | `LuanColors`（`#AARRGGBB`）、`LuanRadius`、`LuanTextSize` |
| — | `design-tokens/contract.json` | 机器可读快照（两端比对、脚本校验用） |

**全部由脚本生成，不要手改**：

```bash
pnpm native:tokens        # 重新生成
pnpm native:tokens:check  # 只校验是否漂移（CI 里跑的就是这一条）
```

令牌的**唯一真相源**是 `packages/ui/src/styles.css`（外加 Tailwind 的默认调色板作为基底）。
改配色请改那里，然后重跑生成；CI 会因为漂移而失败，这是有意设计的。

### 四条硬规矩（改这一层前先读）

1. **只认语义令牌**：清单写死在 `scripts/native-tokens/generate.mts` 的 `COLOR_TOKENS` /
   `RADIUS_TOKENS` / `TEXT_TOKENS` 里。`--color-subagent-node-hover` 这类内部变量永远不出现——
   它们随时可能被改名。
2. **只增不删**：已经发出去的令牌名不能删、不能改语义（与 FR-17.2 的冻结令牌子集同一规矩）。
3. **解析失败就让构建失败**：`var()` 链、`color-mix(..., transparent)`、`oklch()`、`calc()` 都能解，
   解不了直接抛错——绝不猜一个近似色（三端各错一点、且没人能发现）。
4. **颜色空间差异要显式转换**：CSS 的 `#RRGGBBAA` 与 ArkUI 的 `#AARRGGBB` 顺序相反；
   Compose 用 `0xAARRGGBB`；SwiftUI 用 0–1 的分量。生成器里三处都已转换，别把 CSS 串直接抄进去。

## protocol/：协议模型与跨语言测试向量（PRD FR-8.20 + FR-8.21）

| 语言 | 文件 | 形态 |
| --- | --- | --- |
| Swift | `protocol/swift/LuanProtocol.swift` | `Codable` 结构体 + `String` 枚举 + 字段级枚举（顶层 `外层名+字段名`） |
| Kotlin | `protocol/kotlin/LuanProtocol.kt` | `@Serializable data class` + `@SerialName` 保 wire 名 |
| ArkTS | `protocol/arkts/LuanProtocol.ets` | 接口 + 字面量联合 + **手写校验器**（失败带 `path`） |
| — | `protocol/contract.json` | 中间表示快照（漂移比对） |
| — | `protocol/vectors.json` | 跨语言测试向量：同一份 JSON，三端结论必须一致 |

```bash
pnpm native:protocol        # 重新生成
pnpm native:protocol:check  # 校验漂移（CI 里跑的就是这一条）
```

真相源是 `packages/shared/luan-protocol-v4` 的 zod schema。生成走 **zod 的公开 API `z.toJSONSchema({io:"input"})`**，
不读它的私有 `_def`（v4 改过内部结构，读 `_def` 的代码会安静退化——实测 `.int()` 变成浮点数）。

### 两条必须说清楚的口径

1. **形状 vs 边界**：生成物只查**形状**（类型、必需性、枚举）；数值/长度边界（`minimum`/`minLength`）
   与跨字段规则由**宿主**裁决。`vectors.json` 里因此有两个期望：
   `accepted`（宿主口径，由 zod 现场复核）与 `shapeAccepted`（末端形状口径，生成时现算）。
   三端共用的是一致的那一层；边界不重复实现，否则每端会长出自己的一套边界——那正是漂移的来源。
2. **`.strict()` 与未知字段**：schema 标 `.strict()` 时**宿主会拒**未知字段；
   生成的三端模型统一**忽略**未知字段（Swift 的 `JSONDecoder` 默认如此，Kotlin 用
   `LuanProtocolJson { ignoreUnknownKeys = true }`，ArkTS 校验器只查已知字段）。
   差异是有意的，而且是**在向量里显式记录**的（有专门的用例断言"宿主拒、形状过"确实存在）。

### 支持的子集（超出即构建失败）

`z.object`（含 `.strict()`）、`z.string`、`z.number`/`.int()`、`z.boolean`、`z.literal`、`z.enum`、
`z.array`、`.optional()/.nullable()/.default()`、由字面量组成的 `z.union()`、`z.unknown()`。
**不支持**：`.superRefine()` 的跨字段语义、`pattern`/`format`（正则、邮箱、URL）、递归 schema、
tuple、record/map。失败信息会指出是哪种结构——先改 schema 或先扩展子集，别绕过去。

## sdk/：原生客户端 SDK 的一致性向量（PRD FR-8.24）

```bash
pnpm native:sdk        # 重新生成
pnpm native:sdk:check  # 校验漂移（CI 里跑的就是这一条）
```

三端要共用同一套会话客户端语义（订阅、snapshot/delta 恢复、重连、命令提交、审批回传）。
参考实现在 `packages/shared/src/nativeClientSdk.ts`（纯状态机，可直接跑），
`native/sdk/vectors.json` 是它的场景化快照：**三端按 `steps` 驱动自己的实现，再逐字段比对 `expect`**。
`expect` 是参考实现现场跑出来的，不是手写——手写期望没人保证与实现同步，等于把错误当标准发出去。

被向量钉住的四条不变量（改实现前先读）：

1. **快照是唯一重置点**：`applySnapshot` 之后游标等于快照的 `seq`，早于它的帧一律丢弃
   （重连后重放旧帧很常见；不丢就会把同一句话追加两次）。
2. **断档只降级不静默**：`isWindowHostControllerFrameGap`（协议层既有判据，不另发明一套）判为断档时
   进入 `resyncing` 并置起 `needsResync`，那一帧不应用——界面据此显示"正在恢复"。
3. **命令与审批按 id 幂等**：重发只是复用挂起项（命令计数 +1），审批重发**不改决定**。
4. **没有快照就不猜**：游标为 null 时任何实时帧都不应用。

## 还没做的（如实列）

- **三端原生工程本身（FR-8.30–8.54）**：需要 Xcode / Android Studio / DevEco 与相应人力；
  本仓库交付的是它们的前置（令牌 + 协议 codegen）与测试向量。
- **三端各自的测试跑起来**：向量文件已就绪，但"三端 CI 各自运行"要等三个工程存在。
- **用户主题包在三端生效（FR-8.25 的后半句）**：现在生成的是内置浅色/深色两套令牌；
  社区主题包（FR-17 的变量覆盖）如何映射到三端是后续工作。
