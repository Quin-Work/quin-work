# 首次使用入口设计

## 目标

首次打开 Quin Work 时，先让用户明确选择工作方式：

- **个人使用**：完全本地运行，不要求企业账号。
- **企业使用**：连接企业提供的 Quin Work 服务，使用企业账号、知识库、技能、插件和团队协作。

设计参考 WorkDSH 的“个人 / 企业”入口结构，但视觉、排版和交互沿用 Quin Work 现有设计语言。

## 视觉方向

- 主色：Quin Work 现有中性色与黑色主按钮。
- 强调色：品牌天蓝只用于焦点、图标和右侧品牌视觉，不把整页做成蓝色渐变。
- 构图：左侧做决策与表单，右侧保留 Quin Work 的品牌视觉与“囊藏万卷，求索知章”。
- 气质：克制、清晰、企业可用；不使用大面积玻璃拟态、紫色渐变或装饰性光斑。

## 页面状态

### 1. 选择工作方式

- 标题：选择工作方式
- 说明：个人使用完全在本机运行；企业使用连接企业服务，由管理员统一配置。
- 个人使用：无需企业账号，工作区、会话和模型配置保存在本机。
- 企业使用：连接企业服务，使用公司账号、知识库、技能和团队协作。
- 底部说明：个人文件与会话保存在本机；只有主动使用云端能力时才发起网络请求。

### 2. 企业登录

点击“企业使用”进入企业登录表单：

- 企业地址：支持 `https://team.example.com`，也支持省略协议的域名。
- 账号：邮箱或用户名。
- 密码：支持显示/隐藏；密码不会保存在本机。
- 主操作：登录企业工作台。
- 次操作：返回选择工作方式。
- 加载态：正在连接企业…
- 错误态：地址无效、账号或密码错误、限流、网络不可达。

### 3. 登录成功

登录成功后保存：

- `selfHostedEntitlement.baseUrl`
- `selfHostedEntitlement.token`

密码立即清空，不写入设置、日志或本地缓存。随后进入既有 Quin Work 偏好引导。

## 交互规则

- 个人使用：点击后直接进入既有引导，不发起网络请求。
- 企业使用：先校验地址、账号和密码，再调用 `/api/auth/login`。
- 企业地址允许省略协议；回环地址默认 `http`，其他地址默认 `https`。
- 返回：企业表单回到工作方式选择。
- 关闭：桌面端使用系统窗控；Web 端显示右上角关闭按钮。
- 加载期间禁用提交，避免重复登录。
- 错误提示使用页面内提示，不弹出阻塞式对话框。

## 实现位置

- `packages/ui/src/onboarding/OnboardingEntryScreen.tsx`
- `packages/ui/src/onboarding/onboardingEnterpriseLogin.ts`
- `packages/ui/src/onboarding/OccupationOnboarding.tsx`
- `packages/ui/src/i18n/locales/zh-CN.ts`
- `packages/ui/src/i18n/locales/en-US.ts`

## 预览

- `01-choose-mode.png`
- `02-enterprise-login.png`
