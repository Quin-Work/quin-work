/**
 * 「正在等哪一次自托管登录回来」的暂存（FR-4.15）。
 *
 * 为什么需要一个模块级暂存，而不是放在组件 state 里：**发起登录的组件**（设置页里的"连接实例"，
 * 或未来登录卡片上的入口）与**接收深链接的地方**（Root 层的常驻回调监听）
 * 在组件树上不是父子关系，用 props 传会变成一条穿过整个应用的线。
 *
 * 为什么落 `sessionStorage` 而不是内存变量：渲染进程可能在浏览器里转一圈的这段时间**重载**
 * （开发时热更新、或应用崩溃后重启窗口）。丢了它，回来的回调就没有"我们等的那个 state"可比，
 * 于是被当成无法认领的回调丢弃——用户只看到"登录没反应"。
 *
 * 为什么是 sessionStorage 而不是 localStorage：这是一次几分钟寿命的握手值，
 * 关掉应用就该忘掉；而且它含实例地址，不该长期留在盘上。
 */

const PENDING_KEY = "quin:self-hosted-login:pending";

export interface PendingSelfHostedLogin {
  readonly baseUrl: string;
  /** 桌面端自己的路由键；服务端回调时原样带回，用它认领这次回调。 */
  readonly state: string;
}

interface PendingStorage {
  getItem: (key: string) => string | null;
  removeItem: (key: string) => void;
  setItem: (key: string, value: string) => void;
}

function defaultStorage(): PendingStorage | null {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    // 隐私模式/沙箱里访问 sessionStorage 会抛：记不住就退化成"这次登录要重来"，不能让流程崩。
    return null;
  }
}

export function rememberPendingSelfHostedLogin(
  pending: PendingSelfHostedLogin,
  storage: PendingStorage | null = defaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(PENDING_KEY, JSON.stringify(pending));
  } catch {
    // 配额满或被禁用：同上，降级即可。
  }
}

export function readPendingSelfHostedLogin(
  storage: PendingStorage | null = defaultStorage(),
): PendingSelfHostedLogin | undefined {
  if (!storage) return undefined;
  try {
    const raw = storage.getItem(PENDING_KEY);
    if (!raw) return undefined;
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return undefined;
    const { baseUrl, state } = parsed as Record<string, unknown>;
    if (typeof baseUrl !== "string" || !baseUrl.trim()) return undefined;
    if (typeof state !== "string" || !state.trim()) return undefined;
    return { baseUrl: baseUrl.trim(), state: state.trim() };
  } catch {
    return undefined;
  }
}

/** 认领或放弃之后都要清掉：留着它会让下一次回调被误认成本次登录。 */
export function clearPendingSelfHostedLogin(
  storage: PendingStorage | null = defaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.removeItem(PENDING_KEY);
  } catch {
    // 同上：清不掉也不会因此放行任何东西（认领还要比对 state）。
  }
}
