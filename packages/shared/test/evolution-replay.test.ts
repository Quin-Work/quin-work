import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  applyEvolutionProposal,
  evaluateReplayGate,
  readEvolutionApplications,
  readReplayResults,
  recordReplayResult,
  runEvolutionReplay,
  staticReplayRunner,
  type EvolutionProposal,
  type EvolutionReplayRecord,
  type ReplayResult,
} from "../src/evolution/index.js";

/**
 * 回放验证（PRD-Quin-Work.md FR-18.E3）：**只有不劣化的候选才进入审批**。
 *
 * 这是"自动进化"与"自动改文件"的分界线，所以断言全部围绕两件事：
 *   ① 沙箱真的隔离（试跑不改真工作区）；
 *   ② 没有证据 / 证据显示变差时，应用**必须被拒绝**——不确定不算通过。
 */

const FIXED_NOW = () => new Date("2026-04-06T07:08:09.000Z");

function agentsProposal(overrides: Partial<EvolutionProposal> = {}): EvolutionProposal {
  return {
    after: "# AGENTS.md\n\n原有规则。\n\n- 新增一条。\n",
    evidence: [],
    id: "prop-agents",
    kind: "agents-rule",
    rationale: "测试用",
    risk: "low",
    summary: "追加一条规则",
    targetPath: "AGENTS.md",
    ...overrides,
  };
}

const SKILL_WITH_FRONTMATTER = [
  "---",
  "name: release-checklist",
  "description: 发布检查清单",
  "---",
  "",
  "正文。",
  "",
].join("\n");

async function withRoot<T>(run: (rootDir: string) => Promise<T>): Promise<T> {
  const rootDir = await mkdtemp(join(tmpdir(), "quin-evolution-replay-"));
  try {
    return await run(rootDir);
  } finally {
    await rm(rootDir, { force: true, recursive: true });
  }
}

test("静态回放：提案把 skill 的 frontmatter 改坏 → degraded（加载器会静默跳过它）", async () => {
  await withRoot(async (rootDir) => {
    await mkdir(join(rootDir, "skills", "release"), { recursive: true });
    await writeFile(
      join(rootDir, "skills", "release", "SKILL.md"),
      SKILL_WITH_FRONTMATTER,
      "utf-8",
    );

    const result = await runEvolutionReplay({
      now: FIXED_NOW,
      proposal: agentsProposal({
        after: ["---", "description: 只有描述没有名字", "---", "", "正文。"].join("\n"),
        id: "prop-skill-broken",
        kind: "skill",
        targetPath: "skills/release/SKILL.md",
      }),
      rootDir,
    });

    assert.equal(result.verdict, "degraded");
    assert.equal(result.runner, staticReplayRunner.name);
    assert.ok(
      result.checks.some((check) => check.status === "fail" && /frontmatter/u.test(check.detail)),
      "必须指出是 frontmatter 的问题",
    );
    // 真工作区必须原样：试跑只在沙箱里发生。
    assert.equal(
      await readFile(join(rootDir, "skills", "release", "SKILL.md"), "utf-8"),
      SKILL_WITH_FRONTMATTER,
    );
  });
});

test("静态回放：原本完整的 skill 改完仍完整 → unchanged", async () => {
  await withRoot(async (rootDir) => {
    await mkdir(join(rootDir, "skills", "release"), { recursive: true });
    await writeFile(
      join(rootDir, "skills", "release", "SKILL.md"),
      SKILL_WITH_FRONTMATTER,
      "utf-8",
    );

    const result = await runEvolutionReplay({
      now: FIXED_NOW,
      proposal: agentsProposal({
        after: SKILL_WITH_FRONTMATTER.replace("正文。", "正文（补充了一步）。"),
        id: "prop-skill-ok",
        kind: "skill",
        targetPath: "skills/release/SKILL.md",
      }),
      rootDir,
    });

    assert.equal(result.verdict, "unchanged");
    assert.ok(result.checks.every((check) => check.status === "pass"));
  });
});

test("静态回放：新建的资产不会被误判为退化（基线不存在，不代表变差）", async () => {
  await withRoot(async (rootDir) => {
    await writeFile(join(rootDir, "AGENTS.md"), "# AGENTS.md\n", "utf-8");

    const result = await runEvolutionReplay({
      now: FIXED_NOW,
      proposal: agentsProposal({
        after: SKILL_WITH_FRONTMATTER,
        id: "prop-skill-new",
        kind: "skill",
        targetPath: "skills/new-skill/SKILL.md",
      }),
      rootDir,
    });

    assert.equal(result.verdict, "unchanged", "新增文件没有「之前」可比，不该判成退化");
    assert.ok(
      result.checks.some((check) => check.name.startsWith("baseline:") && check.status === "fail"),
      "但基线缺失这件事要在检查明细里留下痕迹",
    );
  });
});

