import assert from "node:assert/strict";
import test from "node:test";
import { resolvePersona } from "../src/app/persona.js";

/**
 * 称呼与身份的合并（PRD-Quin-Work.md N7）。
 *
 * 关键性质是**逐字段合并**而不是整体覆盖：用户可能只在配置文件里写了称呼，
 * 而某次调用只想临时改语气——整体覆盖会让"改语气"顺手把称呼抹掉，
 * 而那种丢失要等模型下一句话称呼变了才会被发现。
 */

test("两边都没配：返回 undefined（没有 persona 段可注入）", () => {
  assert.equal(resolvePersona(undefined, undefined), undefined);
  assert.equal(resolvePersona({}, undefined), undefined);
  assert.equal(resolvePersona(undefined, {}), undefined);
});

test("调用方显式给的优先，但配置文件里的其他字段保留", () => {
  assert.deepEqual(
    resolvePersona({ autonomy: "act-first" }, { assistantName: "Quin Work", userName: "老板" }),
    { assistantName: "Quin Work", autonomy: "act-first", userName: "老板" },
  );
});

test("同名字段：调用方覆盖配置文件", () => {
  assert.deepEqual(resolvePersona({ tone: "concise" }, { tone: "warm" }), { tone: "concise" });
});

test("空串/未定义不算配置：不能把已有称呼清成空", () => {
  assert.deepEqual(
    resolvePersona({ userName: "" }, { userName: "老板" }),
    { userName: "老板" },
    "空串不是'改称呼'，而是'这次没指定'",
  );
  assert.deepEqual(resolvePersona({ userName: undefined }, { tone: "warm" }), { tone: "warm" });
});
