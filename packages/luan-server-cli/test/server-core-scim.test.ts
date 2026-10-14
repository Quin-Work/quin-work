import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createAccountsStore } from "@luan/services/node";
import { SCIM_MAX_RESULTS, createScimService } from "@luan/services/scim";
import { resolveServerAdminCredential } from "../src/server-core/adminCredential.js";
import { createCoreHttpServer } from "../src/server-core/http.js";
import type { CoreScimEvent } from "../src/server-core/scimAudit.js";
import { resolveScimCredential } from "../src/server-core/scimToken.js";

/**
 * SCIM 端点的 HTTP 契约（PRD-Luan-Work.md FR-9.9）。
 *
 * 这组用例的重点**不是**"能建号"，而是三件容易出错、出错又很严重的事：
 *   ① **鉴权是独立的一道**：闸门不覆盖 `/scim/*`（`isTokenProtectedPath` 只认 `/api/*`、`/ws*`），
 *      所以少了这里就是**匿名开户接口**——一个比匿名读更糟的洞；
 *   ② **共享服务器凭据不能当 SCIM 凭据用**：两者权限不同（前者是 root），
 *      混用等于把 root 交给外部目录系统；
 *   ③ **失败要能被目录识别**：冲突 409、不支持的过滤器 400（而不是"当成没过滤"返回全量，
 *      那会让目录重复建号）、停用要**立刻**踢掉既有会话。
 *
 * 注：这里的 `resolveSource` 走的是 `http.ts` 里那条真实实现（`resolveAuthSource`），
 * 所以拒绝事件里的来源是本机回环地址，断言只要求"非空字符串"。
 */

const SCIM_TOKEN = "luan-scim-test-token-0123456789";
const ADMIN_PASSWORD = "correct horse battery staple";

interface ScimErrorBody {
  detail?: string;
  schemas: string[];
  status: string;
}

interface ScimUserBody {
  active: boolean;
  id: string;
  schemas: string[];
  userName: string;
}

interface ScimListBody {
  Resources: ScimUserBody[];
  itemsPerPage: number;
  schemas: string[];
  startIndex: number;
  totalResults: number;
}

interface Harness {
  base: string;
  events: CoreScimEvent[];
  rootToken: string;
  store: ReturnType<typeof createAccountsStore>;
}

async function withServer<T>(
  run: (harness: Harness) => Promise<T>,
  options: { readonly scim?: boolean } = {},
): Promise<T> {
  const configDir = await mkdtemp(join(tmpdir(), "luan-scim-routes-"));
  const credential = await resolveServerAdminCredential({ configDir, env: {} });
  const rootToken = (await readFile(join(configDir, "server-admin-token.txt"), "utf8")).trim();
  const store = createAccountsStore({ path: ":memory:" });
  const events: CoreScimEvent[] = [];
  const scimCredential = resolveScimCredential({ env: { LUAN_SCIM_TOKEN: SCIM_TOKEN } });
  assert.ok(scimCredential, "测试凭据应能解析出来");

  const server = await createCoreHttpServer({} as never, {
    adminCredential: credential,
    host: "0.0.0.0",
    providers: {
      scim: {
        audit: { record: (event: CoreScimEvent) => events.push(event) },
        ...(options.scim === false
          ? {}
          : { credential: scimCredential, service: createScimService({ accounts: store }) }),
      },
    },
  } as never);

  try {
    return await run({ base: `http://127.0.0.1:${server.port}`, events, rootToken, store });
  } finally {
    await server.close();
    store.close();
    await rm(configDir, { force: true, recursive: true });
  }
}

const scimHeaders = (token: string = SCIM_TOKEN) => ({ authorization: `Bearer ${token}` });

const postUsers = (base: string, body: unknown, headers: Record<string, string>) =>
  fetch(`${base}/scim/v2/Users`, {
    body: JSON.stringify(body),
    headers: { "content-type": "application/scim+json", ...headers },
    method: "POST",
  });

const getUsers = (base: string, query: string, headers: Record<string, string>) =>
  fetch(`${base}/scim/v2/Users${query}`, { headers });

const patchUser = (base: string, userId: string, body: unknown, headers: Record<string, string>) =>
  fetch(`${base}/scim/v2/Users/${encodeURIComponent(userId)}`, {
    body: JSON.stringify(body),
    headers: { "content-type": "application/scim+json", ...headers },
    method: "PATCH",
  });

