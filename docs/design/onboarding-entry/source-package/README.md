# Quin Work 首次使用入口源码包

## 包含内容

- `source/packages/ui/src/onboarding/OnboardingEntryScreen.tsx`
- `source/packages/ui/src/onboarding/onboardingEnterpriseLogin.ts`
- `source/packages/ui/src/onboarding/OccupationOnboarding.tsx`
- `source/packages/ui/test/*`
- `snippets/zh-CN.entry.ts`
- `snippets/en-US.entry.ts`
- `design/` 浅色/暗色预览与设计说明

## 集成方式

1. 把 `source/` 下文件复制到 Quin Work 仓库相同路径。
2. 把 `snippets/zh-CN.entry.ts` 和 `snippets/en-US.entry.ts` 里 `export default { … }` 的键合并到对应 locale 对象。
3. 确认 `OccupationOnboarding.tsx` 在既有偏好向导之前渲染 `OnboardingEntryScreen`。
4. 确认 `selfHostedEntitlement` 设置结构仍为 `{ baseUrl, token }`。
5. 企业服务需要允许桌面客户端访问 `/api/auth/login`，并配置 HTTPS/证书和跨域策略。
6. 运行 `pnpm typecheck` 与相关 UI 测试。

## 主题

组件只使用 Quin Work 现有语义令牌：

- `background`
- `card`
- `border`
- `foreground`
- `foreground-subtle`
- `input`
- `primary`
- `input-border-focused`

不要在业务 JSX 中写死浅色或暗色；右侧品牌视觉复用现有 `OccupationOnboardingVisual`。

## 交互

- 个人使用：直接进入既有引导。
- 企业使用：填写企业地址、账号、密码，调用 `<baseUrl>/api/auth/login`。
- 登录成功后保存企业地址和会话令牌，密码立即清空。
- 企业地址支持省略协议，回环地址默认 `http`，其他地址默认 `https`。
