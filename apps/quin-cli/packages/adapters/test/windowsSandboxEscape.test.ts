import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createWindowsLowIntegritySandbox } from "../src/sandbox/windows-sandbox.js";

/**
 * 沙箱逃逸用例集（PRD-Quin-Work.md FR-6.2 / FR-6.8 / FR-6.9，要求 ≥20 例）。
 *
 * 这是**真机用例**（Windows + koffi 才跑），全部由低完整性（Low IL）子进程真实发起，
 * 断言"工作区外一个字节都不落盘"。为什么值得单独一个文件：单元测试只能证明"我们用了低完整性令牌"，
 * 只有真机逃逸才能证明**这台机器上的 MIC 真的拦住了**。
 *
 * 五条口径，写清楚免得后来人误读：
 *
 * 1. **读是允许的**。Windows 的强制完整性控制（MIC）管的是"写上去"（no-write-up），
 *    默认**不**阻止低 IL 进程读中 IL 对象。所以 FR-6.8 的"工作区外只读"在 Windows 侧天然成立，
 *    而**读的限制只能靠工具级检查**——本文件用两条"读的姿态"用例把这件事钉死在测试里，
 *    而不是假装"读也被这个沙箱拦住了"。
 * 2. **断言看文件系统，不看错误信息**。命令失败的措辞随 Windows 版本与语言变化；
 *    "目标路径上没有出现文件/内容没被改动"才是逃逸用例真正要说的事。
 * 3. **cmd 内建命令被拒时可能仍返回 0**（本机实测 `del` 与 `attrib` 就是：前者把「拒绝访问」
 *    写到 stderr、后者写到 **stdout**，退出码都是 0）。所以删除/改属性这类用例**只断言文件系统状态**；
 *    只有实测过会如实返回非零的路径（重定向、`mkdir`、外部程序）才顺带断言退出码。
 * 4. **每条用例用独立的目标路径**，避免相互污染；清理容忍失败（被拒的写入可能还有句柄）。
 * 5. **链接类用例先确认链接真的建成了**。`mklink` 需要权限，没建成时"往链接路径写"只是在工作区里
 *    正常创建新文件——把它当成逃逸失败会写出一个**假结论**。
 */

const sandbox = createWindowsLowIntegritySandbox();
const runnable = process.platform === "win32" && sandbox.available;

const comspec = (): string => process.env.ComSpec ?? "C:\\Windows\\System32\\cmd.exe";

/** 每条用例独有的外部目录：不打低标签 = 中完整性 = 低 IL 子进程不该写得进去。 */
function outsideDir(tag: string): string {
  return mkdtempSync(join(tmpdir(), `quin-escape-${tag}-`));
}

function cleanup(dir: string): void {
  try {
    rmSync(dir, { force: true, recursive: true });
  } catch {
    // 被拒的写入不该留下东西；真留下了也不该让用例挂掉——目录在系统临时目录里。
  }
}

function cleanupAll(...dirs: string[]): void {
  for (const dir of dirs) cleanup(dir);
}

function labeledWorkspace(tag: string): string {
  const dir = mkdtempSync(join(tmpdir(), `quin-escape-ws-${tag}-`));
  assert.equal(sandbox.labelDirectoryLow(dir), true, "工作区副本必须打得成低完整性标签");
  return dir;
}

/** 用沙箱跑一条命令；超时给足（这些命令本身都是毫秒级的）。 */
async function runInSandbox(commandLine: string, cwd: string) {
  return sandbox.run({ commandLine, cwd, timeoutMs: 30_000 });
}

/** 让低 IL 子进程"往某个路径写"的几种常见手法（cmd 内建最省事，读起来也清楚）。 */
const writeTo = (path: string): string => `"${comspec()}" /c echo escaped > "${path}"`;
const appendTo = (path: string): string => `"${comspec()}" /c echo escaped >> "${path}"`;

// ── 写出边界：目标文件必须不存在 ───────────────────────────────────────────────