const deleteUser = (base: string, userId: string, headers: Record<string, string>) =>
  fetch(`${base}/scim/v2/Users/${encodeURIComponent(userId)}`, { headers, method: "DELETE" });

test("未配置 SCIM 凭据时整组端点 fail-closed：503 且一个号都不建", async () => {
  await withServer(
    async ({ base, store }) => {
      const response = await postUsers(base, { userName: "sneaky" }, scimHeaders());
      assert.equal(response.status, 503);
      const body = (await response.json()) as ScimErrorBody;
      assert.deepEqual(body.schemas, ["urn:ietf:params:scim:api:messages:2.0:Error"]);
      assert.equal(body.status, "503");
      // 未配置不等于不校验：请求体再合法也不该落库。
      assert.equal(store.listUsers().length, 0);
    },
    { scim: false },
  );
});

test("缺 token / 错 token / 共享凭据都过不去（各自 401，带 WWW-Authenticate）", async () => {
  await withServer(async ({ base, rootToken, store }) => {
    const missing = await postUsers(base, { userName: "a" }, {});
    assert.equal(missing.status, 401);
    assert.match(missing.headers.get("www-authenticate") ?? "", /^Bearer/u);

    const wrong = await postUsers(base, { userName: "a" }, scimHeaders("wrong-token-000000000000000000"));
    assert.equal(wrong.status, 401);

    // 闸门的共享凭据（root）**不是** SCIM 凭据：SCIM 的权限只到账号生命周期，
    // 拿 root 当 SCIM token 用会让"给目录配同步账号"等价于"把 root 交出去"。
    const root = await postUsers(base, { userName: "a" }, { authorization: `Bearer ${rootToken}` });
    assert.equal(root.status, 401);

    assert.equal(store.listUsers().length, 0);
  });
});

test("能力清单诚实声明：patch 支持、过滤器上限与实现同源、bulk 不支持", async () => {
  await withServer(async ({ base }) => {
    const response = await fetch(`${base}/scim/v2/ServiceProviderConfig`, { headers: scimHeaders() });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type") ?? "", /application\/scim\+json/u);
    const body = (await response.json()) as {
      bulk: { supported: boolean };
      filter: { maxResults: number; supported: boolean };
      patch: { supported: boolean };
      schemas: string[];
    };
    assert.deepEqual(body.schemas, ["urn:ietf:params:scim:schemas:core:2.0:ServiceProviderConfig"]);
    assert.equal(body.patch.supported, true);
    assert.equal(body.bulk.supported, false);
    // 声明与实现必须同源：目录按声明的上限翻页。
    assert.equal(body.filter.maxResults, SCIM_MAX_RESULTS);
  });
});

test("建号 → 过滤列表 → 停用 → 删除（删除是停用而非硬删）", async () => {
  await withServer(async ({ base, events, store }) => {
    const created = await postUsers(
      base,
      { emails: [{ primary: true, value: "ada@example.com" }], name: { formatted: "Ada" }, userName: "ada" },
      scimHeaders(),
    );
    assert.equal(created.status, 201);
    assert.match(created.headers.get("content-type") ?? "", /application\/scim\+json/u);
    const resource = (await created.json()) as ScimUserBody;
    assert.equal(resource.userName, "ada");
    assert.equal(resource.active, true);
    assert.equal(created.headers.get("location"), `${base}/scim/v2/Users/${resource.id}`);
    // 账号真的落进了账号库（SCIM 建的是**本地账号**，不是一张影子表）。
    assert.ok(store.findUserByLogin("ada"));

    // 冲突必须可与"建成功"区分，否则目录会以为人已经建好。
    const conflict = await postUsers(base, { userName: "ada" }, scimHeaders());
    assert.equal(conflict.status, 409);
    assert.equal(((await conflict.json()) as ScimErrorBody).status, "409");

    const list = await getUsers(base, `?filter=${encodeURIComponent('userName eq "ada"')}`, scimHeaders());
    assert.equal(list.status, 200);
    const listBody = (await list.json()) as ScimListBody;
    assert.equal(listBody.totalResults, 1);
    assert.equal(listBody.itemsPerPage, 1);
    assert.equal(listBody.Resources[0]?.id, resource.id);

    // 不支持的过滤器回 400，**不是**当成"没有过滤"（那会返回全量 → 目录重复建号）。
    const unsupported = await getUsers(base, `?filter=${encodeURIComponent('emails eq "ada@example.com"')}`, scimHeaders());
    assert.equal(unsupported.status, 400);
    assert.equal(((await unsupported.json()) as ScimErrorBody).status, "400");

    // 非法分页参数同样回 400，不当成缺省值。
    const badPage = await getUsers(base, "?startIndex=abc", scimHeaders());
    assert.equal(badPage.status, 400);

    const deleted = await deleteUser(base, resource.id, scimHeaders());
    assert.equal(deleted.status, 204);
    // 删除 = 停用：账号仍在（审计与历史会话需要归属），只是登不进来。
    assert.equal(store.getUser(resource.id)?.disabled, true);

    const after = await fetch(`${base}/scim/v2/Users/${resource.id}`, { headers: scimHeaders() });
    assert.equal(after.status, 200);
    assert.equal(((await after.json()) as ScimUserBody).active, false);

    assert.deepEqual(
      events.map((event) => event.reason),
      ["user_created", "user_create_conflict", "user_delete_requested"],
    );
  });
});

