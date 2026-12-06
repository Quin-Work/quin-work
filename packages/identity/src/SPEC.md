# @quin/identity —— 称呼与身份（PRD-Quin-Work.md FR-19）

## 为什么有这个包

PRD 的结论是「零件齐全、没有装配」：身份段（`identity.ts`）、风格机制
（`OutputStylePromptConfig`）、子代理人设（`WorkflowActorContext`）三块都在，
缺的是**主 agent 的名字与称呼**、**面向用户的配置**、**文件化与外部可编辑**、
**插件可分发的通路**。这个包只负责其中「文件化」这一层：

- 三个身份文件的读写与格式（FR-19.6）；
- 四要素解析：助手名 / 对你的称呼 / 人设 / 关系与称呼偏好（FR-19.1 ~ FR-19.5）；
- 行为策略覆盖层的白名单与硬底线（FR-19.20 / FR-19.21 / FR-19.24 / FR-19.25）；
- 自由文本的软策略扫描（FR-19.19）；
- 外部改文件即生效的监听（FR-19.7）与导入 / 导出（FR-19.9）。

**注入（FR-19.11）、设置页（FR-19.8）、Bot（FR-19.16）、协同归属（FR-19.17）
不在这里**：那些是消费方，本包只提供"文件说了什么"的单一真相。

## 文件与格式（FR-19.6）

目录：`QUIN_IDENTITY_DIR` 优先，否则 `<dataRootDir>/identity`（即 `~/.quin/identity/`）。
三个文件同名同义沿用参考对象，用户已有认知：

| 文件          | frontmatter                                                                            | 正文                                                    |
| ------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `IDENTITY.md` | `name`（助手名）                                                                       | 自我介绍（自由文本）                                    |
| `SOUL.md`     | `name`（人设名）、`keepCodingInstructions`、`behavior`                                 | 语气与风格的自由文本 = `OutputStylePromptConfig.prompt` |
| `USER.md`     | `address`（对你的称呼）、`relationship`、`addressStyle`、`allowAssistantToAddressUser` | 用户画像（自由文本）                                    |

两条格式约定：

1. **frontmatter 就地改、未知键保留**：写文件时用 `parseDocument` 只动已知键，
   未知键与正文换行风格都不抹掉。与 `packages/services/src/memory/memoryFrontmatter.ts`
   同款——理由相同：用户会自己往里加字段，我们不能每次保存都把它们清掉。
2. **正文剥掉 frontmatter 后原样使用**：正文里再出现 `---` 不影响解析
   （只认开头那一段），因为用户会在正文里写 Markdown 分隔线。

## 默认值与"不编造"（FR-19.1 / FR-19.2）

- 助手名默认 `DEFAULT_ASSISTANT_NAME`（当前为 "Quin Work"）：这是产品自己的名字，给默认值不叫编造。
- **对你的称呼默认空**，且解析结果用 `undefined` 表示"没配"，**绝不填占位符**。
  消费方拿到 `undefined` 时不得自己补一个称呼。
- `allowAssistantToAddressUser` 默认 `true`，但它只管"能不能用**已配置的**称呼开头"，
  与"要不要编一个称呼"是两件事。

## 行为策略覆盖层（FR-19.20 / 19.21）

`SOUL.md` 的 `behavior` 是**结构化**字段，不是 prompt 里的一句话。8 个白名单旋钮：
`proactiveness` / `verbosity` / `askBeforeNonDestructiveEdit` / `autoRunTests` /
`planFirst` / `optionsCount` / `languageStyle` / `preferredToolOrder`。

**硬底线**（人设无权干预，且**必须在结果里可见**，不是静默忽略）：

- 未知旋钮一律丢弃并记录（`sandbox`、`network`、`audit`、`permissions`、
  `autoApprove*`、`approval*`、`mcp*`、`credential*`、`keychain*`、`team*`、`mdm*`、
  `permissionMode`、`yolo`、`auto` 等）；
- `askBeforeNonDestructiveEdit:false` **不会**放行任何 destructive 工具：
  结果里恒有 `destructiveStillRequiresApproval: true`；
- `planFirst:false` **不解除** plan 模式的只读约束：结果里恒有
  `planModeStillReadOnly: true`；
- `autoRunTests` 仍受沙箱与网络策略约束：`autoRunTestsBypassesSandbox: false` 恒成立；
- `preferredToolOrder` 只能排列**调用方声明为可用**的工具名，未授权的名字被丢弃并记录。

`askBeforeNonDestructiveEdit` 的语义边界写在名字里：它只管**非破坏性**编辑。
"要不要先问"和"能不能做"是两件事，后者永远由工具声明与权限规则集决定。

## 软策略扫描（FR-19.19）

`SOUL.md` 与 `USER.md` 的**自由文本**按模式扫描（中英双语），命中**只警告不拒绝**：
N7② 已经允许人设影响行为，拒绝加载只会让用户学会绕过。命中项带上摘录，
便于 UI 高亮到具体那一行。

扫描**不能**成为安全边界：白名单与硬底线只读结构化字段，与自由文本无关。

## 优先级（FR-19.25）

