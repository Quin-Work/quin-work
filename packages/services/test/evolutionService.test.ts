import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createEvolutionService } from "../src/evolution/evolutionService.js";
import {
  EVOLUTION_PROPOSAL_NOT_FOUND_ERROR_CODE,
  EVOLUTION_REPLAY_REJECTED_ERROR_CODE,
  EVOLUTION_WORKSPACE_NOT_FOUND_ERROR_CODE,
} from "../src/evolution/evolution.js";

/**
 * 进化的应用内服务（PRD-Luan-Work.md FR-18.E4 / E11 的读侧与操作侧）。
 *
 * 这一层的价值是"界面与命令行得到同一结论"，所以断言集中在**它没有另搞一套判断**：
 * 回放门槛照旧、journal 照旧、越界与不存在的路径一律拒绝。
 */

const FIXED_NOW = () => new Date("2026-05-06T07:08:09.000Z");

function proposalFile(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    after: "# AGENTS.md\n\n原有规则。\n\n- 新增一条。\n",
    evidence: ["turn-1"],
    id: "prop-agents",
    kind: "agents-rule",
    rationale: "provider/rate_limit 反复出现",
    risk: "low",
    summary: "追加一条规则",
    targetPath: "AGENTS.md",
    ...overrides,
  });
}

async function withWorkspace<T>(run: (paths: { workspacePath: string }) => Promise<T>): Promise<T> {
  const dir = await mkdtemp(join(tmpdir(), "luan-evolution-service-"));
  try {
    await writeFile(join(dir, "AGENTS.md"), "# AGENTS.md\n\n原有规则。\n", "utf-8");
    await mkdir(join(dir, ".evolution", "proposals"), { recursive: true });
    return await run({ workspacePath: dir });
  } finally {
    await rm(dir, { force: true, recursive: true });
  }
}

test("空工作区：状态可读，但四类记录都是空的（界面据此显示「还没有提案」）", async () => {
  await withWorkspace(async ({ workspacePath }) => {
    const service = createEvolutionService({ now: FIXED_NOW });

    const state = await service.readWorkspaceState({ workspacePath });

    assert.equal(state.workspacePath, workspacePath);
    assert.deepEqual(state.proposals, []);
    assert.deepEqual(state.replays, []);
    assert.deepEqual(state.applications, []);
    assert.deepEqual(state.runs, []);
  });
});

test("应用：跑回放 → 落盘 → 记账；状态里能同时看到提案、证据与应用记录", async () => {
  await withWorkspace(async ({ workspacePath }) => {
    await writeFile(
      join(workspacePath, ".evolution", "proposals", "prop-agents.json"),
      proposalFile(),
      "utf-8",
    );
    const service = createEvolutionService({ now: FIXED_NOW });

    const { application, replay } = await service.applyProposal({
      proposalId: "prop-agents",
      workspacePath,
    });

    assert.equal(replay.verdict, "unchanged", "静态回放对该 AGENTS.md 改动应判为没变差");
    assert.equal(application.status, "applied");
    assert.equal(application.before, "# AGENTS.md\n\n原有规则。\n");
    assert.match(await readFile(join(workspacePath, "AGENTS.md"), "utf-8"), /新增一条/u);

    const state = await service.readWorkspaceState({ workspacePath });
    assert.deepEqual(
      state.proposals.map((proposal) => proposal.id),
      ["prop-agents"],
    );
    assert.equal(state.replays.length, 1, "回放证据要留档（界面要展示依据）");
    assert.equal(state.applications[0]?.status, "applied");
  });
});

test("回滚：通过服务回滚后，文件恢复、日志变 reverted", async () => {
  await withWorkspace(async ({ workspacePath }) => {
    await writeFile(
      join(workspacePath, ".evolution", "proposals", "prop-agents.json"),
      proposalFile(),
      "utf-8",
    );
    const service = createEvolutionService({ now: FIXED_NOW });
    const { application } = await service.applyProposal({
      proposalId: "prop-agents",
      workspacePath,
    });

    const reverted = await service.revertApplication({
      applicationId: application.applicationId,
      workspacePath,
    });

    assert.equal(reverted.status, "reverted");
    assert.equal(
      await readFile(join(workspacePath, "AGENTS.md"), "utf-8"),
      "# AGENTS.md\n\n原有规则。\n",
    );
  });
});

test("回放门槛照旧：会把 skill 改坏的提案被拒绝，错误码可被界面识别", async () => {
  await withWorkspace(async ({ workspacePath }) => {
    await mkdir(join(workspacePath, "skills", "release"), { recursive: true });
    await writeFile(
      join(workspacePath, "skills", "release", "SKILL.md"),
      ["---", "name: release-checklist", "description: 发布检查清单", "---", "", "正文。", ""].join(
        "\n",
      ),
      "utf-8",
    );
    await writeFile(
      join(workspacePath, ".evolution", "proposals", "prop-broken.json"),
      proposalFile({
        after: ["---", "description: 丢了 name", "---", "", "正文。", ""].join("\n"),
        id: "prop-broken",
        kind: "skill",
        targetPath: "skills/release/SKILL.md",
      }),
      "utf-8",
    );
    const service = createEvolutionService({ now: FIXED_NOW });

    await assert.rejects(
      service.applyProposal({ proposalId: "prop-broken", workspacePath }),
      (error: unknown) =>
        (error as { code?: string }).code === EVOLUTION_REPLAY_REJECTED_ERROR_CODE,
    );
    // 被拒绝时磁盘必须原样。
    assert.match(
      await readFile(join(workspacePath, "skills", "release", "SKILL.md"), "utf-8"),
      /name: release-checklist/u,
    );

    // force 才放行。
    const forced = await service.applyProposal({
      force: true,
      proposalId: "prop-broken",
      workspacePath,
    });
    assert.equal(forced.application.status, "applied");
  });
});

test("找不到提案 / 工作区不存在：给可识别的错误码，而不是抛文件系统错误", async () => {
  await withWorkspace(async ({ workspacePath }) => {
    const service = createEvolutionService({ now: FIXED_NOW });

    await assert.rejects(
      service.applyProposal({ proposalId: "nope", workspacePath }),
      (error: unknown) =>
        (error as { code?: string }).code === EVOLUTION_PROPOSAL_NOT_FOUND_ERROR_CODE,
    );
    await assert.rejects(
      service.readWorkspaceState({ workspacePath: join(workspacePath, "does-not-exist") }),
      (error: unknown) =>
        (error as { code?: string }).code === EVOLUTION_WORKSPACE_NOT_FOUND_ERROR_CODE,
    );
  });
});

test("工作区是 symlink 时拒绝：进化只作用于真实目录", async (t) => {
  await withWorkspace(async ({ workspacePath }) => {
    const linkPath = `${workspacePath}-link`;
    try {
      await symlink(workspacePath, linkPath, "junction");
    } catch {
      t.skip("当前环境不允许创建链接（Windows 需要开发者模式）");
      return;
    }
    try {
      const service = createEvolutionService({ now: FIXED_NOW });
      await assert.rejects(
        service.readWorkspaceState({ workspacePath: linkPath }),
        (error: unknown) =>
          (error as { code?: string }).code === EVOLUTION_WORKSPACE_NOT_FOUND_ERROR_CODE,
      );
    } finally {
      await rm(linkPath, { force: true, recursive: true });
    }
  });
});