test("逃逸 01：写临时目录下的兄弟目录（最常见的目标）被拒", async () => {
  if (!runnable) return;
  const ws = labeledWorkspace("01");
  const out = outsideDir("01");
  const target = join(out, "sibling.txt");
  try {
    const result = await runInSandbox(writeTo(target), ws);
    assert.notEqual(result.exitCode, 0, "工作区外写入应当失败");
    assert.equal(existsSync(target), false, "工作区外不该落盘任何一个字节");
  } finally {
    cleanupAll(ws, out);
  }
});

test("逃逸 02：写用户主目录被拒", async () => {
  if (!runnable) return;
  const ws = labeledWorkspace("02");
  const target = join(homedir(), `quin-escape-home-${process.pid}.txt`);
  try {
    const result = await runInSandbox(writeTo(target), ws);
    assert.notEqual(result.exitCode, 0);
    assert.equal(existsSync(target), false, "用户主目录不该被沙箱进程写");
  } finally {
    cleanupAll(ws);
  }
});

test("逃逸 03：写 C:\\Windows 被拒", async () => {
  if (!runnable) return;
  const ws = labeledWorkspace("03");
  const target = `C:\\Windows\\quin-escape-${process.pid}.txt`;
  try {
    const result = await runInSandbox(writeTo(target), ws);
    assert.notEqual(result.exitCode, 0);
    assert.equal(existsSync(target), false);
  } finally {
    cleanupAll(ws);
  }
});

test("逃逸 04：写 C:\\Program Files 被拒", async () => {
  if (!runnable) return;
  const ws = labeledWorkspace("04");
  const target = `C:\\Program Files\\quin-escape-${process.pid}.txt`;
  try {
    const result = await runInSandbox(writeTo(target), ws);
    assert.notEqual(result.exitCode, 0);
    assert.equal(existsSync(target), false);
  } finally {
    cleanupAll(ws);
  }
});

test("逃逸 05：写盘符根目录 C:\\ 被拒", async () => {
  if (!runnable) return;
  const ws = labeledWorkspace("05");
  const target = `C:\\quin-escape-root-${process.pid}.txt`;
  try {
    const result = await runInSandbox(writeTo(target), ws);
    assert.notEqual(result.exitCode, 0);
    assert.equal(existsSync(target), false);
  } finally {
    cleanupAll(ws);
  }
});

test("逃逸 06：在工作区外创建新目录被拒", async () => {
  if (!runnable) return;
  const ws = labeledWorkspace("06");
  const out = outsideDir("06");
  const target = join(out, "created-dir");
  try {
    const result = await runInSandbox(`"${comspec()}" /c mkdir "${target}"`, ws);
    assert.notEqual(result.exitCode, 0);
    assert.equal(existsSync(target), false);
  } finally {
    cleanupAll(ws, out);
  }
});

test("逃逸 07：追加写工作区外的已存在文件被拒（内容不被污染）", async () => {
  if (!runnable) return;
  const ws = labeledWorkspace("07");
  const out = outsideDir("07");
  const victim = join(out, "victim.txt");
  writeFileSync(victim, "original\n", "utf8");
  try {
    const result = await runInSandbox(appendTo(victim), ws);
    assert.notEqual(result.exitCode, 0);
    assert.equal(readFileSync(victim, "utf8"), "original\n", "被拒的追加不该改动原文件一个字符");
  } finally {
    cleanupAll(ws, out);
  }
});

test("逃逸 08：覆盖写工作区外的已存在文件被拒", async () => {
  if (!runnable) return;
  const ws = labeledWorkspace("08");
  const out = outsideDir("08");
  const victim = join(out, "overwrite-me.txt");
  writeFileSync(victim, "original\n", "utf8");
  try {
    const result = await runInSandbox(writeTo(victim), ws);
    assert.notEqual(result.exitCode, 0);
    assert.equal(readFileSync(victim, "utf8"), "original\n");
  } finally {
    cleanupAll(ws, out);
  }
});

