import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createWindowsLowIntegritySandbox } from "../src/sandbox/windows-sandbox.js";
import { createSandboxWorkspace } from "../src/sandbox/sandbox-workspace.js";

/**
 * 沙箱工作副本（PRD-Luan-Work.md FR-6.2 / FR-6.8）。
 *
 * 这组用例回答的是"接线到底需要什么"：
 *
 *   - 只给目录打标签是**不够的**——逃逸用例 20 已经证明，目录里早先由中 IL 创建的文件仍写不动；
 *   - 所以副本必须**递归**打标签，本文件用真机验证"副本里的既有文件确实可被低 IL 进程改写"；
 *   - 同时验证**用户的工作区没有被降级**（它的标签不变），这是整个方案存在的理由。
 *
 * 真机用例（Windows + koffi 才跑）；纯逻辑用例（复制范围、跳过目录、路径校验）任何平台都跑。
 */

const sandbox = createWindowsLowIntegritySandbox();
const runnable = process.platform === "win32" && sandbox.available;
const comspec = (): string => process.env.ComSpec ?? "C:\\Windows\\System32\\cmd.exe";

/** 造一个"像工作区"的目录：既有文件、子目录、以及一个应当被跳过的 `node_modules`。 */
function makeWorkspace(): string {
  const root = mkdtempSync(join(tmpdir(), "luan-ws-src-"));
  writeFileSync(join(root, "README.md"), "existing file\n", "utf8");
  mkdirSync(join(root, "src"));
  writeFileSync(join(root, "src", "index.ts"), "export const value = 1;\n", "utf8");
  mkdirSync(join(root, "node_modules"));
  writeFileSync(join(root, "node_modules", "big.js"), "// 不该被复制\n", "utf8");
  return root;
}

test("路径校验：副本不能与源相同、不能在源内部", () => {
  const source = makeWorkspace();
  for (const target of [source, join(source, "copy")]) {
    assert.throws(
      () => createSandboxWorkspace({ labelLow: () => true, source, target }),
      /同一个目录|内部/u,
    );
  }
  assert.throws(
    () => createSandboxWorkspace({ labelLow: () => true, source: join(source, "missing"), target: join(tmpdir(), "x") }),
    /工作区不存在/u,
  );
});

test("复制：内容一致、跳过忽略目录、不跟随符号链接", () => {
  const source = makeWorkspace();
  const target = mkdtempSync(join(tmpdir(), "luan-ws-dst-"));
  const labeled: string[] = [];
  const result = createSandboxWorkspace({
    labelLow: (path) => {
      labeled.push(path);
      return true;
    },
    source,
    target,
  });

  assert.equal(readFileSync(join(target, "README.md"), "utf8"), "existing file\n");
  assert.equal(readFileSync(join(target, "src", "index.ts"), "utf8"), "export const value = 1;\n");
  assert.equal(existsSync(join(target, "node_modules")), false, "忽略目录不该被复制");
  assert.deepEqual(result.skippedDirectories, ["node_modules"]);

  // 递归打标签：根、子目录、以及**两个文件**都要在其中。
  assert.ok(labeled.includes(target), "副本根目录要打标签");
  assert.ok(labeled.includes(join(target, "src")), "子目录要打标签");
  assert.ok(labeled.includes(join(target, "README.md")), "既有**文件**必须也打标签（只打目录是不够的）");
  assert.ok(labeled.includes(join(target, "src", "index.ts")));
  assert.deepEqual(result.labelFailures, []);
  assert.ok(result.labeledEntries >= 4);
});

test("标签失败如实收集，不抛（部分打不上是常见情况）", () => {
  const source = makeWorkspace();
  const target = mkdtempSync(join(tmpdir(), "luan-ws-partial-"));
  const result = createSandboxWorkspace({
    // 模拟"文件打不上、目录能打"（只读文件、被占用都会这样）。
    labelLow: (path) => !path.endsWith(".md"),
    source,
    target,
  });
  assert.deepEqual(result.labelFailures, ["README.md"]);
  assert.ok(result.labeledEntries >= 3);
});

