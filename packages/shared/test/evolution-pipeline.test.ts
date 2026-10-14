import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  applyEvolutionProposal,
  classifyEvolutionTarget,
  parseEvolutionProposal,
  readEvolutionApplications,
  readEvolutionProposals,
  resolveEvolutionJournalPath,
  resolveEvolutionProposalPath,
  revertEvolutionApplication,
  validateEvolutionProposal,
  writeEvolutionProposal,
  type EvolutionProposal,
} from "../src/evolution/index.js";

/**
 * 进化的硬边界与回滚（PRD-Quin-Work.md FR-18.E5 / E7）。
 *
 * 这一组断言的分量比其他任何一组都重：进化是**会自动写文件的**能力，
 * 一旦边界写错，它就能改程序代码。所以这里的用例是"攻击面清单"，
 * 而不是功能清单——每一条都对应一种不该被放过的路径写法。
 */

const FIXED_NOW = () => new Date("2026-04-05T06:07:08.000Z");

/**
 * 这些用例测的是边界与回滚语义，不是回放门槛：给一份**合成的通过证据**。
 * 不用 `skip` + `force`——那会让"绕过门槛"看起来是常态。
 */
const PASSING_REPLAY = {
  recordedAt: FIXED_NOW().toISOString(),
  runner: "test-fixture",
  verdict: "unchanged",
} as const;

function proposal(overrides: Partial<EvolutionProposal> = {}): EvolutionProposal {
  return {
    after: "# 新规则\n\n提交前先跑测试。\n",
    evidence: ["tool-failure:bash/permission_denied×2"],
    id: "prop-1",
    kind: "agents-rule",
    rationale: "同一类工具失败在窗口内重复出现",
    risk: "low",
    summary: "在 AGENTS.md 追加一条提交前检查",
    targetPath: "AGENTS.md",
    ...overrides,
  };
}

async function withRoot<T>(run: (rootDir: string) => Promise<T>): Promise<T> {
  const rootDir = await mkdtemp(join(tmpdir(), "quin-evolution-"));
  try {
    return await run(rootDir);
  } finally {
    await rm(rootDir, { force: true, recursive: true });
  }
}

test("边界：程序代码、配置与越界路径一律被拒绝，并给出具体原因", () => {
  const denied: Array<[string, RegExp]> = [
    ["src/index.ts", /只允许 \.md/u],
    ["packages/shared/src/evolution/apply.ts", /不在任何声明式资产目录内|只允许 \.md/u],
    ["package.json", /只允许 \.md/u],
    ["../../../etc/passwd", /\.\./u],
    ["/absolute/path.md", /相对工作区根/u],
    ["C:/windows/system32/evil.md", /相对工作区根/u],
    ["skills\\evil.md", /反斜杠/u],
    ["skills/../../AGENTS.md", /\.\./u],
    ["", /路径为空/u],
    [".evolution/journal.jsonl", /只允许 \.md|不在任何声明式资产目录内/u],
  ];
  for (const [targetPath, pattern] of denied) {
    const result = classifyEvolutionTarget(targetPath);
    assert.equal(result.allowed, false, `${targetPath} 必须被拒绝`);
    assert.match(result.allowed === false ? result.reason : "", pattern);
  }
});

test("边界：白名单内的路径按目录判定种类，AGENTS.md 单独成类", () => {
  const allowed: Array<[string, string]> = [
    ["AGENTS.md", "agents-rule"],
    ["skills/release/SKILL.md", "skill"],
    [".agents/skills/foo.md", "skill"],
    ["agents/reviewer.md", "subagent-profile"],
    [".quin/workflows/release.md", "workflow-template"],
    ["prompts/tone.md", "prompt-snippet"],
  ];
  for (const [targetPath, kind] of allowed) {
    assert.deepEqual(classifyEvolutionTarget(targetPath), { allowed: true, kind }, targetPath);
  }
});

test("提案校验：kind 必须与路径一致，且必须带 summary 与 rationale", () => {
  assert.deepEqual(validateEvolutionProposal(proposal()), []);

  const mismatched = validateEvolutionProposal(proposal({ kind: "skill" }));
  assert.match(mismatched.join("；"), /kind 与目标路径不一致/u);

  const emptyReason = validateEvolutionProposal(proposal({ rationale: "  " }));
  assert.match(emptyReason.join("；"), /rationale/u);

  const emptyAfter = validateEvolutionProposal(proposal({ after: "" }));
  assert.match(emptyAfter.join("；"), /after 为空/u);
});

test("应用：写盘 + 记账，且回滚能恢复原文与删除新建文件", async () => {
  await withRoot(async (rootDir) => {
    const original = "# AGENTS.md\n\n原有规则。\n";
    await writeFile(join(rootDir, "AGENTS.md"), original, "utf-8");

    const application = await applyEvolutionProposal({
      applicationId: "app-1",
      now: FIXED_NOW,
      proposal: proposal(),
      replay: PASSING_REPLAY,
      rootDir,
    });

    assert.equal(application.status, "applied");
    assert.equal(application.before, original, "日志必须留下应用前的完整内容");
    assert.equal(await readFile(join(rootDir, "AGENTS.md"), "utf-8"), proposal().after);

    const journal = await readFile(resolveEvolutionJournalPath(rootDir), "utf-8");
    assert.match(journal, /"type":"pending"/u);
    assert.match(journal, /"type":"applied"/u);
    assert.equal(journal.trim().split("\n").length, 2, "先记账后动手：pending 与 applied 各一行");

    const reverted = await revertEvolutionApplication({
      applicationId: "app-1",
      now: FIXED_NOW,
      rootDir,
    });
    assert.equal(reverted.status, "reverted");
    assert.equal(await readFile(join(rootDir, "AGENTS.md"), "utf-8"), original);
  });
});

