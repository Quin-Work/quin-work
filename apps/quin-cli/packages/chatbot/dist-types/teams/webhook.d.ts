import type { BotWebhookHandler } from "../webhook.js";
import { type BotFrameworkJwtVerifier } from "./jwt-verifier.js";
import type { TeamsActivity } from "./adapter.js";
/**
 * Teams 回调的**纯请求处理器**（FR-16.10：自托管 server 与本地监听共用）。
 *
 * 三条规矩（与 `TeamsCallbackSource` 同一套判据，见它的文件头）：
 * 非 POST 一律 405；有 Bearer 头才进验签（配了 app id 就强制验签，没配只做形状
 * 校验但**警告一次**）；验签通过后解析 JSON Activity，立刻 200——回复走 serviceUrl。
 */
export interface TeamsWebhookHandlerOptions {
    /** 机器人自己的 App ID；配了它就**强制验签**。 */
    appId?: string | undefined;
    /** 取 JWKS 的注入点（测试喂本地密钥；缺省走 fetch）。 */
    fetchJson?: ((url: string) => Promise<unknown>) | undefined;
    /** 直接注入验签器（测试用），优先于 appId + fetchJson。 */
    jwtVerifier?: BotFrameworkJwtVerifier | undefined;
    logger?: {
        info?(message: string): void;
        warn?(message: string): void;
    } | undefined;
    /** 验签与解析都通过后，每个 Activity 交给它一次。 */
    onMessage(activity: TeamsActivity): void;
}
export declare function createTeamsWebhookHandler(options: TeamsWebhookHandlerOptions): BotWebhookHandler;
//# sourceMappingURL=webhook.d.ts.map