/**
 * 通知（推送）模块的对外入口。
 *
 * 单独一个 barrel 是**为了满足 400 行限制**：根 `src/index.ts` 已经接近上限，而推送这条线有
 * 三块（载荷加密 / VAPID 签名 / 发送器）共二十多个导出。放这里也让"通知相关能力"一眼可查。
 *
 * 三块的分工与规范依据：
 * - `webPushEncryption`：RFC 8188（`aes128gcm` 内容编码）+ RFC 8291（密钥协商与载荷加密）；
 * - `webPushVapid`：RFC 8292（`Authorization: vapid t=...,k=...` 的 JWT 与密钥）；
 * - `webPushSender`：RFC 8030（投递请求：TTL / 状态分类 / 重试语义）。
 */

export {
  assertP256PublicKey,
  decodeBase64Url,
  deriveWebPushIkm,
  encodeBase64Url,
  encryptAes128GcmRecord,
  encryptWebPushPayload,
  generateSenderKeyPair,
  WEB_PUSH_DEFAULT_RECORD_SIZE,
} from "./webPushEncryption.js";
export type {
  Aes128GcmRecord,
  Aes128GcmRecordInput,
  EcKeyPairBytes,
  EncryptedWebPushPayload,
  EncryptWebPushPayloadInput,
} from "./webPushEncryption.js";

export {
  VAPID_DEFAULT_TOKEN_TTL_SECONDS,
  VAPID_MAX_TOKEN_TTL_SECONDS,
  assertAudienceIsOrigin,
  assertTokenLifetime,
  buildVapidAuthorization,
  buildVapidJwt,
  defaultVapidExpiry,
  generateVapidKeys,
  pushServiceOrigin,
} from "./webPushVapid.js";
export type { VapidKeys, VapidTokenInput } from "./webPushVapid.js";

export { WEB_PUSH_DEFAULT_TTL_SECONDS, classifyWebPushStatus, sendWebPush } from "./webPushSender.js";
export type {
  SendWebPushInput,
  WebPushFailureReason,
  WebPushRequest,
  WebPushRequestInit,
  WebPushResponse,
  WebPushResponseHeaders,
  WebPushSendResult,
  WebPushSubscription,
  WebPushUrgency,
} from "./webPushSender.js";

export {
  WEB_PUSH_SUBSCRIPTIONS_FILE_NAME,
  WEB_PUSH_VAPID_FILE_NAME,
  createEphemeralVapidKeys,
  createFileWebPushStore,
  loadOrCreateVapidKeys,
  resolveWebPushPaths,
  webPushStateExists,
} from "./webPushState.js";
export type { LoadVapidKeysResult, StoredWebPushSubscription, WebPushStore } from "./webPushState.js";

export { createWebPushService } from "./webPushService.js";
export type {
  CreateWebPushServiceInput,
  WebPushSendSummary,
  WebPushService,
} from "./webPushService.js";

export {
  WEB_PUSH_TASK_FINISHED_KIND,
  buildTaskFinishedPushPayload,
  createWebPushNotifier,
  shouldNotifyTaskFinished,
} from "./webPushNotifier.js";
export type { WebPushNotifier } from "./webPushNotifier.js";