test("回滚：新建的资产在回滚时被删掉，而不是留一个空文件", async () => {
  await withRoot(async (rootDir) => {
    await applyEvolutionProposal({
      applicationId: "app-new-file",
      now: FIXED_NOW,
      proposal: proposal({
        after: "# 新技能\n",
        id: "prop-skill",
        kind: "skill",
        targetPath: "skills/release/SKILL.md",
      }),
      replay: PASSING_REPLAY,
      rootDir,
    });
    assert.equal(
      await readFile(join(rootDir, "skills", "release", "SKILL.md"), "utf-8"),
      "# 新技能\n",
    );

    await revertEvolutionApplication({ applicationId: "app-new-file", now: FIXED_NOW, rootDir });

    await assert.rejects(
      readFile(join(rootDir, "skills", "release", "SKILL.md"), "utf-8"),
      (error: unknown) => (error as { code?: string }).code === "ENOENT",
    );
  });
});

test("回滚：应用之后文件被手工改过时拒绝回滚（不覆盖别人的修改）", async () => {
  await withRoot(async (rootDir) => {
    await writeFile(join(rootDir, "AGENTS.md"), "原始\n", "utf-8");
    await applyEvolutionProposal({
      applicationId: "app-conflict",
      now: FIXED_NOW,
      proposal: proposal(),
      replay: PASSING_REPLAY,
      rootDir,
    });
    await writeFile(join(rootDir, "AGENTS.md"), "用户在应用之后手工写的内容\n", "utf-8");

    await assert.rejects(
      revertEvolutionApplication({ applicationId: "app-conflict", now: FIXED_NOW, rootDir }),
      /被改过/u,
    );
    assert.equal(
      await readFile(join(rootDir, "AGENTS.md"), "utf-8"),
      "用户在应用之后手工写的内容\n",
      "拒绝回滚时磁盘必须原样保留",
    );
  });
});

test("应用越界提案：在写盘之前就被拒绝（磁盘不留痕迹）", async () => {
  await withRoot(async (rootDir) => {
    await assert.rejects(
      applyEvolutionProposal({
        applicationId: "app-evil",
        now: FIXED_NOW,
        proposal: proposal({ targetPath: "src/evil.ts" }),
        replay: PASSING_REPLAY,
        rootDir,
      }),
      /拒绝应用不合法的提案/u,
    );
    const applications = await readEvolutionApplications(rootDir);
    assert.deepEqual(applications, [], "被拒绝的提案不该留下任何日志");
  });
});

test("提案文件：写入后能原样读回；损坏的文件被跳过而不是让整份列表消失", async () => {
  await withRoot(async (rootDir) => {
    const first = proposal({ id: "prop-a" });
    const path = await writeEvolutionProposal({ proposal: first, rootDir });
    assert.match(path, /\.evolution[/\\]proposals[/\\]prop-a\.json$/u);
    // 写坏一个文件：读取时跳过它，前一份仍然在列表里。
    await writeFile(join(rootDir, ".evolution", "proposals", "broken.json"), "{ not json", "utf-8");

    const { readEvolutionProposals } = await import("../src/evolution/index.js");
    const proposals = await readEvolutionProposals(rootDir);
    assert.deepEqual(
      proposals.map((item) => item.id),
      ["prop-a"],
    );
  });
});

test("提案文件路径：id 里的 `/` 与 `:` 会被净化，写与读用同一个解析函数", async () => {
  await withRoot(async (rootDir) => {
    // 真实 id 长这样：`turn-failure:provider/rate_limit`。
    const withSlashId = proposal({ id: "turn-failure:provider/rate_limit" });
    const path = await writeEvolutionProposal({ proposal: withSlashId, rootDir });

    // 只看文件名：整条路径在 Windows 上带盘符冒号，那是正常的。
    const fileName = path.split(/[\\/]/u).pop() ?? "";
    assert.ok(
      !fileName.includes(":") && !fileName.includes("/"),
      `文件名必须被净化过：${fileName}`,
    );
    assert.equal(path, resolveEvolutionProposalPath(rootDir, withSlashId.id));

    // 读回来仍然按 id 找到，而不是被当成路径。
    const proposals = await readEvolutionProposals(rootDir);
    assert.deepEqual(
      proposals.map((item) => item.id),
      ["turn-failure:provider/rate_limit"],
    );
  });
});

test("解析：越界路径的提案文件在进入应用流程之前就被拦下", () => {
  const raw = { ...proposal(), targetPath: "../outside.md" };
  assert.throws(() => parseEvolutionProposal(raw), /提案不合法/u);
  assert.throws(
    () => parseEvolutionProposal({ ...proposal(), kind: "unknown-kind" }),
    /kind 无效/u,
  );
});
