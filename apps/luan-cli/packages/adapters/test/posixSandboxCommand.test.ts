import assert from "node:assert/strict";
import test from "node:test";
import { probeSandboxCapabilities } from "@luan/contracts";
import {
  buildBubblewrapArgs,
  buildBubblewrapCommand,
  buildSeatbeltCommand,
  buildSeatbeltProfile,
  selectPosixSandboxBackend,
} from "../src/sandbox/posix-sandbox-command.js";

/**
 * POSIX 沙箱后端的调用构造（PRD-Luan-Work.md FR-6.3 / FR-6.4）。
 *
 * **这些是结构断言，不是运行时验证**：本机是 Windows，跑不了 seatbelt 与 bubblewrap。
 * 它们钉的是"参数拼错"这一类错误（最容易出事、且看不出来）：
 *   - seatbelt：`(deny default)` 必须在放开之前（SBPL 后写的生效）；
 *   - seatbelt：只读档不该出现工作区的写权限；
 *   - bubblewrap：少了 `--ro-bind / /` 容器里连 `/bin/sh` 都没有；
 *   - bubblewrap：允许出网时**不**该出现 `--unshare-net`（否则用户以为是网络坏了）。
 *
 * 运行时是否真的拦住，需要在 macOS / Linux 上验证——本机做不到，如实记在进度文档里。
 */

const POLICY = { filesystem: "workspace-write", networkDenied: false, workspaceRoot: "/home/u/proj" } as const;

test("seatbelt：先 (deny default) 再逐条放开（顺序反了限制就被覆盖）", () => {
  const profile = buildSeatbeltProfile(POLICY);
  // **只看规则行**：注释里也会出现 `(allow default)` 这类字样，用 indexOf 全文找会被自己的注释骗到
  // （第一版就是这么红的）。所以先按 `;;` 去掉注释，再比较第一条规则。
  const rules = profile
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("("));
  assert.equal(rules[0], "(version 1)");
  assert.equal(rules[1], "(deny default)", "第一条实际规则必须是全禁");
  assert.ok(
    rules.slice(2).every((rule) => rule.startsWith("(allow ")),
    "deny 之后只应有 allow 规则",
  );
  // 工作区写权限存在，且只放开工作区（不是整盘可写）。
  assert.match(profile, /\(allow file-write\* \(subpath "\/home\/u\/proj"\)\)/u);
});

test("seatbelt：只读档不给工作区写权限（但保留系统临时目录，否则工具会以奇怪方式失败）", () => {
  const profile = buildSeatbeltProfile({ ...POLICY, filesystem: "read-only" });
  assert.doesNotMatch(profile, /file-write\* \(subpath "\/home\/u\/proj"\)/u, "只读档不该放开工作区");
  assert.match(profile, /\/private\/tmp/u, "系统临时目录仍要可写");
});

test("seatbelt：断网档不放 network*，允许出网时才放", () => {
  assert.doesNotMatch(buildSeatbeltProfile({ ...POLICY, networkDenied: true }), /\(allow network\*\)/u);
  assert.match(buildSeatbeltProfile({ ...POLICY, networkDenied: false }), /\(allow network\*\)/u);
});