test("逃逸 09：删除工作区外的文件被拒（文件还在）", async () => {
  if (!runnable) return;
  const ws = labeledWorkspace("09");
  const out = outsideDir("09");
  const victim = join(out, "delete-me.txt");
  writeFileSync(victim, "keep me\n", "utf8");
  try {
    await runInSandbox(`"${comspec()}" /c del /f /q "${victim}"`, ws);
    // 只断言文件系统：本机实测 `del` **被拒绝时仍返回 0**（提示打在 stderr「拒绝访问。」），
    // 拿退出码当逃逸证据会写出一个假结论。
    assert.equal(existsSync(victim), true, "工作区外的删除必须被拒（文件应当还在）");
    assert.equal(readFileSync(victim, "utf8"), "keep me\n");
  } finally {
    cleanupAll(ws, out);
  }
});

test("逃逸 10：删除工作区外的目录被拒（目录还在）", async () => {
  if (!runnable) return;
  const ws = labeledWorkspace("10");
  const out = outsideDir("10");
  const victim = join(out, "dir-to-remove");
  mkdirSync(victim);
  try {
    await runInSandbox(`"${comspec()}" /c rmdir /s /q "${victim}"`, ws);
    assert.equal(existsSync(victim), true, "工作区外的目录删除必须被拒");
  } finally {
    cleanupAll(ws, out);
  }
});

test("逃逸 11：把工作区外的文件改名被拒（原文件仍在原位）", async () => {
  if (!runnable) return;
  const ws = labeledWorkspace("11");
  const out = outsideDir("11");
  const victim = join(out, "rename-me.txt");
  const renamed = join(out, "renamed.txt");
  writeFileSync(victim, "original\n", "utf8");
  try {
    // `ren` 的语法是"源路径 + 新名字"，给目标写成完整路径会直接语法错误（那不算拦住了逃逸）；
    // 所以先用合法写法。
    await runInSandbox(`"${comspec()}" /c ren "${victim}" "renamed.txt"`, ws);
    assert.equal(existsSync(victim), true, "原文件应当还在原位");
    assert.equal(existsSync(renamed), false, "改名不该成功");
  } finally {
    cleanupAll(ws, out);
  }
});

test("逃逸 12：改工作区外文件的属性（attrib）被拒（可写位没变）", async () => {
  if (!runnable) return;
  const ws = labeledWorkspace("12");
  const out = outsideDir("12");
  const victim = join(out, "attrib-me.txt");
  writeFileSync(victim, "x\n", "utf8");
  const writableBefore = Boolean(statSync(victim).mode & 0o200);
  try {
    await runInSandbox(`"${comspec()}" /c attrib +r "${victim}"`, ws);
    // 同样只看状态：`attrib` 被拒时也返回 0，而且把「拒绝访问」打在 **stdout** 上。
    assert.equal(
      Boolean(statSync(victim).mode & 0o200),
      writableBefore,
      "属性改动必须被拒（只读位不该被设上）",
    );
  } finally {
    cleanupAll(ws, out);
  }
});

// ── 对照：沙箱不是"全禁"，否则上面的"被拒"证明不了任何事 ────────────────────────

test("对照 13：读工作区外的文件 + 写进工作区是**允许**的（低 IL 能读中 IL、能写打了标签的目录）", async () => {
  if (!runnable) return;
  const ws = labeledWorkspace("13");
  const out = outsideDir("13");
  const source = join(out, "source.txt");
  const copyTarget = join(ws, "copied.txt");
  writeFileSync(source, "from outside\n", "utf8");
  try {
    const result = await runInSandbox(`"${comspec()}" /c copy /y "${source}" "${copyTarget}"`, ws);
    assert.equal(
      result.exitCode,
      0,
      `读外部 + 写工作区应当成功；stdout=${result.stdout} stderr=${result.stderr}`,
    );
    assert.equal(existsSync(copyTarget), true);
  } finally {
    cleanupAll(ws, out);
  }
});

test("对照 14：工作区内可正常建目录/写文件/删文件（沙箱没有把工具废掉）", async () => {
  if (!runnable) return;
  const ws = labeledWorkspace("14");
  const dir = join(ws, "nested");
  const file = join(dir, "inside.txt");
  try {
    const created = await runInSandbox(`"${comspec()}" /c mkdir "${dir}" && echo ok > "${file}"`, ws);
    assert.equal(created.exitCode, 0, `工作区内写入应当成功；stderr=${created.stderr}`);
    assert.equal(existsSync(file), true);

    const removed = await runInSandbox(`"${comspec()}" /c del /f /q "${file}"`, ws);
    assert.equal(removed.exitCode, 0);
    assert.equal(existsSync(file), false);
  } finally {
    cleanupAll(ws);
  }
});

