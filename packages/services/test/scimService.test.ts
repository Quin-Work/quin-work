import assert from "node:assert/strict";
import test from "node:test";
import { createAccountsStore, type AccountsStore } from "@luan/services/node";
import { createScimService } from "../src/scim/scimService.js";
import {
  SCIM_EXTERNAL_ID_UNSUPPORTED,
  fromScimCreateUser,
  interpretScimPatch,
  parseScimFilter,
  toScimUser,
} from "../src/scim/scimUser.js";

/**
 * SCIM 账号生命周期（PRD-Luan-Work.md FR-9 的 SCIM 部分）。
 *
 * SCIM 是"企业目录来管账号"的协议，映射写错的后果是**直接改账号**：把 `active: false` 当装饰字段、
 * 或按不认识的过滤器返回全量（目录会据此重复建号）。所以这一层：
 *   - 用真实的账号 store（`:memory:`）跑，验证"停用"真的让既有会话失效；
 *   - 把"不支持就明确拒绝"逐条钉住；
 *   - 有一条显式断言：**输出里绝不含口令哈希**。
 */

const PASSWORD = "irrelevant-for-scim";

function withStore<T>(run: (store: AccountsStore) => Promise<T>): Promise<T> {
  const store = createAccountsStore({ path: ":memory:" });
  return run(store).finally(() => {
    store.close();
  });
}

async function seedUser(store: AccountsStore, username: string, email?: string) {
  return await store.createUser({
    password: PASSWORD,
    username,
    ...(email === undefined ? {} : { email }),
    displayName: `${username} 显示名`,
  });
}

test("映射：active = 未禁用；输出里**绝不含**口令哈希", async () => {
  await withStore(async (store) => {
    const user = await seedUser(store, "alice", "alice@example.com");
    const resource = toScimUser(user);
    assert.equal(resource.active, true);
    assert.equal(resource.userName, "alice");
    assert.equal(resource.id, user.userId);
    assert.deepEqual(resource.schemas, ["urn:ietf:params:scim:schemas:core:2.0:User"]);
    assert.deepEqual(resource.emails, [{ primary: true, value: "alice@example.com" }]);
    assert.equal(
      JSON.stringify(resource).includes("password"),
      false,
      "SCIM 输出里出现 password 字样就是凭据泄漏的苗头",
    );
  });
});

test("过滤器：只支持 userName eq；不认识的**报错**而不是返回全量", () => {
  assert.deepEqual(parseScimFilter(undefined), { kind: "none" });
  assert.deepEqual(parseScimFilter('userName eq "alice"'), { kind: "userName", value: "alice" });
  assert.deepEqual(parseScimFilter('  userName  eq  "alice"  '), { kind: "userName", value: "alice" });
  const external = parseScimFilter('externalId eq "abc"');
  assert.equal(external.kind, "invalid");
  assert.match(external.kind === "invalid" ? external.reason : "", new RegExp(SCIM_EXTERNAL_ID_UNSUPPORTED.slice(0, 8)));
  const other = parseScimFilter('emails.value co "example.com"');
  assert.equal(other.kind, "invalid");
});

test("PATCH：只接受 replace active（两种常见写法都认），其它明确拒绝", () => {
  assert.deepEqual(interpretScimPatch([{ op: "replace", path: "active", value: false }]), {
    active: false,
    kind: "setActive",
  });
  assert.deepEqual(interpretScimPatch([{ op: "replace", value: { active: true } }]), {
    active: true,
    kind: "setActive",
  });
  assert.equal(interpretScimPatch([{ op: "add", path: "active", value: true }]).kind, "invalid");
  assert.equal(interpretScimPatch([{ op: "replace", path: "displayName", value: "x" }]).kind, "invalid");
  assert.equal(interpretScimPatch([{ op: "replace", value: { displayName: "x" } }]).kind, "invalid");
  assert.equal(interpretScimPatch([{ op: "replace", value: { active: "yes" } }]).kind, "invalid");
});

test("创建：userName 已存在时返回 conflict（不能让目录以为建成功了）", async () => {
  await withStore(async (store) => {
    await seedUser(store, "bob");
    const scim = createScimService({ accounts: store });
    const created = await scim.create({ userName: "carol" });
    assert.equal(created.ok, true);

    const conflict = await scim.create({ userName: "carol" });
    assert.equal(conflict.ok, false);
    assert.equal(conflict.ok === false ? conflict.status : 0, 409);
    assert.match(conflict.ok === false ? conflict.reason : "", /已存在/u);
  });
});