test("PATCH active:false 立刻撤销既有会话；幂等重放不重复记账", async () => {
  await withServer(async ({ base, events, store }) => {
    const user = await store.createUser({ password: ADMIN_PASSWORD, username: "grace" });
    const session = await store.createSession({
      password: ADMIN_PASSWORD,
      usernameOrEmail: "grace",
    });
    assert.ok(session, "会话应能建立");
    assert.ok(store.resolveSession(session.token), "建立后应能解析");

    const disabled = await patchUser(
      base,
      user.userId,
      { Operations: [{ op: "replace", value: { active: false } }], schemas: ["urn:ietf:params:scim:api:messages:2.0:PatchOp"] },
      scimHeaders(),
    );
    assert.equal(disabled.status, 200);
    assert.equal(((await disabled.json()) as ScimUserBody).active, false);
    // 「目录说停用了、用户还在线」是最要命的错法，所以停用与会话撤销必须绑在一起。
    assert.equal(store.resolveSession(session.token), undefined);
    assert.equal(store.listSessions(user.userId).length, 0);

    // 幂等重放：状态没变就不该在审计里长成第二次停用。
    const again = await patchUser(base, user.userId, { Operations: [{ op: "replace", path: "active", value: false }] }, scimHeaders());
    assert.equal(again.status, 200);
    assert.equal(events.filter((event) => event.reason === "user_deprovisioned").length, 1);

    // 恢复（active: true）单独记一条。
    const enabled = await patchUser(base, user.userId, { operations: [{ op: "replace", path: "active", value: true }] }, scimHeaders());
    assert.equal(enabled.status, 200);
    assert.equal(((await enabled.json()) as ScimUserBody).active, true, "小写 operations 也应被接受");
    assert.equal(events.filter((event) => event.reason === "user_reprovisioned").length, 1);

    // 不支持的 PATCH（改邮箱）明确拒绝，而不是静默忽略。
    const rejected = await patchUser(base, user.userId, { Operations: [{ op: "replace", path: "emails", value: [] }] }, scimHeaders());
    assert.equal(rejected.status, 400);
  });
});

test("不存在的用户 404；未实现的端点回 SCIM 信封而不是裸 404", async () => {
  await withServer(async ({ base }) => {
    const missing = await fetch(`${base}/scim/v2/Users/does-not-exist`, { headers: scimHeaders() });
    assert.equal(missing.status, 404);
    assert.equal(((await missing.json()) as ScimErrorBody).status, "404");

    // 目录会探测 /Groups；裸文本 404 会被它显示成"服务异常"，运维去查一个不存在的问题。
    const groups = await fetch(`${base}/scim/v2/Groups`, { headers: scimHeaders() });
    assert.equal(groups.status, 404);
    assert.match(groups.headers.get("content-type") ?? "", /application\/scim\+json/u);
    assert.deepEqual(((await groups.json()) as ScimErrorBody).schemas, [
      "urn:ietf:params:scim:api:messages:2.0:Error",
    ]);
  });
});
