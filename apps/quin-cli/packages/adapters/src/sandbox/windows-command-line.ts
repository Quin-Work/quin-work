// Windows 命令行拼装（PRD-Quin-Work.md FR-6.2 接线的关键一环）
// ==========================================================
// 沙箱路径收的是**一整条命令行**（`CreateProcessAsUserW` 的 `lpCommandLine`），而工具执行手里是
// `argv`（file + args）。把 argv 拼成命令行必须遵循 Windows 的引号规则，否则：
//
// - 参数里带空格 → 被拆成两个参数；
// - 参数里带引号或结尾反斜杠 → 引号逃逸，**参数值被改变**；
// - 最坏情况：命令的含义被改掉（这不是"跑不起来"，而是"跑了别的东西"）。
//
// 所以这里实现的是 Windows C 运行库的经典算法（引号包裹 + 反斜杠转义 + 引号加倍），
// 并且用**与 Node 自身的差分测试**验证：同一个 argv，一条经 `child_process.spawn`（走 libuv 的
// 实现）、一条经本模块拼出的命令行，子进程打印出的 `argv` 必须完全一致
// （见 `test/windowsCommandLine.test.ts`）。这是"引号对不对"唯一诚实的证据来源。

/** 需要加引号的字符：空白（含制表符）与双引号。 */
const NEEDS_QUOTING = /[\s"]/u;

/**
 * 按 Windows 规则转义单个参数（不加外层引号）。
 *
 * 规则（与 libuv / C 运行库一致）：
 * - `\` 只有紧跟在 `"` 前面，或者位于参数末尾时才需要转义；
 * - `"` 要转义成 `\"`；
 * - 顺序很关键：先处理反斜杠，再处理引号。
 */
function escapeArgument(argument: string): string {
  // 空参数必须写成 `""`：不加引号就是一个"什么都不存在"的 token，参数会被**丢掉**
  // （差分测试用 `[""]` 抓到过：Node 得到 `[""]`，我这里得到 `[]`）。
  if (argument.length === 0) return '""';
  if (!NEEDS_QUOTING.test(argument)) return argument;

  let escaped = "";
  let backslashes = 0;
  for (const char of argument) {
    if (char === "\\") {
      backslashes += 1;
      continue;
    }
    if (char === '"') {
      // 引号前的反斜杠要加倍，引号本身也要转义（`\"`）。
      escaped += "\\".repeat(backslashes * 2 + 1);
      escaped += '"';
      backslashes = 0;
      continue;
    }
    escaped += "\\".repeat(backslashes);
    escaped += char;
    backslashes = 0;
  }
  // 结尾的反斜杠也要加倍：否则它会转义我们即将加上的收尾引号。
  escaped += "\\".repeat(backslashes * 2);
  return `"${escaped}"`;
}

/**
 * `argv` → Windows 命令行（file 也要按同样规则处理：路径里带空格同样会被拆开）。
 *
 * 注意：**不做 shell 解释**。调用方若是通过 `cmd /c` 执行，那已经是它自己的语义
 * （`cmd` 的引号规则与这里不同），本函数只负责"让 CreateProcess 把 argv 原样交到子进程手里"。
 */
export function buildWindowsCommandLine(file: string, args: readonly string[]): string {
  return [file, ...args].map(escapeArgument).join(" ");
}