test("门槛：没有回放记录 / 判定为 degraded / 结论不确定，三者都不放行", () => {
  assert.equal(evaluateReplayGate({}).allowed, false);
  assert.match(evaluateReplayGate({}).reason, /还没有回放验证记录/u);

  const degraded = evaluateReplayGate({
    replay: replayResult({ verdict: "degraded" }),
  });
  assert.equal(degraded.allowed, false);
  assert.match(degraded.reason, /degraded/u);

  const inconclusive = evaluateReplayGate({ replay: replayResult({ verdict: "inconclusive" }) });
  assert.equal(inconclusive.allowed, false);
  assert.match(inconclusive.reason, /不确定|不能当成没劣化/u);

  assert.equal(
    evaluateReplayGate({ replay: replayResult({ verdict: "unchanged" }) }).allowed,
    true,
  );
  assert.equal(evaluateReplayGate({ replay: replayResult({ verdict: "improved" }) }).allowed, true);
});

test("应用：degraded 被拒绝；--force 才放行，并在日志里留下强制痕迹", async () => {
  await withRoot(async (rootDir) => {
    await writeFile(join(rootDir, "AGENTS.md"), "# AGENTS.md\n", "utf-8");
    const degraded: EvolutionReplayRecord = {
      recordedAt: FIXED_NOW().toISOString(),
      runner: "test-fixture",
      verdict: "degraded",
    };

    await assert.rejects(
      applyEvolutionProposal({
        now: FIXED_NOW,
        proposal: agentsProposal(),
        replay: degraded,
        rootDir,
      }),
      /degraded/u,
    );
    assert.equal(await readFile(join(rootDir, "AGENTS.md"), "utf-8"), "# AGENTS.md\n");

    await applyEvolutionProposal({
      now: FIXED_NOW,
      proposal: agentsProposal(),
      replay: degraded,
      force: true,
      rootDir,
    });
    const applications = await readEvolutionApplications(rootDir);
    assert.equal(applications[0]?.status, "applied");
    assert.deepEqual(applications[0]?.replay, { ...degraded, forced: true });
  });
});

test("门槛：显式 skip（没做验证）同样不放行，除非 force", async () => {
  await withRoot(async (rootDir) => {
    await assert.rejects(
      applyEvolutionProposal({
        now: FIXED_NOW,
        proposal: agentsProposal(),
        replay: { reason: "本次没跑", skipped: true },
        rootDir,
      }),
      /未做回放验证/u,
    );
  });
});

test("沙箱建不起来时不留垃圾：非法提案抛错，临时目录被自己收拾掉", async () => {
  const { createReplaySandbox } = await import("../src/evolution/index.js");
  const before = await countReplaySandboxes();
  await withRoot(async (rootDir) => {
    await assert.rejects(
      createReplaySandbox({
        // kind 与路径不匹配 → 沙箱内的 apply 会被校验拒绝，正好走"建到一半失败"的路径。
        proposal: agentsProposal({ kind: "skill", targetPath: "AGENTS.md" }),
        rootDir,
      }),
      /拒绝应用不合法的提案/u,
    );
  });
  assert.equal(
    await countReplaySandboxes(),
    before,
    "失败路径也必须清理：否则每次失败都在临时目录留一份资产副本",
  );
});

async function countReplaySandboxes(): Promise<number> {
  const { readdir } = await import("node:fs/promises");
  const entries = await readdir(tmpdir());
  return entries.filter((entry) => entry.startsWith("quin-evolution-replay-")).length;
}

test("回放证据落盘：写入后能读回，且按提案 id 分文件", async () => {
  await withRoot(async (rootDir) => {
    await recordReplayResult({
      result: replayResult({ proposalId: "turn-failure:provider/rate_limit" }),
      rootDir,
    });

    const results = await readReplayResults(rootDir);
    assert.equal(results.length, 1);
    assert.equal(results[0]?.proposalId, "turn-failure:provider/rate_limit");
    assert.equal(results[0]?.verdict, "unchanged");
    // 文件名被净化（冒号与斜杠不进文件名）。
    const { readdir } = await import("node:fs/promises");
    const files = await readdir(join(rootDir, ".evolution", "replays"));
    assert.deepEqual(files, ["turn-failure_provider_rate_limit.json"]);
  });
});

function replayResult(overrides: Partial<ReplayResult> = {}): ReplayResult {
  return {
    checks: [],
    proposalId: "prop-agents",
    recordedAt: FIXED_NOW().toISOString(),
    runner: "test-fixture",
    targetPath: "AGENTS.md",
    verdict: "unchanged",
    ...overrides,
  };
}
