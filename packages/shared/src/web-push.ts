import { z } from "zod";

/**
 * Web Push 订阅的数据合同（PRD-Luan-Work.md FR-8 的推送部分）。
 *
 * 为什么放在 shared 而不是各自的包：浏览器端（`packages/web`）产生这个对象、服务端
 * （`packages/server`）校验并存储它。**两端各写一份 schema 迟早会分叉**，而分叉的表现是
 * "浏览器觉得登记成功了、服务端静默丢掉"——因为校验失败在服务端只体现为一条 400。
 *
 * 两条口径：
 *
 * 1. **endpoint 必须是 https**：推送投递走 HTTPS（RFC 8030 §5）。http 只可能是本地测试桩，
 *    收下它等于存了一条永远发不出去的订阅。
 * 2. **keys 里两个字段都必须非空**：`auth` 与 `p256dh` 是加密必需的输入
 *    （RFC 8291 §2.1）；缺一个就意味着这条订阅根本没法用来加密。
 */

export const webPushSubscriptionSchema = z
  .object({
    endpoint: z
      .string()
      .min(1)
      .refine((value) => value.startsWith("https://"), "推送 endpoint 必须是 https"),
    keys: z
      .object({
        /** 浏览器的认证密钥（base64url，16 字节）。 */
        auth: z.string().min(1),
        /** 浏览器的公钥（base64url，未压缩点 65 字节）。 */
        p256dh: z.string().min(1),
      })
      .strict(),
  })
  .strict();
export type WebPushSubscriptionInput = z.infer<typeof webPushSubscriptionSchema>;

/** 注销订阅只需要 endpoint（它就是唯一键）。 */
export const webPushUnsubscribeSchema = z.object({ endpoint: z.string().min(1) }).strict();
export type WebPushUnsubscribeInput = z.infer<typeof webPushUnsubscribeSchema>;

/** 登记/注销/通知端点的路径常量：浏览器端与服务端共用，避免两边各写一遍字符串。 */
export const WEB_PUSH_SUBSCRIPTIONS_PATH = "/api/push/subscriptions";
export const WEB_PUSH_PUBLIC_KEY_PATH = "/api/push/public-key";
export const WEB_PUSH_NOTIFY_PATH = "/api/push/notify";

/**
 * 让服务端替浏览器扇出通知的请求体（FR-8）。
 *
 * 为什么由浏览器发起而不是服务端自己发现"任务结束"：服务端今天**没有**会话/任务终态的观察点
 * （桌面宿主的任务计数信号在另一个进程里）。渲染层已经有这个判据与成品文案，把它交给服务端扇出，
 * 就能覆盖"页面在后台、人在别处"的场景。
 *
 * **已知限制**：页面完全关闭时无人触发（判据发生在渲染层），要覆盖那种情况需要在服务端加会话终态观察点。
 */
export const webPushNotifySchema = z
  .object({
    body: z.string().min(1),
    /** 点击通知后的落点（同源相对路径；SW 侧还会再判一次同源）。 */
    url: z.string().min(1).optional(),
    title: z.string().min(1),
    /** 相同 `tag` 的通知互相替换（同一条会话的连续进度不该把通知栏塞满）。 */
    tag: z.string().min(1).optional(),
  })
  .strict();
export type WebPushNotifyInput = z.infer<typeof webPushNotifySchema>;

/**
 * 浏览器端订阅流程的失败原因（**跨层共用**）。
 *
 * 定义在这里而不是各自的包里：`packages/web` 产生它、设置页的文案按它分派——
 * 两处各写一份枚举迟早会分叉，而分叉的表现是"界面显示了一条不存在的失败原因"。
 */
export type WebPushFailureReason =
  | "denied"
  | "invalid-subscription"
  | "invalid-vapid-key"
  | "public-key-unavailable"
  | "register-failed"
  | "subscribe-failed"
  | "unsupported"
  | "unsubscribe-failed";

export type WebPushToggleResult =
  | { readonly ok: true }
  | { readonly error?: string | undefined; readonly ok: false; readonly reason: WebPushFailureReason };

/**
 * Web Push 的平台能力（PRD-Luan-Work.md FR-8 的推送部分）。
 *
 * **只有 Web/PWA 端实现**：桌面端有自己的系统通知通道，浏览器推送在桌面壳里没有意义。
 * 能力缺席时设置页不渲染这一行（而不是渲染一个点了没反应的开关）。
 */
export interface WebPushPlatformCapability {
  /** 当前环境是否具备 ServiceWorker + Notification。 */
  supported(): boolean;
  /** 浏览器当前是否已有订阅（开关的初始状态）。 */
  isEnabled(): Promise<boolean>;
  enable(): Promise<WebPushToggleResult>;
  disable(): Promise<WebPushToggleResult>;
}
