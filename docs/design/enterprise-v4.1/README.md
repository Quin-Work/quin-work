# Quin Work v4.1 UI 修订预览包

本次修订针对 v4.0 UI 的问题做了收窄和返工：

- **不再重新设计桌面端**：桌面端以现有 Quin Work 工作台为基线做综合加强，保留现有标题栏、侧栏、WorkspaceHeader、会话时间线、底部 composer、Side Pane 与设计 token。
- **企业管理后台只保留一个统一后台设计**：采用国内成熟企业管理后台的通用信息架构与交互（参考阿里云 RAM、腾讯云 CAM、飞书管理后台、钉钉管理后台、火山引擎 IAM 的页面结构与操作习惯，不复制品牌与视觉资产）。
- **原生移动端只保留 3 个核心页**：任务列表、任务执行、审批详情；全部使用 Quin Work 原生端 token 与协议方向。
- **去掉 AI 味**：不使用渐变、光晕、超大圆角营销卡片、魔法/星星图标、超大欢迎标题、彩色胶囊堆叠、伪数据大屏；回到真实企业软件的信息密度、细边框、单色主按钮与克制的语义色。

## 先看这三张

1. `png/sheets/sheet-desktop.png`：桌面端工作台（浅色 / 暗色）
2. `png/sheets/sheet-admin.png`：企业管理后台（浅色 / 暗色）
3. `png/sheets/sheet-mobile.png`：原生移动端 3 个核心页（浅色）

也可以直接双击 `review.html` 浏览全部界面，并打开 HTML 原型（支持 `?theme=light|dark`）。

## 设计基线（来自当前 Quin Work 代码）

| 项目 | 当前实现 |
| --- | --- |
| 标题栏 | 40px，`bg-sidebar`，底部 1px 边框，侧栏切换 / 后退 / 前进 / 更新 / 菜单 / 窗控 |
| 侧栏 | 256px，`bg-sidebar`，扁平 ghost 按钮（新建任务、命令中心、自动化、插件、会议、资料库）；项目与任务列表；底部用量与用户 |
| WorkspaceHeader | 48px，左侧项目 / 任务标题与状态，右侧分享 / 终端 / Side Pane 切换 |
| 会话 | 用户消息为 `rounded-xl`、`border`、`bg-surface`，右对齐；助手内容为纯文本 + 工具调用行 + 预览行；底部 composer 在会话中居中 |
| 颜色 | 浅色 `#fafafa` 背景 / `#f5f5f5` 侧栏 / `#ffffff` 面板；暗色 `#171717` / `#1a1a1a` / `#262626` |
| 圆角 | 2 / 4 / 6 / 8 / 12 / 16px（对应现有 radius 与 `native/design-tokens/contract.json`） |
| 字体 | `--ui-font-size` 14px；caption 13、sm 12、xs 10、2xs 9 |
| 主按钮 | 浅色黑底白字 / 暗色白底深字，圆角 6px，不使用彩色主按钮 |
| 原生端 token | `native/design-tokens/swift/QuinTokens.swift`、`kotlin/QuinTokens.kt`、`arkts/QuinTokens.ets` |

## 桌面端工作台：保留与增强

**保留（不改变现有 Quin Work 结构）：**

- 40px 全宽标题栏：侧栏切换、后退/前进、更新提示、菜单、窗口控制；
- 256px 侧栏：新建任务、命令中心、自动化、插件、会议、资料库、项目/任务列表、底部用量与用户；
- 48px WorkspaceHeader + 会话时间线 + 底部 composer + 右侧 Side Pane；
- 现有颜色、字号、圆角、主按钮样式。

**企业增强（在现有结构内增量加入）：**

- 侧栏新增「知识库」「审批」两个与现有入口同级的扁平导航项（不使用卡片/彩色胶囊）；
- 会话中新增工具调用行（知识检索 / CRM 查询）、内联审批条、引用编号、产物预览行；
- Side Pane 增加「来源」「产物」标签，与原有浏览器/终端能力并列；
- Composer 保持原位，模型 / 推理强度 / 上下文用量沿用现有工具条样式；
- 任务执行状态、审批状态、产物进度都以现有小字号、细边框、单色文字呈现。

## 企业管理后台：一个统一设计

参考成熟国内大厂后台的通用模式（非复制）：

- 顶部产品栏 + 组织/环境切换 + 搜索 + 帮助 + 通知 + 管理员账号；
- 左侧分组导航（组织与权限 / 知识与模型 / 能力与自动化 / 安全与平台）；
- 页面头部：面包屑 + 页面标题 + 说明 + 右侧操作（导出 / 邀请成员）；
- 下划线 Tabs：成员 / 角色 / 身份源 / 设备；
- 一行筛选栏：搜索、部门、角色、状态、查询/重置、SCIM 同步状态；
- 高密度表格：成员、部门、角色、状态、最近登录、操作；行高 50px、表头 36px；
- 右侧成员详情面板：基本信息、角色与数据范围、资源访问、安全状态、底部操作；
- 分页与总数（不制造无意义的数据大屏）。

后台的左导航承载所有管理模块（成员、角色、SSO/SCIM、设备、知识、模型、智能体、MCP、自动化、审批、审计、用量、运行、许可），本次只展示「成员管理」这一屏作为统一后台的视觉和交互样本。

## 原生移动端：3 个核心页

- **任务**：标题 + 搜索 + 分段（全部 / 进行中 / 待审批）+ 进行中 / 待审批 / 最近分组列表 + 底部 Tab；
- **任务执行**：导航返回 + 任务标题/状态 + 用户消息 + 计划步骤 + 工具调用 + 回答引用 + 内联审批 + 产物进度 + 底部输入栏；
- **审批详情**：风险等级与标题 + 操作范围 + 策略校验 + 证据上下文 + 发起信息 + 底部拒绝/同意与 Face ID 提示。

原生端实现建议：

- iOS：SwiftUI + Swift Concurrency + SwiftData / GRDB + Keychain + APNs；
- Android：Kotlin + Jetpack Compose + Coroutines/Flow + Room + Keystore + FCM；
- HarmonyOS：ArkTS + ArkUI + RDB/Preferences + HUKS + Push Kit；
- 共享 `native/design-tokens`、`native/protocol`、`native/sdk` 的协议与令牌生成物；
- 核心流程不使用 WebView，推送正文脱敏，生物识别审批。

## 目录

- `generated/`：可交互 HTML（`?theme=light|dark`）
- `png/light/`、`png/dark/`：5 个界面 × 浅色/暗色，共 10 张截图
- `png/sheets/`：3 张对比总览图
- `review.html`：浏览器预览入口
- `layout-report.json`：布局检查结果（无横向溢出、无内容截断）
- `icons.mjs` / `styles-desktop.mjs` / `screens-*.mjs` / `build.mjs`：设计与生成源文件