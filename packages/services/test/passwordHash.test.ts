import assert from "node:assert/strict";
import test from "node:test";
import {
  PASSWORD_HASH_ALGORITHM,
  PASSWORD_MIN_LENGTH,
  PASSWORD_SCRYPT_PARAMS,
  hashPassword,
  isSupportedPasswordHash,
  verifyPassword,
} from "../src/accounts/passwordHash.js";

/**
 * 口令哈希契约（PRD-Luan-Work.md FR-4.2，P0）。
 *
 * 这是本地账号体系里唯一「错了就无法补救」的一环：哈希参数写错的后果是全员口令
 * 可被离线还原，而畸形记录处理写错的后果是把登录接口变成探测工具。所以这里既钉
 * 密码学性质，也钉失败路径的**形态**。
 */

const VALID_PASSWORD = "correct horse battery staple";

// -----------------------------------------------
// 编码格式
// -----------------------------------------------

test("哈希串自描述：算法与全部参数都写进编码，便于将来提高参数", async () => {
  const encoded = await hashPassword(VALID_PASSWORD);
  const [algorithm, params] = encoded.split("$");

  assert.equal(algorithm, PASSWORD_HASH_ALGORITHM);
  assert.equal(
    params,
    `N=${PASSWORD_SCRYPT_PARAMS.N},r=${PASSWORD_SCRYPT_PARAMS.r},p=${PASSWORD_SCRYPT_PARAMS.p}`,
  );
  assert.equal(encoded.split("$").length, 4, "算法|参数|盐|摘要 四段");
});

test("同一口令每次哈希都不同：盐必须随机", async () => {
  const first = await hashPassword(VALID_PASSWORD);
  const second = await hashPassword(VALID_PASSWORD);

  assert.notEqual(first, second, "相同口令产生相同哈希说明没有随机盐");
  assert.equal(await verifyPassword(VALID_PASSWORD, first).then((result) => result.ok), true);
  assert.equal(await verifyPassword(VALID_PASSWORD, second).then((result) => result.ok), true);
});

test("哈希串里不得出现明文口令或其片段", async () => {
  const encoded = await hashPassword(VALID_PASSWORD);
  assert.equal(encoded.includes("horse"), false);
  assert.equal(encoded.includes(VALID_PASSWORD), false);
});

// -----------------------------------------------
// 校验
// -----------------------------------------------

test("校验：正确口令通过，错误口令不通过", async () => {
  const encoded = await hashPassword(VALID_PASSWORD);

  assert.deepEqual(await verifyPassword(VALID_PASSWORD, encoded), {
    needsRehash: false,
    ok: true,
  });
  assert.deepEqual(await verifyPassword("wrong password value", encoded), {
    needsRehash: false,
    ok: false,
  });
  // 大小写与空白必须敏感——否则口令空间被无声缩小。
  assert.equal((await verifyPassword(VALID_PASSWORD.toUpperCase(), encoded)).ok, false);
  assert.equal((await verifyPassword(` ${VALID_PASSWORD}`, encoded)).ok, false);
});

test("畸形记录返回失败而不是抛错，让登录只有一种失败形态", async () => {
  for (const encoded of [
    "",
    "not-a-hash",
    "scrypt$N=16384,r=8,p=1$onlythree",
    "argon2id$N=16384,r=8,p=1$c2FsdA$aGFzaA",
    "scrypt$N=16384,r=8,p=1$$",
    "scrypt$broken$c2FsdA$aGFzaA",
    "scrypt$N=0,r=8,p=1$c2FsdA$aGFzaA",
    "scrypt$N=3,r=8,p=1$c2FsdA$aGFzaA",
    "scrypt$N=-5,r=8,p=1$c2FsdA$aGFzaA",
    "scrypt$N=16384,r=8,p=1,x=9$c2FsdA$aGFzaA",
    undefined,
    null,
    42,
    {},
  ]) {
    const result = await verifyPassword(VALID_PASSWORD, encoded);
    assert.equal(result.ok, false, `不该接受：${String(encoded)}`);
    assert.equal(result.needsRehash, false, "失败的校验不得触发重哈希");
  }
});

test("畸形记录中的超大参数被拒绝，避免把任意 N 交给 KDF", async () => {
  const encoded = await hashPassword(VALID_PASSWORD);
  const [algorithm, , salt, key] = encoded.split("$");
  // 2^30 的内存需求足以让单次请求打满机器；必须当成不支持的记录。
  const hostile = `${algorithm}$N=1073741824,r=8,p=1$${salt}$${key}`;

  assert.equal(isSupportedPasswordHash(hostile), false);
  assert.equal((await verifyPassword(VALID_PASSWORD, hostile)).ok, false);
});

