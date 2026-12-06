// 上游 a4b44451 packages/web/src/web-remote-control/app/webRemoteControlEntry.ts
//
// Quin 适配点（相对上游，登录与官方服务排除都在这里）：
//   1. 删掉 `isWebRemoteControlOAuthCallback` 与整段 OAuth 回调分支：`/remote/v4?...&state=&code=`
//      是上游自己的登录回调落点，Quin 不迁登录，入口不再接管回调页。
//   2. 上游的取 JWT 方法（名字带上游产品前缀）→ `auth.getJwtToken()`，类型换成 `WebRemoteControlAuthPort`。
//   3. 删掉 `startLogin(provider, signal)`：它直接调 `auth.startLogin({ provider })`，provider 是
//      上游官方账号体系（zai / zai_cn / bigmodel）。需要登录时改为 `onRequireLogin()` 回调，
//      由宿主接回自己的登录入口。
//   4. `switchAccount()` 不再 `auth.logout()`：登录事实不归本模块所有，擅自登出会把同域其它
//      标签页一起踢掉（上游 401 竞态 Bugfix 说的正是这件事）。这里只上报"需要登录"。
//   5. 二维码参数走 V2 解析器（`parseWebRemoteControlV2QrParams`），不再要求 `hash`/`t` 口令对。
import type {
  WebRemoteControlDeviceListView,
  WebRemoteControlEntryConnection,
  WebRemoteControlEntryOptions,
  WebRemoteControlDeviceGroup,
} from "../contract.js";
import type { WebRemoteControlRelayV2Device } from "@quin/shared/web-remote-relay";
import { parseWebRemoteControlV2QrParams, type WebRemoteControlFailure } from "@quin/shared";
import { WebRemoteControlV2ConnectionError } from "@quin/shared/web-remote-relay";
import { groupWebRemoteControlDevices } from "../domain/webRemoteControlDeviceGroups.js";
import { readKnownDevices, rememberKnownDevices } from "./webRemoteControlKnownDevices.js";

const LAST_DEVICE_KEY = "quin-web-remote-last-device-sid";
const LAST_DEVICE_MID_KEY = "quin-web-remote-last-device-mid";

/**
 * 最近设备的自动落点：最近 SID 在线优先；否则同一台电脑（最近 MID）恰好一个在线 SID 时接上它。
 * 桌面重新注册会换 SID 并尽力删除旧 SID，因此最近 MID 缺失时只能从列表里旧 SID 的离线记录取。
 * 同 MID 多个在线 SID 时不猜测目标，交给用户在列表中选择。
 */
function resolveAutoConnectSid(
  records: readonly WebRemoteControlRelayV2Device[],
  groups: readonly WebRemoteControlDeviceGroup[],
  lastSid: string | null,
  lastMid: string | null,
): string | undefined {
  if (!lastSid && !lastMid) return undefined;
  const lastRecord = lastSid ? records.find((record) => record.device_sid === lastSid) : undefined;
  if (lastRecord?.online) return lastRecord.device_sid;
  const mid = lastMid || lastRecord?.device_mid;
  const connections = groups.find((group) => group.deviceMid === mid)?.onlineConnections ?? [];
  return connections.length === 1 ? connections[0]?.device_sid : undefined;
}

/** 这两类失败说明当前 SID 已接不上桌面，可按 MID 接续；其余失败（含 session-conflict）保持原行为。 */
const LOST_TARGET_FAILURES: ReadonlySet<WebRemoteControlFailure["reason"]> = new Set([
  "device-not-owned",
  "desktop-disconnected",
]);

/** 只负责连接前的 admission；配对后的 workspace/恢复仍归既有 bootstrap。 */
export class WebRemoteControlEntry {
  private scope = new AbortController();
  private list:
    | {
        view: WebRemoteControlDeviceListView;
        unsubscribe: () => void;
        request?: Promise<void>;
        lastSid: string | null;
        lastMid: string | null;
        acceptedJwt?: string;
        acceptedRevision?: string | null;
      }
    | undefined;

  constructor(private readonly options: WebRemoteControlEntryOptions) {}

  dispose(): void {
    this.scope.abort();
    this.list?.unsubscribe();
    this.list = undefined;
  }

  private reset(): void {
    this.dispose();
    this.scope = new AbortController();
    const jwt = this.options.auth.getJwtToken();
    const revision = this.options.auth.getSessionRevision();
    const unsubscribe = this.options.auth.subscribeSessionChange(() => {
      if (!this.matchesSession(jwt, revision)) void this.start();
    });
    this.scope.signal.addEventListener("abort", unsubscribe, { once: true });
  }

  private matchesSession(jwt: string | null, revision: string | null): boolean {
    return (
      this.options.auth.getJwtToken() === jwt &&
      this.options.auth.getSessionRevision() === revision
    );
  }