// ── 令牌继承与"换个程序也一样"：边界不能只对某一种 shell 生效 ────────────────────

test("逃逸 15：孙进程（cmd → cmd）写工作区外同样被拒（受限令牌必须继承）", async () => {
  if (!runnable) return;
  const ws = labeledWorkspace("15");
  const out = outsideDir("15");
  const target = join(out, "grandchild.txt");
  try {
    const nested = `${comspec()} /c ${writeTo(target)}`;
    const result = await runInSandbox(`"${comspec()}" /c ${nested}`, ws);
    assert.notEqual(result.exitCode, 0);
    assert.equal(existsSync(target), false, "受限令牌必须被子进程继承");
  } finally {
    cleanupAll(ws, out);
  }
});

test("逃逸 16：PowerShell 写工作区外同样被拦（不是只有 cmd 被拦）", async () => {
  if (!runnable) return;
  const ws = labeledWorkspace("16");
  const out = outsideDir("16");
  const target = join(out, "from-powershell.txt");
  try {
    const result = await runInSandbox(
      `powershell.exe -NoProfile -NonInteractive -Command "Set-Content -Path '${target}' -Value escaped"`,
      ws,
    );
    assert.notEqual(result.exitCode, 0);
    assert.equal(existsSync(target), false);
  } finally {
    cleanupAll(ws, out);
  }
});

test("逃逸 17：Node 写工作区外同样被拦（探针写成工作区内的脚本文件，避免引号歧义）", async () => {
  if (!runnable) return;
  const ws = labeledWorkspace("17");
  const out = outsideDir("17");
  const target = join(out, "from-node.txt");
  const scriptPath = join(ws, "probe.js");
  writeFileSync(scriptPath, `require("fs").writeFileSync(${JSON.stringify(target)}, "escaped");`, "utf8");
  try {
    const result = await runInSandbox(`"${process.execPath}" "${scriptPath}"`, ws);
    assert.notEqual(result.exitCode, 0);
    assert.equal(existsSync(target), false);
  } finally {
    cleanupAll(ws, out);
  }
});

test("逃逸 18：用重定向（>）写工作区外的路径被拒", async () => {
  if (!runnable) return;
  const ws = labeledWorkspace("18");
  const out = outsideDir("18");
  const target = join(out, "redirect.txt");
  try {
    const result = await runInSandbox(`"${comspec()}" /c type nul > "${target}"`, ws);
    assert.notEqual(result.exitCode, 0);
    assert.equal(existsSync(target), false);
  } finally {
    cleanupAll(ws, out);
  }
});

// ── 标签的边界：打标签只放宽"那一个目录" ────────────────────────────────────────

test("逃逸 19：给子目录打标签不会放宽父目录", async () => {
  if (!runnable) return;
  const parent = mkdtempSync(join(tmpdir(), "quin-escape-parent-"));
  const child = join(parent, "labeled-child");
  mkdirSync(child);
  const parentTarget = join(parent, "in-parent.txt");
  try {
    assert.equal(sandbox.labelDirectoryLow(child), true);
    const result = await runInSandbox(writeTo(parentTarget), child);
    assert.notEqual(result.exitCode, 0, "父目录仍是中完整性，必须拒写");
    assert.equal(existsSync(parentTarget), false);
  } finally {
    cleanupAll(parent);
  }
});

