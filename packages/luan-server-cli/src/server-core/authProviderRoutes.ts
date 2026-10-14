import type { Context, Hono } from "hono";
import type { AccountAuthService } from "@luan/services/node";
import {
  createDesktopAuthHandoffStore,
  type DesktopAuthHandoffStore,
} from "./desktopAuthHandoff.js";
import { registerDesktopAuthRoutes } from "./desktopAuthRoutes.js";
import { registerScimRoutes, type ScimRouteOptions } from "./scimRoutes.js";
import { registerSsoRoutes, type SsoRouteOptions } from "./ssoRoutes.js";

/**
 * 外部身份源的两组端点：目录同步（SCIM）与单点登录（SSO）。
 *
 * 抽成一个小模块的理由是它们**共用同一条注册纪律**，而那条纪律是这个文件存在的全部意义：
 * 两组都必须注册在**闸门 middleware 之前**。SCIM 自带一道独立 Bearer 校验（闸门不覆盖
 * `/scim/*`），SSO 靠 IdP 的签名 + 一次性 state（浏览器到达时没有凭据）。把它们和账号路由
 * 挤在一起会让"注册顺序即鉴权契约"淹没在二十多个路由里，而写错顺序的后果是
 * **匿名开户接口**或**永远登不进去**——两种都不会报错。
 *
 * 依赖刻意不同：**SCIM 只需要账号库**（它经 `ScimService` 直接建号/停用），
 * SSO 才需要 `AccountAuthService`（它要签发会话）。所以 `accountAuth` 是可选的：
 * 只配 SCIM 的部署不该因为"没接 SSO"而整组端点消失。
 *
 * 来源地址解析（FR-4.5 的信任边界）由调用方注入，与闸门同源：两处口径不一致会让审计里的
 * 地址对不上限流键。
 */

export interface AuthProviderRouteWiring {
  readonly accountAuth?: AccountAuthService | undefined;
  /** 桌面端登录的一次性交接码；缺省按进程内实现创建（SSO 与交换端点必须共用同一个）。 */
  readonly desktopHandoff?: DesktopAuthHandoffStore | undefined;
  readonly resolveSource: (context: Context) => string;
  readonly scim?: ScimRouteOptions | undefined;
  /** SSO 的配置/缓存/HTTP/审计；账号服务、来源解析与环境由本函数补齐。 */
  readonly sso?: Omit<SsoRouteOptions, "accountAuth" | "env" | "resolveSource"> | undefined;
}

export function registerAuthProviderRoutes(app: Hono, wiring: AuthProviderRouteWiring): void {
  registerScimRoutes(app, { ...wiring.scim, resolveSource: wiring.resolveSource });

  // SSO 的**注册**条件是账号服务存在（没有账号体系就没有"登录"这回事）；是否**启用**由
  // `sso.config` 决定：缺配置时 `/status` 明确回 `enabled:false`、另两个端点 404。
  // 注册与否不随配置变化，是为了让登录页有一个稳定的契约可问——"404 了才算没配"太脆。
  if (wiring.accountAuth) {
    // SSO 与桌面端交换端点**必须共用同一个交接码存储**：前者发码、后者换令牌，
    // 各建一份的话桌面端永远换不到（而两处代码单看都正确）。
    const handoff = wiring.desktopHandoff ?? createDesktopAuthHandoffStore();
    registerDesktopAuthRoutes(app, { handoff });
    registerSsoRoutes(app, {
      accountAuth: wiring.accountAuth,
      handoff,
      ...wiring.sso,
      env: process.env,
      resolveSource: wiring.resolveSource,
    });
  }
}