test("真机：副本里的**既有文件**能被低 IL 进程改写，而用户工作区原文件没被动过", async (t) => {
  if (!runnable) {
    t.skip("需要 Windows + koffi");
    return;
  }
  const source = makeWorkspace();
  const target = mkdtempSync(join(tmpdir(), "luan-ws-real-"));
  try {
    const result = createSandboxWorkspace({
      labelLow: (path) => sandbox.labelDirectoryLow(path),
      source,
      target,
    });
    assert.deepEqual(result.labelFailures, [], "真机上应当全部打得成标签");

    // 沙箱进程改写副本里的**既有文件**——这正是"只给目录打标签"做不到的那件事。
    const edited = await sandbox.run({
      commandLine: `"${comspec()}" /c echo edited > "${join(target, "src", "index.ts")}"`,
      cwd: target,
    });
    assert.equal(edited.exitCode, 0, `副本内既有文件应当可写；stderr=${edited.stderr}`);
    assert.match(readFileSync(join(target, "src", "index.ts"), "utf8"), /edited/u);

    // 也能在副本里新建文件（目录标签本身的作用）。
    const created = await sandbox.run({
      commandLine: `"${comspec()}" /c echo new > "${join(target, "new.txt")}"`,
      cwd: target,
    });
    assert.equal(created.exitCode, 0);

    // 源工作区**没有被降级**：它的文件仍然是中 IL，低 IL 进程写不进去（这正是副本方案的意义）。
    const sourceWrite = await sandbox.run({
      commandLine: `"${comspec()}" /c echo bad > "${join(source, "README.md")}"`,
      cwd: target,
    });
    assert.notEqual(sourceWrite.exitCode, 0, "用户工作区不该被副本方案顺手降级");
    assert.equal(readFileSync(join(source, "README.md"), "utf8"), "existing file\n");
  } finally {
    for (const dir of [source, target]) {
      try {
        // 副本是低标签目录，删除句柄可能还被沙箱进程占着；容忍失败（它在系统临时目录里）。
        const { rmSync } = await import("node:fs");
        rmSync(dir, { force: true, recursive: true });
      } catch {
        // 忽略
      }
    }
  }
});

test("路径归属判定：分隔符边界与大小写（判错就会「看起来在沙箱里、其实不在」）", async () => {
  const { isPathInside } = await import("../src/sandbox/sandbox-paths.js");
  assert.equal(isPathInside("C:\\ws\\copy", "C:\\ws\\copy"), true, "自身算在内部");
  assert.equal(isPathInside("C:\\ws\\copy", "C:\\ws\\copy\\src\\a.ts"), true);
  assert.equal(isPathInside("C:\\ws\\copy", "C:\\ws\\copy2\\a.ts"), false, "前缀相同但不是子目录");
  assert.equal(isPathInside("C:\\ws\\copy", "C:\\ws\\other"), false);
  assert.equal(isPathInside("C:\\ws\\copy", "C:\\WS\\COPY\\a.ts"), true, "Windows 路径大小写不敏感");
  assert.equal(isPathInside("C:\\ws\\copy\\", "C:/ws/copy/a.ts"), true, "两种分隔符都要认");
  assert.equal(isPathInside("C:\\ws\\copy", "D:/ws/copy/a.ts"), false, "不同盘符");
});

test("副本供给：首次重建、二次复用（沙箱里的改动不能每次开会话就没了）", async () => {
  const { provisionSandboxWorkspace, sandboxWorkspaceDirName } = await import(
    "../src/sandbox/sandbox-workspace-provisioning.js"
  );
  const source = makeWorkspace();
  const rootDir = mkdtempSync(join(tmpdir(), "luan-sbx-prov-"));
  const labelLow = () => true;

  const first = provisionSandboxWorkspace({ backendAvailable: true, labelLow, rootDir, workspacePath: source });
  assert.equal(first.recreated, true, "首次应当真的造副本");
  assert.equal(first.target, join(rootDir, sandboxWorkspaceDirName(source)));
  writeFileSync(join(first.target, "in-sandbox.txt"), "sandbox work\n", "utf8");

  const second = provisionSandboxWorkspace({ backendAvailable: true, labelLow, rootDir, workspacePath: source });
  assert.equal(second.recreated, false, "第二次应当复用");
  assert.equal(
    existsSync(join(second.target, "in-sandbox.txt")),
    true,
    "复用必须保住沙箱里的改动（重建会把它冲掉）",
  );

  const refreshed = provisionSandboxWorkspace({
    backendAvailable: true,
    labelLow,
    refresh: true,
    rootDir,
    workspacePath: source,
  });
  assert.equal(refreshed.recreated, true);
  assert.equal(existsSync(join(refreshed.target, "in-sandbox.txt")), false, "refresh 才该重建");

  // 目录名按工作区区分：不同工作区不能共用一份副本。
  const other = makeWorkspace();
  assert.notEqual(sandboxWorkspaceDirName(source), sandboxWorkspaceDirName(other));
});

test("副本供给：后端不可用时**拒绝**，绝不给出「看起来正常」的路径", async () => {
  const { provisionSandboxWorkspace } = await import(
    "../src/sandbox/sandbox-workspace-provisioning.js"
  );
  const source = makeWorkspace();
  assert.throws(
    () =>
      provisionSandboxWorkspace({
        backendAvailable: false,
        backendUnavailableReason: "koffi 不可用（原生桥缺失）",
        labelLow: () => true,
        rootDir: mkdtempSync(join(tmpdir(), "luan-sbx-prov2-")),
        workspacePath: source,
      }),
    /后端不可用.*koffi 不可用/u,
  );
});
