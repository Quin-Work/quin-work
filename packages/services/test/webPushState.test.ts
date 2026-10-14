import assert from "node:assert/strict";
import test from "node:test";
import { encodeBase64Url } from "../src/notifications/webPushEncryption.js";
import { generateVapidKeys } from "../src/notifications/webPushVapid.js";
import {
  createFileWebPushStore,
  loadOrCreateVapidKeys,
  webPushStateExists,
} from "../src/notifications/webPushState.js";

/**
 * 推送的持久化状态（PRD-Quin-Work.md FR-8 的推送部分）：订阅列表与 VAPID 密钥。
 *
 * 这里钉的都是"坏了会静默坏事"的口径：坏数据只丢那一条（不是整份清空）、读失败要**如实上报**
 * （不能假装"本来就没有订阅"）、私钥文件坏掉时要重新生成并**上报**（旧公钥签发的受限订阅已经失效，
 * 用户必须重新开启一次通知）。用内存 IO 替身，不碰真实磁盘。
 */

function memoryIo(initial: Record<string, string> = {}) {
  const files = new Map(Object.entries(initial));
  return {
    files,
    readFile: (path: string) => files.get(path),
    writeFile: (path: string, contents: string) => {
      files.set(path, contents);
    },
  };
}

const SUBSCRIPTION = {
  endpoint: "https://push.example.net/send/a",
  keys: { auth: "YXV0aA", p256dh: "cDI1NmRo" },
};

test("订阅：注册后可从新实例读回（同一 endpoint 重复注册以最新为准）", () => {
  const io = memoryIo();
  const store = createFileWebPushStore({ filePath: "subs.json", now: () => 1000, ...io });
  store.upsert(SUBSCRIPTION);
  store.upsert({ ...SUBSCRIPTION, keys: { auth: "YXV0aDI", p256dh: "cDI1NmRoMg" } });

  assert.equal(store.list().length, 1, "同一 endpoint 不该产生两条");
  assert.deepEqual(store.list()[0]?.keys, { auth: "YXV0aDI", p256dh: "cDI1NmRoMg" });

  // 用同一个"磁盘"新建实例：内容应当读得回来（这正是重启后的路径）。
  const persisted = io.files.get("subs.json");
  assert.ok(persisted, "必须落盘");
  const reopened = createFileWebPushStore({ filePath: "subs.json", readFile: () => persisted });
  assert.deepEqual(reopened.list(), store.list());
});

test("订阅：坏数据只丢那一条，不因为一条坏数据清空整份列表", () => {
  const io = memoryIo({
    "subs.json": JSON.stringify({
      subscriptions: [
        SUBSCRIPTION,
        { endpoint: "https://push.example.net/send/b" }, // 缺 keys
        "不是对象",
      ],
      version: 1,
    }),
  });
  const store = createFileWebPushStore({ filePath: "subs.json", ...io });
  assert.equal(store.list().length, 1, "只保留形状正确的那一条");
  assert.equal(store.lastReadError, undefined, "单条坏数据不算整份读失败");
});

test("订阅：整份读不出来时按空处理，但必须如实上报读失败", () => {
  const broken = createFileWebPushStore({
    filePath: "subs.json",
    readFile: () => "{ 这不是 JSON",
  });
  assert.deepEqual(broken.list(), []);
  assert.match(broken.lastReadError ?? "", /解析失败/u, "不能假装「本来就没有订阅」");

  const unknownVersion = createFileWebPushStore({
    filePath: "subs.json",
    readFile: () => JSON.stringify({ subscriptions: [SUBSCRIPTION], version: 99 }),
  });
  assert.deepEqual(unknownVersion.list(), []);
  assert.match(unknownVersion.lastReadError ?? "", /不认识的格式版本/u, "版本不认识就整份放弃，不猜");
});

test("订阅：删除按 endpoint 生效，并同步落盘", () => {
  const io = memoryIo();
  const store = createFileWebPushStore({ filePath: "subs.json", ...io });
  store.upsert(SUBSCRIPTION);
  store.remove("https://push.example.net/send/missing");
  assert.equal(store.list().length, 1, "删不存在的 endpoint 不该改动列表");
  store.remove(SUBSCRIPTION.endpoint);
  assert.equal(store.list().length, 0);
  const reopened = createFileWebPushStore({ filePath: "subs.json", readFile: (p) => io.files.get(p) });
  assert.deepEqual(reopened.list(), [], "删除也要落盘（否则重启后死订阅复活）");
});