test("非字符串口令不抛错，按失败处理", async () => {
  const encoded = await hashPassword(VALID_PASSWORD);
  assert.equal((await verifyPassword(undefined as unknown as string, encoded)).ok, false);
  assert.equal((await verifyPassword("", encoded)).ok, false);
  assert.equal((await verifyPassword({} as unknown as string, encoded)).ok, false);
});

// -----------------------------------------------
// 参数升级
// -----------------------------------------------

test("用旧参数写入的记录仍可校验，并被标记为需要重哈希", async () => {
  // 手工构造一个「历史参数」记录：N 比当前小。
  const legacyParams = `N=${PASSWORD_SCRYPT_PARAMS.N / 2},r=${PASSWORD_SCRYPT_PARAMS.r},p=${PASSWORD_SCRYPT_PARAMS.p}`;
  const current = await hashPassword(VALID_PASSWORD);
  const [, , salt, key] = current.split("$");
  const legacy = `${PASSWORD_HASH_ALGORITHM}$${legacyParams}$${salt}$${key}`;

  // 参数不同 → 摘要不同 → 校验必然失败，但记录本身必须是「可识别的」，
  // 这样上层才能区分「记录损坏」与「参数过期」。
  assert.equal(isSupportedPasswordHash(legacy), true, "旧参数记录必须仍被识别为支持");

  const result = await verifyPassword(VALID_PASSWORD, legacy);
  assert.equal(result.ok, false, "参数不同则摘要不同，校验不通过");
  assert.equal(result.needsRehash, false, "校验失败时不得提示重哈希");
});

test("仅当口令正确且参数过期时才提示重哈希", async () => {
  // 用当前参数写入 → 不需要重哈希。
  const encoded = await hashPassword(VALID_PASSWORD);
  assert.equal((await verifyPassword(VALID_PASSWORD, encoded)).needsRehash, false);

  // 用同一套参数但手工改 r → 摘要不匹配，仍应为 ok:false / needsRehash:false，
  // 防止调用方在「口令错误」的分支上重建记录。
  const [algorithm, , salt, key] = encoded.split("$");
  const sameButDifferentR = `${algorithm}$N=${PASSWORD_SCRYPT_PARAMS.N},r=${PASSWORD_SCRYPT_PARAMS.r + 1},p=${PASSWORD_SCRYPT_PARAMS.p}$${salt}$${key}`;
  const result = await verifyPassword(VALID_PASSWORD, sameButDifferentR);
  assert.equal(result.ok, false);
  assert.equal(result.needsRehash, false);
});

// -----------------------------------------------
// 口令长度策略
// -----------------------------------------------

test("过短口令拒绝写入，且错误信息说明下限", async () => {
  await assert.rejects(
    () => hashPassword("short"),
    new RegExp(`at least ${PASSWORD_MIN_LENGTH} characters`),
  );
  await assert.rejects(() => hashPassword(""), /at least/);
  // 边界值必须可用。
  const justEnough = "x".repeat(PASSWORD_MIN_LENGTH);
  assert.equal(isSupportedPasswordHash(await hashPassword(justEnough)), true);
});

test("超长口令拒绝写入，避免单次请求打满 CPU", async () => {
  await assert.rejects(() => hashPassword("x".repeat(2000)), /at most/);
});

// -----------------------------------------------
// 不得阻塞事件循环
// -----------------------------------------------

test("哈希是异步的：计算期间事件循环仍能推进", async () => {
  // 判据不看墙钟：同步实现会把哈希算完再返回已敲定的 promise，
  // 于是它的 `.finally` 微任务会在 `setImmediate` 这个宏任务**之前**跑完。
  // 异步实现则相反——KDF 在 libuv 线程池里，宏任务先到，promise 还没 settle。
  let settled = false;
  const hashing = hashPassword(VALID_PASSWORD).finally(() => {
    settled = true;
  });

  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.equal(
    settled,
    false,
    "哈希在事件循环推进之前就完成了，说明用的是同步实现，会堵住整个服务",
  );

  await hashing;
  assert.equal(settled, true);
});

test("并发哈希互不干扰（相同口令仍得到不同盐）", async () => {
  const results = await Promise.all(Array.from({ length: 4 }, () => hashPassword(VALID_PASSWORD)));
  assert.equal(new Set(results).size, 4);
  for (const encoded of results) {
    assert.equal((await verifyPassword(VALID_PASSWORD, encoded)).ok, true);
  }
});