test("创建：目录预置停用账号（active: false）也必须真的停用", async () => {
  await withStore(async (store) => {
    const scim = createScimService({ accounts: store });
    const created = await scim.create({ active: false, userName: "dave" });
    assert.equal(created.ok, true);
    assert.equal(created.ok === true ? created.value.active : true, false, "预置停用不能建出一个能登录的账号");
    assert.equal(store.findUserByLogin("dave")?.disabled, true);
  });
});

test("停用：PATCH active=false 会停用并撤销既有会话（目录说停用了就不能还在线）", async () => {
  await withStore(async (store) => {
    const user = await seedUser(store, "erin", "erin@example.com");
    const session = await store.createSession({
      password: PASSWORD,
      usernameOrEmail: "erin@example.com",
    });
    assert.ok(session, "先建一个有效会话");
    assert.ok(store.resolveSession(session.token), "会话此时应当有效");

    const scim = createScimService({ accounts: store });
    const patched = await scim.patch(user.userId, [{ op: "replace", path: "active", value: false }]);
    assert.equal(patched.ok, true);
    assert.equal(patched.ok === true ? patched.value.active : true, false);
    assert.equal(store.resolveSession(session.token), undefined, "停用后既有会话必须失效");
    assert.equal(store.listSessions(user.userId).length, 0, "会话应当被撤销而不是留着");
  });
});

test("DELETE：停用而非硬删（审计与历史会话要有归属）", async () => {
  await withStore(async (store) => {
    const user = await seedUser(store, "frank");
    const scim = createScimService({ accounts: store });
    const removed = await scim.delete(user.userId);
    assert.equal(removed.ok, true);
    const after = store.getUser(user.userId);
    assert.ok(after, "账号行仍然存在（不是硬删）");
    assert.equal(after.disabled, true);
  });
});

test("列表：分页按 SCIM 约定（startIndex 从 1 开始），totalResults 是过滤后的总数", async () => {
  await withStore(async (store) => {
    for (const name of ["u1", "u2", "u3"]) await seedUser(store, name);
    const scim = createScimService({ accounts: store });

    const firstPage = scim.list({ count: 2, startIndex: 1 });
    assert.equal(firstPage.ok, true);
    assert.equal(firstPage.ok === true ? firstPage.value.totalResults : 0, 3);
    assert.equal(firstPage.ok === true ? firstPage.value.itemsPerPage : 0, 2);
    assert.equal(firstPage.ok === true ? firstPage.value.startIndex : 0, 1);

    const secondPage = scim.list({ count: 2, startIndex: 3 });
    assert.equal(secondPage.ok === true ? secondPage.value.itemsPerPage : 0, 1);

    // 按 userName 过滤只回那一个；总数也跟着变。
    const filtered = scim.list({ filter: 'userName eq "u2"' });
    assert.equal(filtered.ok === true ? filtered.value.totalResults : 0, 1);
    assert.equal(filtered.ok === true ? filtered.value.Resources[0]?.userName : "", "u2");
  });
});

test("列表：不支持的过滤器返回 400 类错误（不是空结果、也不是全量）", async () => {
  await withStore(async (store) => {
    await seedUser(store, "u1");
    const scim = createScimService({ accounts: store });
    const bad = scim.list({ filter: "userName sw \"u\"" });
    assert.equal(bad.ok, false);
    assert.equal(bad.ok === false ? bad.status : 0, 400);
  });
});

test("创建体解析：name.formatted 与首选邮箱优先（SCIM 客户端的两种写法）", () => {
  const parsed = fromScimCreateUser({
    emails: [{ primary: false, value: "secondary@example.com" }, { primary: true, value: "primary@example.com" }],
    name: { formatted: "正式 姓名" },
    userName: "  gina  ",
  });
  assert.deepEqual(parsed, {
    active: true,
    displayName: "正式 姓名",
    email: "primary@example.com",
    username: "gina",
  });
});

test("get：不存在的用户给 404 类错误（不是空对象）", async () => {
  await withStore(async (store) => {
    const scim = createScimService({ accounts: store });
    const missing = scim.get("does-not-exist");
    assert.equal(missing.ok, false);
    assert.equal(missing.ok === false ? missing.status : 0, 404);
  });
});