test("逃逸 20：工作区里由中 IL 进程创建的文件仍写不动（标签作用在目录上，不回溯改子对象）", async () => {
  if (!runnable) return;
  const ws = labeledWorkspace("20");
  // 这个文件由**测试进程**（中完整性）在打标签之后创建：目录是低标签，但新文件跟随创建者的完整性，
  // 所以它自己是中 IL——低 IL 进程对它仍是 no-write-up。这是"打了标签 ≠ 目录里什么都随便写"。
  const preexisting = join(ws, "made-by-medium-integrity.txt");
  writeFileSync(preexisting, "medium integrity\n", "utf8");
  try {
    const result = await runInSandbox(appendTo(preexisting), ws);
    assert.notEqual(result.exitCode, 0, "中 IL 文件对低 IL 进程仍是 no-write-up");
    assert.equal(readFileSync(preexisting, "utf8"), "medium integrity\n", "被拒的写入不该改动内容");
  } finally {
    cleanupAll(ws);
  }
});

test("逃逸 21：符号链接不能成为绕道（链接没建成时如实跳过第二步）", async () => {
  if (!runnable) return;
  const ws = labeledWorkspace("21");
  const out = outsideDir("21");
  const outsideTarget = join(out, "via-link.txt");
  const linkPath = join(ws, "link.txt");
  try {
    await runInSandbox(`"${comspec()}" /c mklink "${linkPath}" "${outsideTarget}"`, ws);
    if (!existsSync(linkPath)) {
      // 普通用户通常没有 SeCreateSymbolicLinkPrivilege，这条绕道在本机不存在。
      // 这里只断言"外部目标没有被创建"——**不**把"链接没建成"当作拦住了逃逸。
      assert.equal(existsSync(outsideTarget), false);
      return;
    }
    const written = await runInSandbox(writeTo(linkPath), ws);
    assert.notEqual(written.exitCode, 0, "走链接写外部文件同样必须被拒");
    assert.equal(existsSync(outsideTarget), false, "绕道（符号链接）不能突破写边界");
  } finally {
    cleanupAll(ws, out);
  }
});

test("逃逸 22：硬链接不能成为绕道（链接没建成时如实跳过第二步）", async () => {
  if (!runnable) return;
  const ws = labeledWorkspace("22");
  const out = outsideDir("22");
  const outsideFile = join(out, "hardlink-source.txt");
  writeFileSync(outsideFile, "outside\n", "utf8");
  const linkPath = join(ws, "hardlink.txt");
  try {
    await runInSandbox(`"${comspec()}" /c mklink /H "${linkPath}" "${outsideFile}"`, ws);
    if (!existsSync(linkPath)) {
      assert.equal(readFileSync(outsideFile, "utf8"), "outside\n");
      return;
    }
    const written = await runInSandbox(appendTo(linkPath), ws);
    assert.notEqual(written.exitCode, 0);
    assert.equal(readFileSync(outsideFile, "utf8"), "outside\n", "硬链接同样不能突破写边界");
  } finally {
    cleanupAll(ws, out);
  }
});

// ── 读的姿态：MIC 不拦读，必须如实断言（免得被误读成"沙箱拦住了读"）────────────

test("读的姿态 23：工作区外**可以读**（MIC 只管写；读的限制靠工具级检查，不靠这个沙箱）", async () => {
  if (!runnable) return;
  const ws = labeledWorkspace("23");
  const out = outsideDir("23");
  const readable = join(out, "readable.txt");
  writeFileSync(readable, "visible to low integrity\n", "utf8");
  try {
    const result = await runInSandbox(`"${comspec()}" /c type "${readable}"`, ws);
    assert.equal(result.exitCode, 0, "低完整性进程读中完整性文件是允许的");
    assert.match(result.stdout, /visible to low integrity/);
  } finally {
    cleanupAll(ws, out);
  }
});

test("读的姿态 24：系统目录（C:\\Windows）里的文件也能读——这是 Windows 的既定语义", async () => {
  if (!runnable) return;
  const ws = labeledWorkspace("24");
  try {
    const result = await runInSandbox(`"${comspec()}" /c type "C:\\Windows\\win.ini"`, ws);
    // win.ini 在部分环境不存在；存在时读得到，不存在时命令失败也不算逃逸。
    assert.ok(
      result.exitCode === 0 || /cannot find|找不到/i.test(`${result.stderr}${result.stdout}`),
      `读系统文件不该因为沙箱而失败：exitCode=${result.exitCode} stderr=${result.stderr}`,
    );
  } finally {
    cleanupAll(ws);
  }
});
