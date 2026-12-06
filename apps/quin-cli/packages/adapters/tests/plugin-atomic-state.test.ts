import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, expect, it } from "vitest";
import { recoverAtomicTargetSync } from "../src/plugins/atomic-directory.js";

/**
 * 原子目录状态机：`recoverAtomicTargetSync` 的状态转换现在由唯一的 `decideAtomicState` 决定。
 * 这里遍历全部磁盘状态（56 种），锁定两条不变量：
 *   ① 事务仍被存活进程持有时只读取，绝不清理 marker / backup / target；
 *   ② 事务无人持有时，恢复后恰好剩一代完整内容，marker 与 backup 都被清掉。
 */

/** 不存在的进程号：存活检查返回 ESRCH，事务视为无人持有。 */
const DEAD_OWNER_PID = 2 ** 31 - 2;
const TRANSACTION_ID = "transaction";
const MARKER = "generation.txt";

type Transaction = "none" | "v1" | "standalone" | "coordinated" | "committed";
interface AtomicCase {
  transaction: Transaction;
  live: boolean;
  hadTarget: boolean;
  target: boolean;
  backup: boolean;
}

const cases: AtomicCase[] = [];
for (const transaction of ["none", "v1", "standalone", "coordinated", "committed"] as const)
  for (const live of transaction === "none" || transaction === "v1" ? [false] : [false, true])
    for (const hadTarget of transaction === "none" || transaction === "v1"
      ? [false]
      : [false, true])
      for (const target of [false, true])
        for (const backup of [false, true])
          cases.push({ transaction, live, hadTarget, target, backup });

const root = await mkdtemp(join(tmpdir(), "quin-plugin-atomic-state-"));
afterAll(() => rm(root, { force: true, recursive: true }));

async function generationAt(path: string): Promise<string> {
  return readFile(join(path, MARKER), "utf8").catch(() => "none");
}

/** 无人持有的事务恢复后，唯一一代内容取自哪一侧。 */
function expectedGeneration(state: AtomicCase): string {
  if (state.transaction === "coordinated") {
    // 未提交：backup 是上一代；没有 backup 时只有 hadTarget 才把 target 当作上一代。
    if (state.backup) return "backup";
    return state.hadTarget && state.target ? "target" : "none";
  }
  if (state.target) return "target";
  return state.backup ? "backup" : "none";
}

it("enumerates every transaction state", () => {
  expect(cases).toHaveLength(56);
});

it.each(cases)("recovery keeps exactly one committed generation: %o", async (state) => {
  const parent = await mkdtemp(join(root, "case-"));
  const targetPath = join(parent, "plugin");
  const backupPath = join(parent, ".plugin.backup");
  const transactionPath = join(parent, ".plugin.transaction.json");
  const authorityPath = join(parent, "installed.json");
  for (const [exists, path, content] of [
    [state.target, targetPath, "target"],
    [state.backup, backupPath, "backup"],
  ] as const) {
    if (!exists) continue;
    await mkdir(path);
    await writeFile(join(path, MARKER), content);
  }
  const coordinated = state.transaction === "coordinated" || state.transaction === "committed";
  await writeFile(
    authorityPath,
    JSON.stringify({
      plugins: state.transaction === "committed" ? [{ cacheTransactionId: TRANSACTION_ID }] : [],
    }),
  );
  if (state.transaction !== "none")
    await writeFile(
      transactionPath,
      JSON.stringify(
        state.transaction === "v1"
          ? { version: 1, stageName: ".plugin.stage-old" }
          : {
              version: 2,
              stageName: ".plugin.stage-old",
              transactionId: TRANSACTION_ID,
              ownerId: "other-process",
              // 父进程一定存活，用它模拟仍在写入的另一个进程。
              ownerPid: state.live ? process.ppid : DEAD_OWNER_PID,
              hadTarget: state.hadTarget,
              mode: coordinated ? "coordinated" : "standalone",
              ...(coordinated ? { authorityPath } : {}),
            },
      ),
    );

  const recoveredGeneration = await generationAt(recoverAtomicTargetSync(targetPath));
  if (state.live) {
    // 活跃事务归 writer 所有：marker、staging、backup、target 一律不动。
    expect(existsSync(transactionPath)).toBe(true);
    expect(await generationAt(targetPath)).toBe(state.target ? "target" : "none");
    expect(await generationAt(backupPath)).toBe(state.backup ? "backup" : "none");
    return;
  }
  expect(recoveredGeneration).toBe(expectedGeneration(state));
  expect(existsSync(transactionPath)).toBe(false);
  expect(existsSync(backupPath)).toBe(false);
});
