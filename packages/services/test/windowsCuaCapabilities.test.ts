import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import test from "node:test";
import { tmpdir } from "node:os";
import {
  buildEncodedPowerShellArgs,
  createWindowsCuaCapabilities,
  parseScreenshotMaskCount,
  parseWindowList,
  type CuaCommandResult,
} from "../src/cua/windowsCuaCapabilities.js";
import { CuaCaptureTimeoutError } from "../src/cua/windowsCuaCaptureDiagnostics.js";

/**
 * Windows Computer Use 能力（PRD FR-7）。
 *
 * 这一层最怕两件事，用例主要就盯它们：
 * ① **命令注入**——要输入的文本、应用路径都来自模型/用户，一旦被拼进脚本文本，
 *    `'; Remove-Item -Recurse ~; '` 就是任意命令执行。所以动态值一律 base64 后经 `$quinArgN` 传入；
 * ② **"看起来成功"**——非零退出、SendInput 返回 0 都必须变成异常，不能静默当作点过了。
 */

interface RecordedCall {
  readonly script: string;
  readonly values: readonly string[];
}

function fakeRunner(result: Partial<CuaCommandResult> = {}) {
  const calls: RecordedCall[] = [];
  const runner = async (input: { script: string; values: readonly string[] }) => {
    calls.push({ script: input.script, values: input.values });
    return {
      exitCode: result.exitCode === undefined ? 0 : result.exitCode,
      stderr: result.stderr ?? "",
      stdout: result.stdout ?? "",
      ...(result.timedOut === true ? { timedOut: true } : {}),
    };
  };
  return { calls, runner };
}

test("参数编码：动态值只以 base64 形式出现，绝不出现在脚本文本里", () => {
  const hostile = `a'; Remove-Item -Recurse -Force ~; '`;
  const args = buildEncodedPowerShellArgs("Write-Output 'ok';", [hostile]);
  const encodedArg = args.at(-1) ?? "";

  // 整条命令是 base64（UTF-16LE）：解出来之后，敌意值只以 base64 片段出现。
  const decoded = Buffer.from(encodedArg, "base64").toString("utf16le");
  assert.equal(decoded.includes(hostile), false, "原始文本绝不能出现在脚本里");
  assert.match(decoded, /quinArg0=\[Text\.Encoding\]::UTF8\.GetString/u);
  assert.match(decoded, /FromBase64String/u);
});

test("参数编码：值里带引号/分号/换行都不会改变脚本结构", () => {
  const args = buildEncodedPowerShellArgs("Write-Output $quinArg0;", ["a\nb;c'd\"e"]);
  const decoded = Buffer.from(args.at(-1) ?? "", "base64").toString("utf16le");
  // 脚本部分后面紧跟着的原始文本应只有 `Write-Output $quinArg0;`
  assert.match(decoded, /Write-Output \$quinArg0;$/u);
});

test("窗口列表解析：TSV 逐列还原，坏行跳过，标题里的制表符不丢", () => {
  const parsed = parseWindowList(
    ["123\t4567\t10\t20\t800\t600\t记事本", "bad-line", "9\t8\t1\t2\t3\t4\t标题\t带制表符"].join(
      "\n",
    ),
  );
  assert.deepEqual(parsed, [
    {
      handle: 123,
      processId: 4567,
      rect: { height: 600, width: 800, x: 10, y: 20 },
      title: "记事本",
      // 老工件只有 7 列：cloaked/iconic 按"未知即 false"降级，不能让整个窗口列表变空。
      cloaked: false,
      iconic: false,
    },
    {
      handle: 9,
      processId: 8,
      rect: { height: 4, width: 3, x: 1, y: 2 },
      title: "标题\t带制表符",
      cloaked: false,
      iconic: false,
    },
  ]);
});

