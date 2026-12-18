# Quin Work 登录弹窗入口设计

## 目标

把当前登录弹窗（`WelcomeScreen`）从“连接自托管实例 / 使用 API key”两个平铺入口，调整为与首次启动页一致的 **个人使用 / 企业使用** 双模式：

- **个人使用**：不要求企业账号，只保留“使用 API key”入口。Z.ai / BigModel 两个 OAuth 渠道按钮不再出现在手动登录面板中。
- **企业使用**：填写企业地址、账号、密码，直接调用企业服务的 `/api/auth/login`；同时保留自托管实例的浏览器 OIDC 授权入口作为企业单点登录通道。

视觉、色值与主题变量完全沿用 Quin Work：使用 `ThemeHeroVisual` 背景、现有语义 token，以及组件库里的 `Button`、`Input`、`Alert`。

## 页面状态

### 1. 个人使用（默认）

- 标题：欢迎来到 Quin Work
- 说明：开始使用 Quin Work
- 模式切换：个人使用 / 企业使用（`tablist`，默认选中“个人使用”）
- 主操作：使用 API key（主按钮）
- 底部说明：个人使用时，文件与会话保存在本机；只有你主动使用云端能力时才会发起网络请求。

点击“使用 API key”后进入既有 `LoginApiKeyForm`，其中仍保留“暂时跳过”，即完全本地使用。

### 2. 企业使用

点击“企业使用”后，面板加宽到 `max-w-md`，展示：

- 企业地址：`https://team.example.com`，支持省略协议；`localhost` / 回环地址默认 `http`，其他地址默认 `https`。
- 账号：邮箱或用户名。
- 密码：支持显示 / 隐藏，密码不会保存到本机。
- 主操作：登录企业工作台，调用 `<baseUrl>/api/auth/login`。
- 次操作：连接自托管实例（浏览器 OIDC 授权）。
- 底部说明：登录信息只用于当前企业实例，密码不会保存在本机。

### 3. 登录反馈

- 加载态：按钮显示旋转图标和“正在连接企业…”，表单控件禁用。
- 错误态：空字段、地址无效、账号或密码错误、限流、网络不可达，均在表单内显示 warning 提示。
- 成功：写入 `selfHostedEntitlement.baseUrl` 与 `selfHostedEntitlement.token`，清空密码，然后关闭登录弹窗。
- 离开企业模式或关闭弹窗时清空已输入的密码。

### 4. 保留的 OAuth 能力

虽然手动登录面板不再展示 Z.ai / BigModel 按钮，原有的 OAuth 登录等待、错误、重试、取消，以及设置页发起的 `loginEntryRequest` 自动登录链路均保留；当状态进入 waiting / error 时，面板仍显示原有 OAuth 交互。

## 主题

组件不写死浅色或暗色，只使用 Quin Work 现有语义 token：

- `background` / `card` / `surface`
- `border` / `popover-border` / `card-border`
- `foreground` / `foreground-subtle`
- `input` / `input-border` / `input-border-focused`
- `primary` / `primary-foreground`
- `hover`

通过 `.dark` / `.theme-*` 切换时，弹窗、模式切换、输入框、主按钮和提示文字自动跟随现有 Quin Work 主题。

## 实现位置

- `packages/ui/src/WelcomeScreen.tsx`：登录弹窗双模式、企业表单、OAuth 保留逻辑
- `packages/ui/src/hooks/useSelfHostedAccountLogin.ts`：`beginLogin(baseUrlOverride?)` 支持使用当前填写的企业地址发起浏览器授权
- `packages/ui/src/onboarding/onboardingEnterpriseLogin.ts`：地址规范化与 `/api/auth/login` 客户端（与首次启动页共用）
- `packages/ui/test/welcomeEntryModes.test.tsx`：双模式、校验、成功保存、错误、密码清空、OIDC 覆盖地址测试
- `packages/ui/test/selfHostedAccountLogin.test.tsx`：浏览器授权地址覆盖测试

## 国际化

本次不新增 i18n key，复用现有且已在 10 个语言包中对齐的键：

- `login.title`、`login.description`、`login.useApiKey`
- `login.selfHosted.connect`、`login.selfHosted.waiting`
- `login.oauth.*`
- `onboarding.entry.*`（个人 / 企业、企业表单、错误文案、凭据提示、隐私提示）

## 预览

- `01-welcome-personal-light.png`
- `02-welcome-enterprise-light.png`
- `03-welcome-personal-dark.png`
- `04-welcome-enterprise-dark.png`

## 集成方式

1. 将 `source/` 下的文件复制到 Quin Work 仓库对应路径。
2. 确认 `selfHostedEntitlement` 设置结构仍为 `{ baseUrl, token }`。
3. 企业服务允许桌面客户端访问 `/api/auth/login`，并配置 HTTPS（回环地址可用 HTTP）。
4. 运行定向检查：
   - `pnpm typecheck`
   - `pnpm exec vitest run packages/ui/test/welcomeEntryModes.test.tsx packages/ui/test/selfHostedAccountLogin.test.tsx`
   - `pnpm exec oxlint packages/ui/src/WelcomeScreen.tsx packages/ui/src/hooks/useSelfHostedAccountLogin.ts`
   - `pnpm exec oxfmt --check packages/ui/src/WelcomeScreen.tsx packages/ui/src/hooks/useSelfHostedAccountLogin.ts`
   - `pnpm i18n:check`