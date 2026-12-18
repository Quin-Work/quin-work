# Quin Work 登录弹窗双模式源码包

## 包含内容

- `source/packages/ui/src/WelcomeScreen.tsx`
- `source/packages/ui/src/hooks/useSelfHostedAccountLogin.ts`
- `source/packages/ui/src/onboarding/onboardingEnterpriseLogin.ts`
- `source/packages/ui/test/welcomeEntryModes.test.tsx`
- `source/packages/ui/test/selfHostedAccountLogin.test.tsx`
- `design/`：浅色 / 暗色及个人 / 企业四种状态的预览图、总览图、可交互预览 HTML 与设计说明
- `PATCH.diff`：相对仓库基线的最小补丁（不含仓库中其他无关改动）

## 本次变更

1. `WelcomeScreen` 新增“个人使用 / 企业使用”模式切换（`role="tablist"`，默认个人使用）。
2. 个人使用只展示“使用 API key”入口，不再展示 Z.ai / BigModel 两个 OAuth 按钮。
3. 企业使用展示企业地址、账号、密码表单，调用 `<baseUrl>/api/auth/login`。
4. 企业登录成功后写入 `selfHostedEntitlement: { baseUrl, token }`，清空密码并完成登录。
5. 保留“连接自托管实例”浏览器 OIDC 授权入口；`useSelfHostedAccountLogin.beginLogin(baseUrlOverride?)` 支持使用当前填写的企业地址发起授权。
6. 离开企业模式或关闭弹窗时清空密码；密码不写入设置、日志或本地缓存。
7. 全部使用 Quin Work 现有语义 token，自动适配浅色 / 暗色和既有主题包。

## 集成方式

1. 把 `source/` 下文件复制到 Quin Work 仓库相同路径。
2. 本次不新增 i18n key，复用已有 `login.*`、`login.selfHosted.*`、`login.oauth.*`、`onboarding.entry.*` 文案键；无需合并片段。
3. 确认 `selfHostedEntitlement` 设置结构为 `{ baseUrl, token }`。
4. 企业服务需开放 `/api/auth/login` 给桌面客户端访问，并配置 HTTPS（回环地址可使用 HTTP）。
5. 运行验证：

```powershell
pnpm typecheck
pnpm exec vitest run packages/ui/test/welcomeEntryModes.test.tsx packages/ui/test/selfHostedAccountLogin.test.tsx
pnpm exec oxlint packages/ui/src/WelcomeScreen.tsx packages/ui/src/hooks/useSelfHostedAccountLogin.ts
pnpm exec oxfmt --check packages/ui/src/WelcomeScreen.tsx packages/ui/src/hooks/useSelfHostedAccountLogin.ts
pnpm i18n:check
```

## 说明

- 首次启动页（`OnboardingEntryScreen`）与登录弹窗（`WelcomeScreen`）共用企业登录客户端与表单文案，保持体验一致。
- 手动登录面板不再展示 OAuth 渠道按钮；通过设置页或 provider 流程触发的 `loginEntryRequest` 自动登录、等待、失败重试与取消逻辑均保留。
- 预览图由 `design/preview.html` 渲染，可直接用浏览器打开并通过 `?theme=light|dark&mode=personal|enterprise` 切换状态。