/**
 * Bot Framework 的 JWT 验签（PRD-Quin-Work.md FR-16 的「Teams 完整 JWT 验签」）。
 *
 * 在此之前，Teams 回调**只校验 Authorization 头的形状**（见 callback-server.ts 文件头）：
 * 缺头才 401，任何 `Bearer <随便什么>` 都会被当成合法活动。公网入口一旦转发进来，
 * 任何人都能往这个端点投活动——这是"上线前必做"的那一类缺口。
 *
 * 这里做完整验证，四步一步不少：
 *   1. **算法**必须是 RS256（拒绝 `none` 与任何对称算法——那是把密钥当口令用）；
 *   2. **签名**用 JWKS 里的公钥验（`kid` 命中；未知 `kid` 触发一次重取，处理密钥轮换）；
 *   3. **受众**必须等于机器人自己的 app id（否则别人机器人的 token 可以投给我们）；
 *   4. **签发者**必须是 Bot Framework 或本租户的 STS，且**时间窗**有效。
 *
 * 联网只发生在"取 OpenID 配置与 JWKS"，两者都带 TTL 缓存；网络失败**一律判不通过**
 * （fail-closed）——验签失败比放过一条伪造活动安全得多。
 */
export interface JwtVerifierLogger {
    info?(message: string): void;
    warn?(message: string): void;
}
export interface JwksJsonWebKey {
    alg?: string;
    e?: string;
    kid?: string;
    kty?: string;
    n?: string;
    use?: string;
    x5c?: string[];
}
export interface BotFrameworkJwtVerifierOptions {
    /** 机器人自己的 App ID（= Azure AD 应用 ID），来自 `--app-id`。 */
    appId: string;
    /** 取 JSON 的注入点（测试用它喂本地 JWKS，生产用真实 https）。 */
    fetchJson: (url: string) => Promise<unknown>;
    /** 可注入的时钟，测试用。 */
    now?: () => number;
    /** OpenID 配置地址；自托管/测试可覆盖。 */
    openIdConfigUrl?: string;
    /** JWKS 缓存时长。密钥轮换靠"未知 kid 触发重取"兜底，所以这里可以给得比较长。 */
    jwksTtlMs?: number;
    logger?: JwtVerifierLogger;
    /** 允许的签发者额外名单（多租户部署时用）。 */
    extraIssuers?: readonly string[];
}
/** 验签失败的**封闭词表**——日志与测试都按它断言，不靠错误文本。 */
export declare const JWT_VERIFY_FAILURE_REASONS: readonly ["malformed", "unsupported_algorithm", "missing_key", "bad_signature", "bad_audience", "bad_issuer", "expired", "not_yet_valid", "keys_unavailable"];
export type JwtVerifyFailureReason = (typeof JWT_VERIFY_FAILURE_REASONS)[number];
export type JwtVerifyResult = {
    ok: true;
    appId: string;
} | {
    ok: false;
    reason: JwtVerifyFailureReason;
};
export interface BotFrameworkJwtVerifier {
    verify(authorizationHeader: string | undefined): Promise<JwtVerifyResult>;
}
export declare function createBotFrameworkJwtVerifier(options: BotFrameworkJwtVerifierOptions): BotFrameworkJwtVerifier;
//# sourceMappingURL=jwt-verifier.d.ts.map