# Quin Work 入口 UI 完整源码包（首次启动页 + 登录弹窗）

## 目录

- `source/packages/ui/src/onboarding/OnboardingEntryScreen.tsx`：首次启动的“个人使用 / 企业使用”入口页
- `source/packages/ui/src/onboarding/onboardingEnterpriseLogin.ts`：企业地址规范化与 `/api/auth/login` 登录客户端
- `source/packages/ui/src/onboarding/OccupationOnboarding.tsx`：将首次启动入口接入既有偏好向导
- `source/packages/ui/src/WelcomeScreen.tsx`：登录弹窗双模式，个人使用仅保留 API Key，企业使用支持地址 / 账号 / 密码 + 浏览器 OIDC
- `source/packages/ui/src/hooks/useSelfHostedAccountLogin.ts`：浏览器授权支持传入当前填写的企业地址
- `source/packages/ui/test/`：入口页、登录弹窗、自托管授权地址覆盖及文案测试
- `design/onboarding-entry/`：首次启动页浅色 / 暗色预览与设计说明
- `design/welcome-entry/`：登录弹窗浅色 / 暗色预览、总览图与设计说明
- `PATCH.diff`：相对仓库基线的入口 UI 修改补丁

## 交互摘要

- **个人使用（首次启动）**：直接进入既有偏好向导，完全本地使用，不要求企业账号。
- **个人使用（登录弹窗）**：只展示“使用 API key”，点击后进入既有 API Key 表单，仍可“暂时跳过”进入本地使用；不再展示 Z.ai / BigModel 两个 OAuth 按钮。
- **企业使用（两个入口一致）**：填写企业地址、账号、密码，调用 `<baseUrl>/api/auth/login`；同时保留“连接自托管实例”浏览器 OIDC 授权。
- **登录成功**：写入 `selfHostedEntitlement: { baseUrl, token }`，清空密码，不将密码写入设置、日志或本地缓存。
- **主题**：全部使用 Quin Work 语义色值与现有组件，自动跟随浅色 / 暗色与主题包。

## 集成方式

1. 把 `source/` 下文件复制到 Quin Work 仓库相同路径。
2. 本次不新增 i18n key，复用了仓库已有的 `login.*`、`login.selfHosted.*`、`login.oauth.*`、`onboarding.entry.*` 键；无需额外合并语言片段。
3. 确认 `selfHostedEntitlement` 设置结构为 `{ baseUrl, token }`。
4. 企业服务需允许桌面客户端访问 `/api/auth/login`，并配置 HTTPS（回环地址可用 HTTP）。
5. 按需运行验证：

```powershell
pnpm typecheck
pnpm exec vitest run packages/ui/test/welcomeEntryModes.test.tsx packages/ui/test/selfHostedAccountLogin.test.tsx packages/ui/test/onboardingEntry.test.ts packages/ui/test/onboardingWelcomeI18n.test.ts packages/ui/test/occupationOnboardingWindowControls.test.ts
pnpm exec oxlint packages/ui/src/WelcomeScreen.tsx packages/ui/src/hooks/useSelfHostedAccountLogin.ts
pnpm exec oxfmt --check packages/ui/src/WelcomeScreen.tsx packages/ui/src/hooks/useSelfHostedAccountLogin.ts
pnpm i18n:check
```

## 注意

- 手动登录面板不再展示 OAuth 渠道按钮，但通过设置页或 provider 流程触发的 `loginEntryRequest` 自动登录、等待、失败重试与取消逻辑均保留。
- 截图预览为设计稿，实际 UI 使用仓库的 Tailwind / CSS token 与组件库渲染。