test("窗口列表解析：扩展列带回 cloaked/iconic/进程路径（挂起与最小化必须能被看出来）", () => {
  const parsed = parseWindowList(
    [
      // DWM 的 cloaked 是位掩码（2 = DWM_CLOAKED_SHELL）：真机曾原样输出 2，必须仍算"挂起"。
      "198526\t348\t0\t1\t938\t701\t2\t0\tC:\\Windows\\SystemApps\\x.exe\t设置",
      "1313674\t1936\t5\t6\t700\t500\t0\t1\tC:\\Windows\\mspaint.exe\t无标题 - 画图",
      // 空标题是合法值（无标题的辅助窗口），行尾制表符不能把整行裁成老格式。
      "32312950\t26772\t0\t0\t16\t16\t0\t0\tC:\\App\\Agent.exe\t",
    ].join("\n"),
  );

  assert.equal(parsed[0]?.cloaked, true, "DWM 挂起的 UWP 窗口要标出来");
  assert.equal(parsed[0]?.iconic, false);
  assert.equal(parsed[0]?.processPath, "C:\\Windows\\SystemApps\\x.exe");
  assert.equal(parsed[1]?.cloaked, false);
  assert.equal(parsed[1]?.iconic, true, "最小化要标出来");
  assert.equal(parsed[1]?.title, "无标题 - 画图");
  assert.equal(parsed[2]?.title, "", "空标题不能被解析成列内容");
  assert.equal(parsed[2]?.processPath, "C:\\App\\Agent.exe");
});

test("采集超时：带结构化诊断（阶段/最后操作/节点数/耗时），不带任何窗口标题", async () => {
  const stderr = [
    "[quin-cua-progress] phase=window_enumerate op=RootElement.FindAll nodes=0",
    "[quin-cua-progress] phase=element_scan op=Element.FindAll nodes=312",
    // 下面两行是"可能含用户内容"的噪声：绝不能进诊断（其中一行还模仿了标记的形状）。
    "[quin-cua-progress] phase=element_scan op=Element.FindAll nodes=1 机密文档 - 记事本",
    "Exception: 读取「机密文档 - 记事本」失败",
  ].join("\n");
  const { runner } = fakeRunner({ exitCode: null, stderr, timedOut: true });
  const cua = createWindowsCuaCapabilities({ runner, timeoutMs: 5 });

  await assert.rejects(
    () => cua.screenshot(),
    (error: unknown) => {
      assert.ok(error instanceof CuaCaptureTimeoutError, "超时要抛专用错误");
      assert.deepEqual(error.diagnostic, {
        phase: "element_scan",
        last_ax_operation: "Element.FindAll",
        nodes_visited: 312,
        elapsed_ms: error.diagnostic.elapsed_ms,
        deadline_exceeded: true,
      });
      assert.equal(error.diagnostic.elapsed_ms >= 0, true);
      assert.equal(error.message.includes("机密文档"), false, "错误文本不能带窗口标题");
      return true;
    },
  );
});

test("采集超时：没收到进度标记时如实报 phase=spawn，不编阶段", async () => {
  const { runner } = fakeRunner({ exitCode: null, stderr: "杀进程残留", timedOut: true });
  const cua = createWindowsCuaCapabilities({ runner, timeoutMs: 5 });

  await assert.rejects(
    () => cua.screenshot(),
    (error: unknown) => {
      assert.ok(error instanceof CuaCaptureTimeoutError);
      assert.deepEqual(error.diagnostic, {
        phase: "spawn",
        last_ax_operation: null,
        nodes_visited: 0,
        elapsed_ms: error.diagnostic.elapsed_ms,
        deadline_exceeded: true,
      });
      return true;
    },
  );
});

test("非零退出一律抛（不能把失败当成功，否则「点过了」是假象）", async () => {
  const { runner } = fakeRunner({ exitCode: 34, stderr: "SendInput 失败" });
  const cua = createWindowsCuaCapabilities({ runner });

  await assert.rejects(() => cua.moveMouse({ x: 1, y: 2 }), /SendInput 失败/u);
});

test("坐标必须是数字：非法值直接拒绝，且不执行任何命令", async () => {
  const { calls, runner } = fakeRunner();
  const cua = createWindowsCuaCapabilities({ runner });

  await assert.rejects(() => cua.click({ x: Number.NaN, y: 3 }), /必须是数字/u);
  assert.equal(calls.length, 0, "参数非法时不该跑到执行那一步");
});

