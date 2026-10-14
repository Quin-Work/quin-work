import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  buildEvolutionProposeArgs,
  runEvolutionProposeOnce,
} from "../src/evolution/evolutionProposeCommand.js";

/**
 * 自动进化的**执行**（PRD FR-18.E9）：宿主怎么把这一轮跑起来。
 *
 * 用假子进程，因此能逐条验：参数显式给 `--root`（不靠 cwd 猜）、走的是 `propose --via-agent`
 * （**不是** `cycle`——它自己不发模型请求，本地对真 CLI 验过）、成功时从 JSON 读回落盘数、
 * 非零退出把 stderr 原话带出来、超时必杀且不当作成功。
 * 真跑一轮要模型与凭据，那是集成验证的事，不在单测里假装。
 */

interface FakeChildOptions {
  readonly closeCode?: number | null;
  readonly emitError?: Error;
  readonly stderr?: string;
  readonly stdout?: string;
  /** 不等事件，直接挂住（用来测超时）。 */
  readonly stall?: boolean;
}

function fakeSpawn(options: FakeChildOptions = {}) {
  const calls: { args: readonly string[]; command: string; cwd: string | undefined }[] = [];
  let killed = 0;
  const spawnImpl = ((command: string, args: readonly string[], spawnOptions: { cwd?: string }) => {
    calls.push({ args, command, cwd: spawnOptions?.cwd });
    const child = new EventEmitter() as EventEmitter & {
      kill: () => void;
      stderr: EventEmitter;
      stdout: EventEmitter;
    };
    child.stdout = new EventEmitter();
    child.stderr = new EventEmitter();
    child.kill = () => {
      killed += 1;
      child.emit("close", null);
    };
    if (!options.stall) {
      setImmediate(() => {
        if (options.stdout !== undefined) child.stdout.emit("data", options.stdout);
        if (options.stderr !== undefined) child.stderr.emit("data", options.stderr);
        if (options.emitError !== undefined) {
          child.emit("error", options.emitError);
          return;
        }
        child.emit("close", options.closeCode ?? 0);
      });
    }
    return child;
  }) as unknown as Parameters<typeof runEvolutionProposeOnce>[0]["spawnImpl"];
  return { calls, killedCount: () => killed, spawnImpl };
}

function tempWorkspace(): Promise<string> {
  return mkdtemp(join(tmpdir(), "luan-evolution-propose-"));
}

test("参数：propose --via-agent，且显式给 --root（宿主 cwd 不是工作区）", () => {
  assert.deepEqual(buildEvolutionProposeArgs({ workspacePath: "/w/alpha" }), [
    "evolution",
    "propose",
    "--via-agent",
    "--root",
    "/w/alpha",
    "--json",
  ]);
  assert.deepEqual(buildEvolutionProposeArgs({ days: 30, workspacePath: "/w/alpha" }), [
    "evolution",
    "propose",
    "--via-agent",
    "--root",
    "/w/alpha",
    "--json",
    "--days",
    "30",
  ]);
});

test("成功：落盘（= 排队等审批）的提案数从 JSON 输出读回", async () => {
  const workspacePath = await tempWorkspace();
  const { calls, spawnImpl } = fakeSpawn({
    stdout: JSON.stringify({ duplicates: [], rejected: [], written: ["p1", "p2"] }),
  });

  const outcome = await runEvolutionProposeOnce({
    command: { command: "luan", args: ["app-server", "--stdio"] },
    input: { workspacePath },
    spawnImpl,
  });

  assert.equal(outcome.ok, true);
  assert.equal(outcome.exitCode, 0);
  assert.equal(outcome.writtenProposalCount, 2);
  assert.equal(calls[0]?.command, "luan");
  assert.equal(calls[0]?.cwd, workspacePath, "必须在工作区里跑（CLI 的相对路径按 cwd 解析）");
  assert.deepEqual(calls[0]?.args.slice(0, 3), ["evolution", "propose", "--via-agent"]);
});

test("成功但输出不是 JSON：如实返回 undefined，不编一个 0 出来", async () => {
  const workspacePath = await tempWorkspace();
  const { spawnImpl } = fakeSpawn({ stdout: "人类可读摘要" });

  const outcome = await runEvolutionProposeOnce({
    command: { command: "luan" },
    input: { workspacePath },
    spawnImpl,
  });

  assert.equal(outcome.ok, true);
  assert.equal(outcome.writtenProposalCount, undefined);
});

test("失败：非零退出把 stderr 原话带出来（审批界面要能读到原因）", async () => {
  const workspacePath = await mkdtemp(join(tmpdir(), "luan-evolution-cycle-"));
  const { spawnImpl } = fakeSpawn({ closeCode: 1, stderr: "模型没配好\n" });

  const outcome = await runEvolutionProposeOnce({
    command: { command: "luan" },
    input: { workspacePath },
    spawnImpl,
  });

  assert.equal(outcome.ok, false);
  assert.equal(outcome.exitCode, 1);
  assert.match(outcome.detail ?? "", /模型没配好/u);
});

test("起不来：spawn 抛异常时如实报，不把异常抛给定时任务", async () => {
  const workspacePath = await mkdtemp(join(tmpdir(), "luan-evolution-cycle-"));
  const spawnImpl = (() => {
    throw new Error("ENOENT");
  }) as unknown as Parameters<typeof runEvolutionProposeOnce>[0]["spawnImpl"];

  const outcome = await runEvolutionProposeOnce({
    command: { command: "missing" },
    input: { workspacePath },
    spawnImpl,
  });

  assert.equal(outcome.ok, false);
  assert.match(outcome.detail ?? "", /ENOENT/u);
  assert.equal(outcome.exitCode, null);
});

test("超时：到点强制结束，并且**不当作成功**", async () => {
  const workspacePath = await tempWorkspace();
  const { killedCount, spawnImpl } = fakeSpawn({ stall: true });

  const outcome = await runEvolutionProposeOnce({
    command: { command: "luan" },
    input: { workspacePath },
    spawnImpl,
    timeoutMs: 20,
  });

  assert.equal(outcome.ok, false);
  assert.equal(killedCount(), 1, "超时必须真的杀掉子进程");
  assert.match(outcome.detail ?? "", /超时/u);
});