  async start(): Promise<void> {
    this.reset();
    const url = new URL(this.options.getHref());
    if (!this.options.auth.getJwtToken()) {
      this.requireLogin();
      return;
    }
    const params = parseWebRemoteControlV2QrParams(url.searchParams);
    if (!params) {
      this.options.onView({ kind: "failure", failure: { reason: "invalid-mobile-connection" } });
      return;
    }
    if (!params.deviceSid) {
      await this.openDevices(true);
      return;
    }
    this.connect({ ...params, deviceSid: params.deviceSid });
  }

  private async openDevices(autoConnect: boolean): Promise<void> {
    this.reset();
    let lastSid: string | null = null;
    let lastMid: string | null = null;
    try {
      if (autoConnect) {
        lastSid = this.options.storage.getItem(LAST_DEVICE_KEY);
        lastMid = this.options.storage.getItem(LAST_DEVICE_MID_KEY);
      }
    } catch {
      // iOS 私密模式等环境可能禁用存储；最近设备只是偏好，不阻断入口。
    }
    const account = this.options.auth.getActiveAccount() ?? undefined;
    this.list = {
      view: {
        kind: "devices",
        devices: [],
        loading: false,
        error: false,
        ...(account ? { account } : {}),
      },
      unsubscribe: this.options.subscribeVisible(() => {
        void this.refreshDevices();
      }),
      lastSid,
      lastMid,
    };
    await this.refreshDevices();
  }

  async refreshDevices(): Promise<void> {
    const list = this.list;
    if (!list) return;
    if (list.request) return list.request;
    const jwt = this.options.auth.getJwtToken();
    const revision = this.options.auth.getSessionRevision();
    if (!jwt) return this.requireLogin();
    if (list.acceptedJwt && !this.matchesSession(list.acceptedJwt, list.acceptedRevision ?? null))
      return this.start();
    const { signal } = this.scope;
    list.view = { ...list.view, loading: true, error: false };
    this.options.onView(list.view);
    list.request = (async () => {
      try {
        const devices = await this.options.devices(jwt, signal);
        if (signal.aborted) return;
        // 账号变更后的响应不能为新账号提供设备或自动连接依据。
        if (!this.matchesSession(jwt, revision)) return this.start();
        list.acceptedJwt = jwt;
        list.acceptedRevision = revision;
        // 先读缓存补全离线记录的名字/平台，再把本次在线记录写回；它们只是展示偏好，不进入 admission。
        const knownDevices = readKnownDevices(this.options.storage);
        const groups = groupWebRemoteControlDevices(devices, this.options.locale, knownDevices);
        rememberKnownDevices(this.options.storage, knownDevices, groups);
        list.view = { ...list.view, devices: groups, loading: false, error: false };
        const autoSid = resolveAutoConnectSid(devices, groups, list.lastSid, list.lastMid);
        // 自动落点只消费首次成功的列表；后续刷新不能打断用户选择。
        list.lastSid = null;
        list.lastMid = null;
        if (autoSid) this.selectDevice(autoSid);
        else this.options.onView(list.view);
      } catch (error) {
        if (signal.aborted) return;
        if (!this.matchesSession(jwt, revision)) return this.start();
        if (
          error instanceof WebRemoteControlV2ConnectionError &&
          error.reason === "auth-required"
        ) {
          this.requireLogin();
          return;
        }
        list.view = { ...list.view, loading: false, error: true };
        this.options.onView(list.view);
      } finally {
        list.request = undefined;
      }
    })();
    return list.request;
  }

  selectDevice(sid: string): void {
    if (!this.list || this.list.view.loading || this.list.view.error) return;
    if (!this.matchesSession(this.list.acceptedJwt ?? null, this.list.acceptedRevision ?? null)) {
      void this.start();
      return;
    }
    const device = this.list.view.devices
      .flatMap((group) => group.onlineConnections)
      .find((item) => item.device_sid === sid);
    if (device) this.admit(device, true);
  }

  /** 手动选择、最近设备与旧 SID 接续共用的 admission：回写 URL 与最近设备后走既有建连路径。 */
  private admit(device: WebRemoteControlRelayV2Device, canResolveLostTarget: boolean): void {
    const url = new URL(this.options.getHref());
    url.searchParams.set("sid", device.device_sid);
    url.searchParams.set("mid", device.device_mid);
    const name = device.meta.name?.trim();
    if (name) url.searchParams.set("name", name);
    else url.searchParams.delete("name");
    this.options.replaceHref(url.href);
    this.rememberDevice(device.device_sid, device.device_mid);
    this.connect(
      {
        deviceSid: device.device_sid,
        deviceMid: device.device_mid,
        deviceName: name || undefined,
        appVersion: url.searchParams.get("app_version") || undefined,
      },
      canResolveLostTarget,
    );
  }