test("键名白名单：只认字母数字与已知键名（SendKeys 有自己的语法，不能把任意文本拼进去）", async () => {
  const { runner } = fakeRunner();
  const cua = createWindowsCuaCapabilities({ runner });

  await assert.rejects(() => cua.pressKeys(["{ENTER}^a"]), /不支持的键名/u);
  await assert.doesNotReject(() => cua.pressKeys(["Control_L".toLowerCase(), "c"]));
});

test("输入文本走剪贴板：先读回旧内容、粘贴后写回（不把用户的剪贴板吃掉）", async () => {
  const { calls, runner } = fakeRunner({ stdout: "旧的剪贴板内容\n" });
  const cua = createWindowsCuaCapabilities({ runner });

  await cua.typeText("新内容");

  // 三次调用：读旧值 → 写新值 → 粘贴 → 写回旧值（读旧值 + 写新值 + 粘贴 = 3，写回 = 4）
  assert.equal(calls.length, 4);
  assert.deepEqual(calls[1]?.values, ["新内容"]);
  assert.deepEqual(calls[3]?.values, ["旧的剪贴板内容"]);
});

test("滚轮增量：负数按补码写进无符号字段（直接写 -120 会被 PowerShell 拒）", async () => {
  const { calls, runner } = fakeRunner();
  const cua = createWindowsCuaCapabilities({ runner });

  await cua.scroll({ amount: -1, x: 5, y: 6 });

  const script = calls[0]?.script ?? "";
  assert.match(script, /mouseData=4294967176/u, "向下滚一格 = -120 的补码");
});

test("拖拽脚本分步移动（一次跳变会被很多应用当瞬移忽略）", async () => {
  const { calls, runner } = fakeRunner();
  const cua = createWindowsCuaCapabilities({ runner });

  await cua.drag({ fromX: 0, fromY: 0, toX: 100, toY: 50 });

  const script = calls[0]?.script ?? "";
  assert.match(script, /1\.\.12 \| ForEach-Object/u);
  assert.match(script, /Quin-Flags 0x0002 0;/u, "按下左键");
  assert.match(script, /Quin-Flags 0 0x0004;/u, "松开左键");
});

test("截图屏蔽（FR-7.8）：脚本先枚举密码框、再涂黑、**最后才存盘**", async () => {
  const calls: RecordedCall[] = [];
  // 真脚本会把 PNG 写到 $quinArg0；这里替它把文件写出来，好让上层读到 masked=2 的效果。
  const runner = async (input: { script: string; values: readonly string[] }) => {
    calls.push({ script: input.script, values: input.values });
    await writeFile(input.values[0] ?? "", Buffer.from("png"));
    return { exitCode: 0, stderr: "", stdout: "ok masked=2\n" };
  };
  const capabilities = createWindowsCuaCapabilities({
    runner,
    tempRoot: tmpdir(),
  });

  const shot = await capabilities.screenshot();

  const script = calls[0]?.script ?? "";
  const maskAt = script.indexOf("FillRectangle");
  const saveAt = script.indexOf("::Png)");
  assert.ok(maskAt > 0 && saveAt > maskAt, "涂黑必须发生在存盘之前");
  assert.match(script, /Current\.IsPassword/u, "密码框靠 UIA 的 IsPassword 认，不按标题猜");
  assert.match(script, /exit 3/u, "枚举失败要整条失败（fail-closed），不能交出一张没屏蔽的图");
  assert.equal(
    script.includes("PropertyCondition"),
    false,
    "别用 PropertyCondition 搜 IsPassword：本机实测那条路会抛 ArgumentNullException",
  );
  assert.match(
    script,
    /\(\$x\+\$w\) -le 0/u,
    "完全在屏幕外的矩形要跳过（计数要能读成「真的涂黑了几处」）",
  );
  assert.equal(shot.maskedRegions, 2, "涂黑了几处要如实带回：这是屏蔽真的跑了的凭据");
});

test("截图输出解析：认 `masked=<n>`，认不出来就是「没这个信息」而不是 0", () => {
  assert.equal(parseScreenshotMaskCount("ok masked=0"), 0);
  assert.equal(parseScreenshotMaskCount("ok masked=7\n"), 7);
  assert.equal(parseScreenshotMaskCount("ok"), undefined);
  assert.equal(parseScreenshotMaskCount(""), undefined);
});
