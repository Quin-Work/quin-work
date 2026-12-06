// 上游 a4b44451 packages/web/src/web-remote-control/contract.ts
//
// Quin 适配点（相对上游）：
//   1. 上游直接引用 `#src/auth/contract.ts` 的 `WebAuthService` / `WebOAuthProviderId`；
//      Quin 的 web 包既没有该 aliases，也没有等价的鉴权契约（登录走自托管 cookie 会话，
//      `packages/web/src/auth/webAuthService.ts`）。这里把入口需要的"读会话事实"收敛成
//      `WebRemoteControlAuthPort`，登录/登出不再由本模块驱动。
//   2. 因此设备页账号行没有 OAuth provider 概念，`provider` 降级为只读展示用的可选字符串。
import type { WebRemoteControlFailure, WebRemoteControlV2QrParams } from "@quin/shared";
import type { WebRemoteControlRelayV2Device } from "@quin/shared/web-remote-relay";

export interface WebRemoteControlDeviceGroup {
  deviceMid: string;
  name?: string;
  /** relay meta.platform（darwin / win32 / linux 等），离线时回退到本机记住的平台。 */
  platform?: string;
  onlineConnections: WebRemoteControlRelayV2Device[];
}

/** 本机见过的在线设备展示信息；name / platform 至少一项非空。 */
export interface KnownDevice {
  name?: string;
  platform?: string;
}

/** 设备页账号行的只读展示资料；不是登录事实，登录门禁仍以 JWT 为准。 */
export interface WebRemoteControlDeviceListAccount {
  displayName: string;
  avatarUrl?: string;
  /** 上游是 OAuth provider 枚举（zai / zai_cn / bigmodel）；Quin 只做展示，不驱动登录。 */
  provider?: string;
}

/**
 * 入口需要的只读会话端口。
 *
 * 只读、不写入：凭据归宿主的鉴权实现所有，本模块不缓存 JWT，也不发起登录。
 * 会话变更靠 `subscribeSessionChange` 通知，回调不携带凭据。
 */
export interface WebRemoteControlAuthPort {
  getJwtToken(): string | null;
  getSessionRevision(): string | null;
  getActiveAccount(): WebRemoteControlDeviceListAccount | null;
  subscribeSessionChange(listener: () => void): () => void;
}

export type WebRemoteControlDeviceListView = {
  kind: "devices";
  devices: WebRemoteControlDeviceGroup[];
  loading: boolean;
  error: boolean;
  account?: WebRemoteControlDeviceListAccount;
};

export type WebRemoteControlEntryView =
  // `callback` 是上游 OAuth 回调分支的落点；Quin 不迁登录，入口不会再发出它，
  // 但保留类型是为了第 2 批 UI 能按同一套视图分支编译（见 webRemoteControlEntry.ts）。
  | { kind: "callback" | "login" }
  | WebRemoteControlDeviceListView
  | { kind: "failure"; failure: WebRemoteControlFailure };

export interface WebRemoteControlEntryConnection {
  params: WebRemoteControlV2QrParams & { deviceSid: string };
  signal: AbortSignal;
  getToken(signal: AbortSignal): Promise<string>;
  onPaired(): void;
  onFailure(failure: WebRemoteControlFailure): void;
}

export interface WebRemoteControlEntryOptions {
  // 浏览器 location/history/storage 经现有边界注入，不另存一份登录事实。
  auth: WebRemoteControlAuthPort;
  getHref(): string;
  replaceHref(href: string): void;
  storage: Pick<Storage, "getItem" | "setItem">;
  locale: "zh-CN" | "en-US";
  devices(jwt: string, signal: AbortSignal): Promise<WebRemoteControlRelayV2Device[]>;
  subscribeVisible(listener: () => void): () => void;
  /**
   * 需要登录时由宿主接回自己的登录入口（上游在此调用 `auth.startLogin` / `auth.logout`）。
   * 本模块只通知"该登录了"，不跳 OAuth、不携带 provider、不持有登录事实。
   */
  onRequireLogin?: () => void;
  token(jwt: string, signal: AbortSignal): Promise<string>;
  connect(connection: WebRemoteControlEntryConnection): void;
  onView(view: WebRemoteControlEntryView): void;
}

export type * from "./contracts/transport.js";