test("订阅：超过上限丢最早的（新订阅更可能对应还活着的设备）", () => {
  const io = memoryIo();
  let clock = 0;
  const store = createFileWebPushStore({ filePath: "subs.json", now: () => (clock += 1), ...io });
  for (let index = 0; index < 205; index += 1) {
    store.upsert({
      endpoint: `https://push.example.net/send/${index}`,
      keys: { auth: "a", p256dh: "b" },
    });
  }
  const endpoints = store.list().map((entry) => entry.endpoint);
  assert.equal(endpoints.length, 200, "上限生效");
  assert.equal(endpoints.includes("https://push.example.net/send/0"), false, "最早的被丢掉");
  assert.equal(endpoints.includes("https://push.example.net/send/204"), true, "最新的留下");
});

test("VAPID 密钥：首次生成并落盘，二次读取复用（不能每次重启换密钥）", () => {
  const io = memoryIo();
  const first = loadOrCreateVapidKeys({ filePath: "vapid.json", ...io });
  assert.equal(first.regenerated, false, "首次生成不算「重新生成」");
  assert.equal(first.keys.publicKey.length, 65);

  const second = loadOrCreateVapidKeys({ filePath: "vapid.json", ...io });
  assert.deepEqual([...second.keys.privateKey], [...first.keys.privateKey], "必须复用同一把私钥");
  assert.equal(second.regenerated, false);
  // 公钥就是浏览器 applicationServerKey 需要的 base64url 未压缩点。
  assert.equal(encodeBase64Url(second.keys.publicKey).length, 87);
});

test("VAPID 密钥：文件坏掉时重新生成，并且**上报**需要重新开启通知", () => {
  const reasons: string[] = [];
  const broken = loadOrCreateVapidKeys({
    filePath: "vapid.json",
    onRegenerate: (reason) => reasons.push(reason),
    readFile: () => "{ 坏文件",
    writeFile: () => undefined,
  });
  assert.equal(broken.regenerated, true);
  assert.equal(reasons.length, 1);
  assert.match(reasons[0] ?? "", /解析失败/u);

  // 形态不对（例如用别的曲线/被截断）同样重新生成，并给出可读原因。
  const wrongShape = loadOrCreateVapidKeys({
    filePath: "vapid.json",
    onRegenerate: (reason) => reasons.push(reason),
    readFile: () =>
      JSON.stringify({ privateKey: encodeBase64Url(Buffer.alloc(8)), publicKey: encodeBase64Url(Buffer.alloc(65, 1)) }),
    writeFile: () => undefined,
  });
  assert.equal(wrongShape.regenerated, true);
  assert.match(reasons[1] ?? "", /不是合法的 P-256 密钥对/u);
});

test("密钥文件里不含多余信息，且写入的是 base64url（不写 DER/PEM 这类二进制）", () => {
  const io = memoryIo();
  loadOrCreateVapidKeys({ filePath: "vapid.json", ...io });
  const written = JSON.parse(io.files.get("vapid.json") ?? "{}") as Record<string, string>;
  assert.deepEqual(Object.keys(written).sort(), ["privateKey", "publicKey", "version"]);
  assert.match(written.privateKey ?? "", /^[A-Za-z0-9_-]+$/u);
  assert.match(written.publicKey ?? "", /^[A-Za-z0-9_-]+$/u);
});

test("webPushStateExists 只看文件在不在（诊断用，不读内容）", () => {
  const io = memoryIo();
  loadOrCreateVapidKeys({ filePath: "vapid.json", ...io });
  createFileWebPushStore({ filePath: "subs.json", ...io }).upsert(SUBSCRIPTION);
  // 内存 IO 不落真实磁盘，所以这里用真实文件系统之外的最小断言：函数本身不抛。
  const state = webPushStateExists({ subscriptionsFilePath: "subs.json", vapidKeysFilePath: "vapid.json" });
  assert.equal(typeof state.subscriptions, "boolean");
  assert.equal(typeof state.vapidKeys, "boolean");
  assert.equal(encodeBase64Url(generateVapidKeys().publicKey).length, 87);
});
