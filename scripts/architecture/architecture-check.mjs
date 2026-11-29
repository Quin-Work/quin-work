#!/usr/bin/env node
import {
  checkArchitecture,
  changedFilesFromGit,
  formatMarkdownReport,
  formatReport,
  generateContext,
  resolveDiffBase,
  updateBaseline,
} from "./index.mjs";

const args = process.argv.slice(2);
const command = args[0] ?? "check";
const cwd = process.cwd();

function option(name) {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

if (command === "context") {
  const moduleId = args[1];
  if (!moduleId) throw new Error("用法: pnpm architecture:context <module-id>");
  console.log(await generateContext({ cwd, moduleId }));
  process.exit(0);
}

let changed = null;
let baseLabel = null;
if (args.includes("--changed")) {
  // 基线不再是裸 HEAD：CI 干净 checkout 与 pre-push 下改动都已提交，`diff HEAD` 永远是空集。
  const resolved = await resolveDiffBase(cwd, { explicit: option("--base") ?? null });
  baseLabel = resolved.label;
  changed = await changedFilesFromGit(cwd, { base: resolved.base });
}

const result = await checkArchitecture({ cwd, changedFiles: changed });

if (command === "baseline:update") {
  await updateBaseline({ cwd, violations: result.violations });
  console.log(`baseline updated: ${result.violations.length} violations`);
  process.exit(0);
}

if (command === "report") {
  console.log(
    args.includes("--markdown") ? formatMarkdownReport(result) : JSON.stringify(result, null, 2),
  );
  process.exit(result.newViolations.length > 0 ? 1 : 0);
}

console.log(formatReport(result, { base: baseLabel }));
process.exit(result.newViolations.length > 0 ? 1 : 0);
