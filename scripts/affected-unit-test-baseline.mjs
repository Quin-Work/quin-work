export function selectDefaultBranchRef({ originHead, hasCommit }) {
  // Bug 原因：新分支首次 push 没有 remote SHA；若直接回退 origin/main，
  // 会把 staging 尚未合入 main 的历史差异误算成本分支变更，并错误触发全量单测。
  return ["origin/staging", originHead, "origin/main", "origin/master", "main", "master"].find(
    (candidate) => candidate && hasCommit(candidate),
  );
}

/**
 * 求 affected 范围的比较基点。
 *
 * 为什么单独成函数：两条历史可能**没有共同祖先**（推到全新远程、远程被重新初始化、
 * 换机器 clone 后等）。此时 `git merge-base` 以非零退出，若按"必须成功"处理就会
 * 抛异常、把整个 push 拦死——而这是"算不出范围"，不是"代码有问题"。
 * 返回 null 表示`base` 与 `head` 不可比，调用方应退回全量单测。
 *
 * `runGitMergeBase` 由调用方注入（脚本侧是真 git，测试侧是桩）。
 */
export function resolveComparisonBase({ base, head, useMergeBase, runGitMergeBase }) {
  if (!useMergeBase) {
    return base;
  }
  return runGitMergeBase(base, head) || null;
}
