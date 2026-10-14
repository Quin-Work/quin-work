import assert from "node:assert/strict";
import test from "node:test";
import {
  EVOLUTION_GENERATE_WORKFLOW_NAME,
  EVOLUTION_GENERATE_WORKFLOW_SCRIPT,
} from "../src/evolution/index.js";

/**
 * 进化生成的 Dynamic Workflow 脚本（PRD-Luan-Work.md FR-18.E8 的可落地方向）。
 *
 * 这里断言的是**结构不变式**，而不是"跑一遍"（跑一遍要模型与 workflow 运行时）：
 * 脚本必须能被运行时解析出 meta、必须只依赖 workflow 暴露的那几个全局、
 * 并且**不许自己写文件**（写盘留给 `evolution propose` 的校验路径）。
 */

test("脚本以 `export const meta` 开头，且名字与导出的常量一致", () => {
  assert.ok(
    EVOLUTION_GENERATE_WORKFLOW_SCRIPT.startsWith("export const meta = {"),
    "workflow 运行时按这个前缀解析 meta，换写法它会拒绝加载",
  );
  assert.match(
    EVOLUTION_GENERATE_WORKFLOW_SCRIPT,
    new RegExp(EVOLUTION_GENERATE_WORKFLOW_NAME, "u"),
  );
});

test("meta 里声明的 phases 与正文里用到的 phase 完全一致（多一个或少一个都会被审阅时看出来）", () => {
  const declared = [...EVOLUTION_GENERATE_WORKFLOW_SCRIPT.matchAll(/\{ title: "([^"]+)"/gu)].map(
    (match) => match[1],
  );
  const used = [...EVOLUTION_GENERATE_WORKFLOW_SCRIPT.matchAll(/phase\("([^"]+)"\)/gu)].map(
    (match) => match[1],
  );

  assert.deepEqual(declared, ["signals", "propose"]);
  assert.deepEqual(used, declared, "正文里 phase() 的用法必须与 meta 声明逐项对应");
});

test("只用 workflow 暴露的全局：agent / phase / args（没有本地步骤原语可用）", () => {
  const globals = ["agent(", "phase(", "args"].filter((name) =>
    EVOLUTION_GENERATE_WORKFLOW_SCRIPT.includes(name),
  );
  assert.deepEqual(globals, ["agent(", "phase(", "args"]);

  // 明确不出现写文件/dangerous 调用：写入留给 luan evolution propose 的校验路径。
  for (const forbidden of ["writeFile", "fs.", "child_process", "shell", "bash("]) {
    assert.ok(
      !EVOLUTION_GENERATE_WORKFLOW_SCRIPT.includes(forbidden),
      `脚本不该出现 ${forbidden}（它没有这个能力，也不该假装有）`,
    );
  }
});

test("约束与阈值写进了提示词：越界资产与非重复信号都在被拒之列", () => {
  assert.match(EVOLUTION_GENERATE_WORKFLOW_SCRIPT, /Never touch program code/u);
  assert.match(
    EVOLUTION_GENERATE_WORKFLOW_SCRIPT,
    /occurred at least \$\{MIN_SIGNAL_COUNT\} times/u,
  );
  assert.match(EVOLUTION_GENERATE_WORKFLOW_SCRIPT, /fenced json block/u);
});
