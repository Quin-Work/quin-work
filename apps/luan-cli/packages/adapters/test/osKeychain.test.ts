import assert from "node:assert/strict";
import test from "node:test";
import {
  LUAN_KEYCHAIN_SERVICE,
  createOsKeychain,
  type KeychainCommandRunner,
} from "../src/auth/os-keychain.js";
import { isKoffiLoadable } from "../src/sandbox/koffi-availability.js";

/**
 * OS 钥匙串（PRD-Luan-Work.md FR-6.13）。
 *
 * 这一层决定"凭据的密钥放在哪"，它的错误形态是**静默降级**：钥匙串拿不到却假装拿到了，
 * 用户以为密钥受系统保护，实际仍在可推导的字符串上。所以用例覆盖三件事：
 *   ① 三个平台各自拼出正确的系统命令（macOS/Linux 在 Windows 上跑不了，但命令必须可测）；
 *   ② 机制不可用时如实返回 `none`，不假装；
 *   ③ **Windows 上是真机往返**（写 → 读 → 删），因为那是我唯一能真正验证的后端。
 */

const stubRunner = (results: Array<{ status: number; stderr?: string; stdout?: string }>) => {
  const calls: Array<{ args: readonly string[]; command: string }> = [];
  let index = 0;
  const run: KeychainCommandRunner = (command, args) => {
    calls.push({ args, command });
    const result = results[Math.min(index, results.length - 1)];
    index += 1;
    return {
      status: result?.status ?? 0,
      stderr: result?.stderr ?? "",
      stdout: result?.stdout ?? "",
    };
  };
  return { calls, run };
};

test("macOS：读用 find-generic-password -w，写用 add-generic-password -U", () => {
  const read = stubRunner([{ status: 0, stdout: "secret-value\n" }]);
  const keychain = createOsKeychain({ platform: "darwin", run: read.run });
  assert.equal(keychain.backend, "macos-keychain");
  assert.equal(keychain.get("account"), "secret-value");
  assert.deepEqual(read.calls[0], {
    args: ["find-generic-password", "-w", "-a", LUAN_KEYCHAIN_SERVICE, "-s", LUAN_KEYCHAIN_SERVICE],
    command: "security",
  });

  const write = stubRunner([{ status: 0 }]);
  createOsKeychain({ platform: "darwin", run: write.run }).set("account", "new-secret");
  assert.deepEqual(write.calls[0]?.args.slice(0, 4), [
    "add-generic-password",
    "-U",
    "-w",
    "new-secret",
  ]);
});

test("macOS：条目不存在时读取返回 null，删除仍算成功（不该把「本来就没有」当失败）", () => {
  const missing = stubRunner([{ status: 44, stderr: "security: could not be found" }]);
  const keychain = createOsKeychain({ platform: "darwin", run: missing.run });
  assert.equal(keychain.get("account"), null);
  assert.equal(keychain.delete("account"), true);
});

test("Linux：没有 secret-tool 时如实报 none 语义（读 null、写 false）", () => {
  const withoutTool = stubRunner([{ status: 127, stderr: "command not found" }]);
  const keychain = createOsKeychain({ platform: "linux", run: withoutTool.run });
  assert.equal(keychain.backend, "linux-secret-service");
  assert.equal(keychain.get("account"), null);
  assert.equal(keychain.set("account", "secret"), false);
  assert.match(keychain.note, /secret-tool/);
});

test("Linux：有 secret-tool 时读用 lookup、清用 clear", () => {
  const calls: Array<{ args: readonly string[]; command: string }> = [];
  let index = 0;
  const results = [
    { status: 0, stdout: "" }, // --version
    { status: 0, stdout: "from-keyring\n" }, // lookup
    { status: 0, stdout: "" }, // clear
  ];
  const keychain = createOsKeychain({
    platform: "linux",
    run: (command, args) => {
      calls.push({ args, command });
      const result = results[index];
      index += 1;
      return { status: result?.status ?? 0, stderr: "", stdout: result?.stdout ?? "" };
    },
  });
  assert.equal(keychain.get("account"), "from-keyring");
  assert.equal(keychain.delete("account"), true);
  assert.deepEqual(calls[1]?.args, ["lookup", "service", LUAN_KEYCHAIN_SERVICE]);
  assert.deepEqual(calls[2]?.args, ["clear", "service", LUAN_KEYCHAIN_SERVICE]);
});

test("不支持的平台：投成 none，而不是假装有钥匙串", () => {
  const keychain = createOsKeychain({ platform: "aix" });
  assert.equal(keychain.backend, "none");
  assert.equal(keychain.get("account"), null);
  assert.equal(keychain.set("account", "secret"), false);
  assert.match(keychain.note, /没有实现钥匙串后端/);
});

/**
 * 真机往返：只有 Windows 走这条分支（koffi + advapi32）。它验证的是"我们真的能读写系统
 * 凭据库"——这是 FR-6.13 唯一能被本机证实的一环。测试用独立账号名并在 finally 里删掉，
 * 不留残留条目；koffi 不可用的环境（打包形态）跳过而不是失败。
 */
test("Windows 真机：Credential Manager 写 → 读 → 删", () => {
  if (process.platform !== "win32") return;
  const account = `roundtrip-${process.pid}-${Date.now()}`;
  const keychain = createOsKeychain({ platform: "win32" });
  const secret = `secret-${Math.random().toString(36).slice(2)}`;
  try {
    const wrote = keychain.set(account, secret);
    // koffi 能加载时**必须**写得进去：这里不能"失败就跳过"，否则一个 require/绑定写错
    // 会让整条路静默降级（第一版就是这么坏掉的：ESM 里用了 require，探测报能加载、
    // 实际写入永远失败，而"宽容"的测试还显示通过）。
    if (!isKoffiLoadable()) {
      assert.equal(wrote, false, "koffi 不可用时应当如实失败，而不是假装写入成功");
      return;
    }
    assert.equal(wrote, true, "koffi 可用时 Credential Manager 写入必须成功");
    assert.equal(keychain.get(account), secret);
    assert.equal(keychain.delete(account), true);
    assert.equal(keychain.get(account), null, "删掉之后不该还能读到");
  } finally {
    keychain.delete(account);
  }
});
