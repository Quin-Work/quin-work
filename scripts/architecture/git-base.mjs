import { execFile } from "node:child_process";
import { promisify } from "node:util";

// 默认分支优先级只有一份实现：与 `pnpm test:unit:affected` 共用同一份选路规则，避免两个门禁各选各的基线。
import { selectDefaultBranchRef } from "../affected-unit-test-baseline.mjs";
import { gitAddedFilesSince, gitFileNames } from "./git-file-names.mjs";

const execFileAsync = promisify(execFile);
const ZERO_SHA = /^0{40}$/;

async function gitOut(cwd, args) {
  try {
    const { stdout } = await execFileAsync("git", args, { cwd });
    return stdout.trim() || null;
  } catch {
    return null;
  }
}

async function hasCommit(cwd, ref) {
  return (
    !!ref &&
    !ZERO_SHA.test(ref) &&
    (await gitOut(cwd, ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`])) !== null
  );
}

function parsePrePushInput(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [localRef, localSha, remoteRef, remoteSha] = line.split(/\s+/);
      return localRef && localSha && remoteRef && remoteSha
        ? { localRef, localSha, remoteRef, remoteSha }
        : null;
    })
    .filter(Boolean);
}

/**
 * 选择 `--changed` 的比较基线。
 *
 * 修复原因：首版只用 `git diff HEAD`（工作树 vs HEAD）。CI 干净 checkout、pre-push 时改动
 * 已经提交，差异为空 —— scoped 违规只剩 cycle 等 global 规则，门禁实际不工作；本地未提交的
 * 改动却全量参与判定，于是"CI 绿灯、本地红灯"或反过来。
 *
 * 选择顺序与 `pnpm test:unit:affected` 对齐：
 *   显式参数 > QUIN_PRE_PUSH_BASE / QUIN_AFFECTED_TEST_BASE / ARCHITECTURE_BASE > CI 变量
 *   > pre-push stdin > @{upstream} > 默认分支 merge-base > HEAD
 * 除 pre-push stdin（远端 sha 已经就是分叉点）外，其余都取 merge-base，避免把基线分支上的
 * 历史差异算成本次新增。
 */
export async function resolveDiffBase(
  cwd = process.cwd(),
  { explicit = null, env = process.env } = {},
) {
  const pick = async (ref, label, mergeBase = false) => {
    if (!(await hasCommit(cwd, ref))) return null;
    if (!mergeBase) return { base: ref, label };
    const base = await gitOut(cwd, ["merge-base", "HEAD", ref]);
    return base ? { base, label: `merge-base ${label}` } : null;
  };
  const explicitRef =
    explicit ??
    env.QUIN_PRE_PUSH_BASE?.trim() ??
    env.QUIN_AFFECTED_TEST_BASE?.trim() ??
    env.ARCHITECTURE_BASE?.trim();
  if (explicitRef) {
    const chosen = await pick(explicitRef, `explicit ${explicitRef}`, true);
    if (!chosen) throw new Error(`显式 base 不存在或不是 commit: ${explicitRef}`);
    return chosen;
  }
  for (const key of [
    "CI_MERGE_REQUEST_DIFF_BASE_SHA",
    "CI_MERGE_REQUEST_TARGET_BRANCH_SHA",
    "CI_COMMIT_BEFORE_SHA",
  ]) {
    const chosen = await pick(env[key], `${key} ${env[key]}`);
    if (chosen) return chosen;
  }
  const entries = parsePrePushInput(env.QUIN_PRE_PUSH_STDIN ?? "");
  if (entries.length > 0) {
    const head = await gitOut(cwd, ["rev-parse", "HEAD"]);
    const candidate =
      entries.find((entry) => entry.localSha === head && !ZERO_SHA.test(entry.localSha)) ??
      entries.find((entry) => !ZERO_SHA.test(entry.localSha));
    // 新建远端分支没有可比较的 remote sha（全零），此时只能继续往下找基线。
    const chosen =
      candidate && !ZERO_SHA.test(candidate.remoteSha)
        ? await pick(candidate.remoteSha, `pre-push remote ${candidate.remoteRef}`)
        : null;
    if (chosen) return chosen;
  }
  const upstream = await gitOut(cwd, [
    "rev-parse",
    "--abbrev-ref",
    "--symbolic-full-name",
    "@{upstream}",
  ]);
  const viaUpstream = upstream && (await pick(upstream, `upstream ${upstream}`, true));
  if (viaUpstream) return viaUpstream;
  const originHead =
    (await gitOut(cwd, ["symbolic-ref", "--quiet", "--short", "refs/remotes/origin/HEAD"])) ?? null;
  const existing = new Set();
  for (const ref of [
    "origin/staging",
    originHead,
    "origin/main",
    "origin/master",
    "main",
    "master",
  ]) {
    if (ref && (await hasCommit(cwd, ref))) existing.add(ref);
  }
  const ref = selectDefaultBranchRef({
    originHead,
    hasCommit: (candidate) => existing.has(candidate),
  });
  const viaDefault = ref && (await pick(ref, `default branch ${ref}`, true));
  if (viaDefault) return viaDefault;
  return { base: "HEAD", label: "HEAD (仅工作树差异；未找到远端基线)" };
}

/** 相对 base 的变更文件（含未跟踪新文件）。base 省略时退回 HEAD，等同于只看工作树。 */
export async function changedFilesFromGit(cwd = process.cwd(), { base = "HEAD" } = {}) {
  const [diff, untracked] = await Promise.all([
    gitFileNames(cwd, ["diff", "--name-only", "-z", base]),
    gitFileNames(cwd, ["ls-files", "--others", "--exclude-standard", "-z"]),
  ]);
  return [...new Set([...diff, ...untracked])];
}

/**
 * 相对 base 的新增文件（含未跟踪）。
 *
 * 新增文件是门禁最容易漏的一类：`git diff --name-only base` 对"新增后又改过"的文件只能看到
 * 路径，看不出它是新文件。单独按 `--diff-filter=A` 捞一遍，供"新文件准入"类规则使用。
 * 传入 since 时只保留"首次进入历史晚于 since"的已跟踪文件（未跟踪文件永远算新增）；
 * 这样长期分支上规则生效之前写下的历史文件不会被追溯。
 */
export async function addedFilesFromGit(cwd = process.cwd(), { base = "HEAD", since = null } = {}) {
  const [added, untracked] = await Promise.all([
    gitFileNames(cwd, ["diff", "--name-only", "-z", "--diff-filter=A", base]),
    gitFileNames(cwd, ["ls-files", "--others", "--exclude-standard", "-z"]),
  ]);
  if (!since) return [...new Set([...added, ...untracked])];
  const untrackedSet = new Set(untracked);
  const recent = new Set(await gitAddedFilesSince(cwd, { since }));
  const enforced = added.filter((file) => untrackedSet.has(file) || recent.has(file));
  return [...new Set([...enforced, ...untracked])];
}