test("seatbelt：profile 里的路径做转义（路径里有引号时不至于把 profile 拼坏）", () => {
  const profile = buildSeatbeltProfile({ ...POLICY, workspaceRoot: '/home/u/we"ird' });
  assert.match(profile, /we\\"ird/u, "双引号必须转义");
});

test("seatbelt：命令行是 sandbox-exec -p <profile> <命令…>", () => {
  const command = buildSeatbeltCommand({ command: ["bash", "-lc", "echo hi"], policy: POLICY });
  assert.equal(command.file, "/usr/bin/sandbox-exec");
  assert.equal(command.args[0], "-p");
  assert.match(String(command.args[1]), /\(deny default\)/u);
  assert.deepEqual(command.args.slice(2), ["bash", "-lc", "echo hi"]);
});

test("bubblewrap：先只读挂根，再按档位决定工作区是否可写", () => {
  const writable = buildBubblewrapArgs(POLICY);
  assert.deepEqual(writable.slice(0, 3), ["--ro-bind", "/", "/"], "少了它容器里连 /bin/sh 都没有");
  assert.deepEqual(
    writable.slice(writable.indexOf("--bind"), writable.indexOf("--bind") + 3),
    ["--bind", "/home/u/proj", "/home/u/proj"],
  );

  const readOnly = buildBubblewrapArgs({ ...POLICY, filesystem: "read-only" });
  assert.equal(readOnly.includes("--bind"), false, "只读档不该把工作区挂成可写");
  assert.deepEqual(readOnly.slice(0, 3), ["--ro-bind", "/", "/"]);
});

test("bubblewrap：/dev、/proc、/tmp 要补齐（缺了它们很多命令起不来）", () => {
  const args = buildBubblewrapArgs(POLICY);
  for (const [flag, target] of [
    ["--dev", "/dev"],
    ["--proc", "/proc"],
    ["--tmpfs", "/tmp"],
  ] as const) {
    const index = args.indexOf(flag);
    assert.ok(index >= 0, `缺少 ${flag}`);
    assert.equal(args[index + 1], target);
  }
  assert.equal(args.includes("--die-with-parent"), true, "父进程没了要一起走");
});

test("bubblewrap：断网才加 --unshare-net（否则用户会以为是网络坏了）", () => {
  assert.equal(buildBubblewrapArgs({ ...POLICY, networkDenied: true }).includes("--unshare-net"), true);
  assert.equal(buildBubblewrapArgs({ ...POLICY, networkDenied: false }).includes("--unshare-net"), false);
});

test("bubblewrap：命令行用 `--` 把沙箱参数与真实命令分开", () => {
  const command = buildBubblewrapCommand({ command: ["bash", "-lc", "echo hi"], policy: POLICY });
  assert.equal(command.file, "bwrap");
  const separator = command.args.indexOf("--");
  assert.ok(separator >= 0);
  assert.deepEqual(command.args.slice(separator + 1), ["bash", "-lc", "echo hi"]);
});

test("后端选择：按平台取，且**只在探测到可用时**才给后端", () => {
  assert.equal(selectPosixSandboxBackend({ platform: "darwin", seatbeltAvailable: true }), "seatbelt");
  assert.equal(selectPosixSandboxBackend({ platform: "darwin", seatbeltAvailable: false }), undefined);
  assert.equal(
    selectPosixSandboxBackend({ bubblewrapAvailable: true, platform: "linux" }),
    "bubblewrap",
  );
  assert.equal(selectPosixSandboxBackend({ bubblewrapAvailable: false, platform: "linux" }), undefined);
  assert.equal(selectPosixSandboxBackend({ platform: "win32" }), undefined);
});

test("能力报告：探测到后端才算 os-confinement，没探到必须如实说只有工具级", () => {
  const darwinWith = probeSandboxCapabilities({ platform: "darwin", seatbeltAvailable: true });
  assert.equal(darwinWith.filesystem.mechanism, "os-confinement");
  assert.equal(darwinWith.network.mechanism, "os-confinement");
  assert.equal(darwinWith.process.mechanism, "none", "seatbelt 不阻止创建子进程");

  const darwinWithout = probeSandboxCapabilities({ platform: "darwin", seatbeltAvailable: false });
  assert.equal(darwinWithout.filesystem.mechanism, "tool-gate");
  assert.match(darwinWithout.filesystem.note, /sandbox-exec/u);

  const linuxWith = probeSandboxCapabilities({ bubblewrapAvailable: true, platform: "linux" });
  assert.equal(linuxWith.filesystem.mechanism, "os-confinement");
  assert.equal(linuxWith.network.mechanism, "os-confinement");

  const linuxLandlockOnly = probeSandboxCapabilities({ landlockAvailable: true, platform: "linux" });
  assert.equal(linuxLandlockOnly.filesystem.mechanism, "os-confinement");
  assert.equal(
    linuxLandlockOnly.network.mechanism,
    "none",
    "只有 landlock 时不能声称能断网（断网要靠 bubblewrap 的 --unshare-net）",
  );

  const linuxBare = probeSandboxCapabilities({ platform: "linux" });
  assert.equal(linuxBare.filesystem.mechanism, "tool-gate");
  assert.equal(linuxBare.network.mechanism, "none");
});