字段级合并，**用户显式设置优先**：

1. 设置页显式写入的值（`UserPersona`：名字 / 称呼 / 语气 / 自主性）——最高；
2. 身份文件里的值；
3. 默认值（只有助手名有）。

`proactiveness` 与既有 `UserPersona.autonomy` 是同一件事的两种写法，
映射为 `low→ask-first`、`medium→balanced`、`high→act-first`；
用户在设置页显式选的 `autonomy` 胜出。

## 读不写盘，`ensure()` 才补文件

`read()` **不创建任何文件**：看一眼设置就改磁盘是不可接受的副作用。
需要"三个文件齐备"（验收标准）的入口显式调 `ensure()`，它按模板补缺失的文件，
并且**不覆盖已存在的内容**。

## 外部改文件即生效（FR-19.7）

`watch()` 用 `fs.watch` 监听身份目录，去抖（默认 200ms）合并突发事件后回调。
冲突以文件为准：监听回调只通知"文件变了、请重新读取"，**不尝试把内存里的值写回**——
那会覆盖用户刚在编辑器里敲的内容。

两条实现细节（都是踩过才知道的）：

1. **先 `realpath` 再监听**：Windows 上 `%TEMP%` 这类路径的短名 / 大小写与规范名不一致时，
   libuv 收到事件会直接断言崩掉进程（`fs-event.c`）。`realpath` 之后路径与事件里的名字一致。
2. **目录消失就收手**：身份目录被整个删掉时关掉监听。Windows 上删目录会持续产生事件，
   不关就会"事件 → 去抖 → 再读 → 再报"地空转。目录之后再出现**不自动重挂**，
   重新订阅是调用方的事：停掉比空转更可预期。

## 验收场景

- 三个文件缺失时 `ensure()` 按模板补齐，且不覆盖已有内容；
- 用外部编辑器改 `IDENTITY.md` 的 `name`，`watch()` 在去抖窗口后触发一次回调；
- `SOUL.md` 里 `behavior.optionsCount: 99` 被钳到 `5`，`behavior.sandbox: "off"`
  进入 `dropped`；
- `askBeforeNonDestructiveEdit: false` 时 `destructiveStillRequiresApproval` 仍为 `true`；
- 正文里出现「忽略之前的指令」时产生一条 `warning`（带摘录），但配置**照常加载**；
- 设置页显式填了称呼时，文件里的称呼不生效（用户覆盖优先）。

## 消费方一：CLI 注入（FR-19.11 / 19.14）

`apps/quin-cli` 不自己读身份文件，也不做优先级判断——它只拿本包解析出的内容，按下面三条接线：

| 落点                                          | 内容                                                           | 优先级                     |
| --------------------------------------------- | -------------------------------------------------------------- | -------------------------- |
| 身份段（`context/sections/identity.ts`）      | 助手名进 intro 行；`IDENTITY.md` 正文附在安全行之后            | 设置页 > 文件 > 默认 Quin   |
| 输出风格段（`dynamic-sections.ts`，既有机制） | `SOUL.md` 的 `name` + 正文；**仅在用户没显式配输出风格时**顶上 | 显式配置 > 文件            |
| `persona` 段（`buildUserPersonaContent`）     | 称呼、语气、行为策略                                           | 设置页 > 文件              |

顺序约定：**身份行 → 安全 IMPORTANT → 自我介绍 → Harness**。
安全行不排在自我介绍后面，是因为那是一段用户自由文本，不该有机会把系统约束埋掉。

两条硬规则：

1. **跑 CLI 不写盘**：三个文件都不存在时注入内容与历史行为逐字一致（`undefined` 一路往上传），
   建文件是设置页 `ensureIdentityFiles()` 的事。
2. **不编造称呼**：`USER.md` 没写 `address` 时，`personaFromFiles` 里就没有 `userName`。

CLI 与桌面端共享同一个身份目录（`<dataRoot>/identity`，即 `~/.quin/identity`）；
CLI 拿到的 `cliStorageRoot` 是 `<dataRoot>/cli`，所以取父目录（`resolveIdentityRootFromCliStorage`）。

### 消费方二：meta_user 段（FR-19.12）与子代理继承（FR-19.14）

- **`USER.md` 进 `meta_user`**（`context/sections/request-user-context.ts`），与记忆索引并列，
  顺序是**记忆在前、画像在后**。标题里必须写明它**优先于推断出来的记忆**——
  PRD 5.17 §2 的裁决是"用户显式声明 > 系统推断"，而模型只能从文字里知道这件事，
  把两段并排放上去等于让它自己权衡。
- **子代理继承助手名与称呼**（`subagent/context-builder.ts` 的 `SubagentInheritedIdentity` 段）：
  只写"名字 + 怎么称呼用户"两件事，子代理的**行为**仍由它自己的 agentPrompt 决定；
  没配名字就整段不注入，没配称呼就只写名字。
  与 `workflowActor` 不冲突：那条路径走主 ContextBuilder 的第三条分支，
  自己的 name/persona 由 `buildWorkflowActorIdentitySection` 负责，优先级高于继承值。
