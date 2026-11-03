export type UsageBalanceUnavailableReason =
  | "no_plan"
  | "auth_failed"
  | "unsupported"
  | "parse_error"
  | "network";

/** fetchJson 的失败约定：收到 HTTP 响应时带数字 status；传输层失败（DNS/超时/中断）不带 status。 */
export interface UsageFetchError extends Error {
  readonly status?: number;
}

export interface UsageBalanceWindow {
  label: string;
  usedPct?: number;
  remaining?: number;
  resetAt?: number;
}

export interface UsageBalanceSnapshot {
  providerId: string;
  adapterId: string;
  kind: "plan" | "balance";
  windows?: UsageBalanceWindow[];
  balance?: { amount: number; currency: string };
  fetchedAt: number;
  stale?: boolean;
  unavailableReason?: UsageBalanceUnavailableReason;
}

export type UsageCredentialMode = "reuse-api-key" | "dedicated" | "account-oauth";

/** 主凭据的 Authorization 组装方式。 */
export type UsageAuthScheme = "bearer" | "raw";

/** 查询额度时使用的凭据。 */
export interface UsageQueryCredential {
  /** 主凭据：apiKey / OAuth access token / 控制台 Cookie。 */
  token: string;
  /**
   * Authorization 组装方式，缺省 `"bearer"`（`Bearer <token>`）。
   * BigModel / Z.ai 账号业务接口要求裸 token（`"raw"`），套 Bearer 会被判未登录。
   */
  scheme?: UsageAuthScheme;
  /** 适配器声明的附加凭据（如 userId、accessKeyId、secretAccessKey），键名与 credentialFields 对应。 */
  extras?: Readonly<Record<string, string>>;
}

export interface UsageBalanceAdapter {
  id: string;
  label: string;
  credential: UsageCredentialMode;
  credentialFields?: Array<
    "apiKey" | "accessKeyId" | "secretAccessKey" | "cookie" | "userId" | "serviceToken"
  >;
  matches(ctx: { providerId: string; templateId?: string; baseUrl?: string }): boolean;
  query(ctx: {
    providerId: string;
    baseUrl?: string;
    credential: UsageQueryCredential;
    fetchJson: (
      url: string,
      init: { method?: "GET" | "POST"; headers: Record<string, string>; body?: string },
    ) => Promise<unknown>;
  }): Promise<UsageBalanceSnapshot>;
}
