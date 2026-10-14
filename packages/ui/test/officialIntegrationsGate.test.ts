import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  matchAllowlist,
  validateAllowlistEntries,
} from "../../../scripts/check-official-integrations.mjs";

/**
 * 官方集成残留门禁本身（PRD FR-4.14 的"无残留引用"）。
 *
 * 门禁的价值全在两件事上，所以这两个行为必须被钉住：
 *   ① **白名单之外的新引用要拦下**（否则"无残留"只是一句话）；
 *   ② **陈旧条目要报出来**（文件删了却忘了清清单 → 清单会越来越像"已经做完"的假象）。
 *
 * 另外校验白名单条目本身必须写清 kind/category/reason——它是交接口径，不是备注。
 */

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../../..");

test("白名单条目必须写清 kind / category / reason（清单是交接口径，不是备注）", () => {
  assert.deepEqual(
    validateAllowlistEntries([{ category: "x", kind: "byok", path: "a.ts", reason: "y" }]),
    [],
  );
  assert.equal(
    validateAllowlistEntries([{ path: "a.ts" }]).length,
    3,
    "缺 kind/category/reason 各报一条",
  );
  assert.match(
    validateAllowlistEntries([{ category: "x", kind: "unknown", path: "a.ts", reason: "y" }])[0] ??
      "",
    /kind/u,
  );
  assert.match(validateAllowlistEntries([{ path: "  " }]).join("\n"), /path/u);
});

test("命中匹配：白名单目录覆盖子树；未登记的文件报出来；匹配不到的条目标为陈旧", () => {
  const entries = [
    {
      category: "oauth-login",
      kind: "pending-removal",
      path: "packages/services/src/oauth/providers",
      reason: "r",
    },
    {
      category: "provider-family",
      kind: "byok",
      path: "packages/shared/src/family.ts",
      reason: "r",
    },
  ];
  const hits = [
    { file: "packages/services/src/oauth/providers/zaiProviderConfig.ts", form: "zai", line: 24 },
    { file: "packages/shared/src/family.ts", form: "zai", line: 3 },
    { file: "packages/web/src/auth/webZaiOAuthConfig.ts", form: "zai", line: 30 },
  ];
  const { stale, unmatched } = matchAllowlist(hits, entries);
  assert.deepEqual(
    unmatched.map((hit) => hit.file),
    ["packages/web/src/auth/webZaiOAuthConfig.ts"],
    "只有登记过的才放行",
  );
  assert.deepEqual(stale, [], "两条都用到了，不算陈旧");

  const { stale: stale2 } = matchAllowlist([hits[1]], entries);
  assert.deepEqual(
    stale2.map((entry) => entry.path),
    ["packages/services/src/oauth/providers"],
    "文件删了/引用没了，条目要报陈旧",
  );
});

test("真实清单：每一条都合规，且覆盖当前仓库里的全部命中", async () => {
  const allowlist = JSON.parse(
    await readFile(join(repoRoot, "scripts/official-integrations-allowlist.json"), "utf8"),
  ) as { entries: unknown[] };
  assert.deepEqual(validateAllowlistEntries(allowlist.entries), []);

  const { scanOfficialReferences } =
    (await import("../../../scripts/check-official-integrations.mjs")) as {
      scanOfficialReferences: () => Promise<{ file: string }[]>;
    };
  const hits = await scanOfficialReferences();
  const { stale, unmatched } = matchAllowlist(hits, allowlist.entries);
  assert.deepEqual(
    unmatched.map((hit) => hit.file),
    [],
    "仓库里有白名单之外的官方引用——要么删掉，要么登记并写清理由",
  );
  assert.deepEqual(
    stale.map((entry: { path: string }) => entry.path),
    [],
    "白名单里有陈旧条目（匹配不到任何引用），删掉它",
  );
  assert.ok(hits.length > 0, "扫描器本身要真的能扫到东西（否则门禁是空的）");
});