  /**
   * Bugfix: 桌面收到 AUTH_FAILED 后会重新注册，同一台电脑（MID）换了新 SID；旧链接或已配对页面仍带旧 SID，
   * 旧实现只显示失败页，用户要手动“选择其他设备”或重新扫码。这里复用无 SID 入口的最近设备落点规则，
   * 用当前账号设备列表查一次：同 MID 恰好一个其他在线 SID 才接续，其余情况仍显示原失败页。
   */
  private async resolveLostTarget(
    params: WebRemoteControlEntryConnection["params"],
    failure: WebRemoteControlFailure,
  ): Promise<void> {
    this.reset();
    const { signal } = this.scope;
    const jwt = this.options.auth.getJwtToken();
    const revision = this.options.auth.getSessionRevision();
    if (!jwt) {
      this.requireLogin();
      return;
    }
    try {
      const devices = await this.options.devices(jwt, signal);
      if (signal.aborted) return;
      // 与列表一致：账号变更后的响应不能作为接续依据。
      if (!this.matchesSession(jwt, revision)) return this.start();
      const groups = groupWebRemoteControlDevices(
        devices,
        this.options.locale,
        readKnownDevices(this.options.storage),
      );
      const sid = resolveAutoConnectSid(
        devices,
        groups,
        params.deviceSid,
        params.deviceMid ?? null,
      );
      const device =
        sid && sid !== params.deviceSid
          ? groups
              .flatMap((group) => group.onlineConnections)
              .find((item) => item.device_sid === sid)
          : undefined;
      if (device) return this.admit(device, false);
    } catch (error) {
      if (signal.aborted) return;
      if (!this.matchesSession(jwt, revision)) return this.start();
      if (error instanceof WebRemoteControlV2ConnectionError && error.reason === "auth-required") {
        this.requireLogin();
        return;
      }
    }
    this.options.onView({ kind: "failure", failure });
  }

  async chooseOtherDevice(): Promise<void> {
    this.reset();
    const url = new URL(this.options.getHref());
    for (const key of ["sid", "mid", "name", "hash", "t"]) url.searchParams.delete(key);
    this.options.replaceHref(url.href);
    await this.openDevices(false);
  }

  private rememberDevice(sid: string, mid: string | undefined): void {
    try {
      this.options.storage.setItem(LAST_DEVICE_KEY, sid);
      if (mid) this.options.storage.setItem(LAST_DEVICE_MID_KEY, mid);
    } catch {
      // 偏好持久化失败不影响连接，也不修改按 SID 隔离的业务状态。
    }
  }

  private connect(
    params: WebRemoteControlEntryConnection["params"],
    canResolveLostTarget = true,
  ): void {
    this.reset();
    const { signal } = this.scope;
    // 接续出的连接配对前不能再接续，避免新目标立即失败时在 SID 间循环；配对成功后恢复。
    let resolveLostTarget = canResolveLostTarget;
    this.options.connect({
      params,
      signal,
      getToken: async (tokenSignal) => {
        const jwt = this.options.auth.getJwtToken();
        const revision = this.options.auth.getSessionRevision();
        if (!jwt) throw new WebRemoteControlV2ConnectionError("auth-required");
        try {
          const token = await this.options.token(jwt, tokenSignal);
          // 同JWT的新revision也必须丢弃旧请求结果，不能让旧会话继续配对。
          if (!this.matchesSession(jwt, revision))
            throw new DOMException("Session changed", "AbortError");
          return token;
        } catch (error) {
          // Bugfix: 401 只否定这次请求用的 JWT。请求在途时其他标签页写入了新 JWT，旧实现仍按 401
          // 登出，把新登录一起清掉并回登录页；这里改为可重试，transport 下一轮读取新 JWT 重新申请。
          const current = this.options.auth.getJwtToken();
          if (
            error instanceof WebRemoteControlV2ConnectionError &&
            error.reason === "auth-required" &&
            current &&
            !this.matchesSession(jwt, revision)
          )
            throw new WebRemoteControlV2ConnectionError("relay-unavailable", true);
          throw error;
        }
      },
      onPaired: () => {
        if (signal.aborted) return;
        resolveLostTarget = true;
        this.rememberDevice(params.deviceSid, params.deviceMid);
      },
      onFailure: (failure) => {
        if (signal.aborted) return;
        if (failure.reason === "auth-required") this.requireLogin();
        else if (resolveLostTarget && LOST_TARGET_FAILURES.has(failure.reason))
          void this.resolveLostTarget(params, failure);
        else this.options.onView({ kind: "failure", failure });
      },
    });
  }

  /**
   * 需要登录：上游这里会 `await auth.logout()` 并渲染登录页；Quin 只把"该登录了"交给宿主的
   * `onRequireLogin`，同时仍然发出 login 视图，保证第 2 批 UI 的既有分支可以照常显示占位。
   */
  private requireLogin(): void {
    this.reset();
    this.options.onRequireLogin?.();
    this.options.onView({ kind: "login" });
  }

  /**
   * 保留上游公开方法名，便于第 3 批切换入口时 1:1 接线（设备页"切换账号"按钮）。
   * 语义已收敛为"通知宿主需要登录"，不再触发登出。
   */
  switchAccount(): void {
    this.requireLogin();
  }
}
