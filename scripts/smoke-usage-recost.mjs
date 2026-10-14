/**
 * v4/usage/recost 的真机冒烟：直接对桌面端实际使用的 agent 二进制发一条协议请求。
 *
 * 为什么不用真库：桌面端正在跑同一份 session 库，冒烟只验证"协议 → handler → 账本"这条链
 * 通不通，对一份拷贝跑更安全（跑完即删）。
 */
import { spawn } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync, existsSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

const AGENT = process.argv[2];
if (!AGENT) throw new Error("usage: node smoke-usage-recost.mjs <path-to-luan.cjs>");

const dir = mkdtempSync(join(tmpdir(), "luan-recost-smoke-"));
const liveDb = join(homedir(), ".luan", "cli", "db", "db.sqlite");
const dbPath = join(dir, "db.sqlite");
if (existsSync(liveDb)) copyFileSync(liveDb, dbPath);

const child = spawn(process.execPath, [AGENT, "agent-server", "--stdio"], {
  env: { ...process.env, LUAN_SESSION_DB_PATH: dbPath },
  stdio: ["pipe", "pipe", "pipe"],
});

let buffer = "";
const responses = new Map();
child.stdout.on("data", (chunk) => {
  buffer += chunk.toString("utf8");
  let index;
  while ((index = buffer.indexOf("\n")) >= 0) {
    const line = buffer.slice(0, index).trim();
    buffer = buffer.slice(index + 1);
    if (line === "") continue;
    let frame;
    try {
      frame = JSON.parse(line);
    } catch {
      console.log("[non-json stdout]", line.slice(0, 200));
      continue;
    }
    if (frame.id !== undefined && ("result" in frame || "error" in frame)) {
      responses.set(frame.id, frame);
      console.log(`[response ${frame.id}]`, JSON.stringify(frame).slice(0, 600));
    }
  }
});
child.stderr.on("data", (chunk) => {
  const text = chunk.toString("utf8").trim();
  if (text) console.log("[stderr]", text.split("\n").slice(-3).join(" | ").slice(0, 300));
});

const send = (id, method, params) =>
  child.stdin.write(`${JSON.stringify({ id, method, params })}\n`);

const waitFor = (id, ms) =>
  new Promise((resolve) => {
    const started = Date.now();
    const timer = setInterval(() => {
      if (responses.has(id) || Date.now() - started > ms) {
        clearInterval(timer);
        resolve(responses.get(id) ?? null);
      }
    }, 200);
  });

try {
  // 1) 只出计划：shape 与"缺省不写"一起验。
  send(1, "v4/usage/recost", {});
  const planned = await waitFor(1, 60_000);
  // 2) 未知字段必须被拒（写通道 strict）。
  send(2, "v4/usage/recost", { dryRun: true });
  const rejected = await waitFor(2, 60_000);
  // 3) 用量快照要带逐日成本字段（FR-10.6 的日/月预算靠它取数）。
  send(3, "v4/usage/stats", { range: "all", timeZone: "Asia/Shanghai" });
  const stats = await waitFor(3, 60_000);

  console.log("--- verdict");
  console.log("plan:", planned ? (planned.error ? "ERROR" : "ok") : "no response");
  console.log("strict:", rejected?.error ? "rejected" : "NOT rejected");
  const firstDay = stats?.result?.dailyModelUsage?.[0];
  console.log(
    "daily cost fields:",
    firstDay === undefined
      ? "no day rows"
      : `costTotal=${String(firstDay.costTotal)} costUnknownCount=${String(firstDay.costUnknownCount)}`,
  );
} finally {
  child.kill();
  try {
    rmSync(dir, { force: true, recursive: true });
  } catch {
    /* 临时目录清不掉不影响结论 */
  }
}
