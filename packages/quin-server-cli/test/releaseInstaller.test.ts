import { mkdir, mkdtemp, readdir, readFile, realpath, rm, stat, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { resolveCanonicalServerLayout, resolveServerLayout } from "../src/runtime/paths.js";
import { RELEASE_INTEGRITY_FILE } from "../src/runtime/immutableRelease.js";
import { ReleaseInstaller } from "../src/runtime/releaseInstaller.js";
import { ReleaseManager } from "../src/runtime/releaseManager.js";
import { writeStableLauncher } from "../src/runtime/stableLauncher.js";
import { resolveHostTarCommand } from "../src/packaging/tarCommand.js";

describe("release installer", () => {
  it("rejects a release version before constructing a path", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-release-installer-invalid-"));
    const layout = resolveServerLayout(join(root, "server"));
    await expect(new ReleaseInstaller(layout).installArchive({ archivePath: join(root, "missing.tar.gz"), target: "linux-x64", version: "../escape" })).rejects.toThrow(/Invalid release version/);
  });

  it("installs a tar release, writes pending and creates a stable launcher", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-release-installer-"));
    const layout = resolveServerLayout(join(root, "server"));
    const archiveRoot = join(root, "quin-server-linux-x64");
    await mkdir(join(archiveRoot, "runtime"), { recursive: true });
    await writeFile(join(archiveRoot, "runtime", "node"), "node", "utf8");
    await writeFile(join(archiveRoot, "runtime", "server-cli.js"), "", "utf8");
    await writeFile(join(archiveRoot, "runtime", "server-core.js"), "", "utf8");
    await writeFile(join(archiveRoot, "runtime", "quin.cjs"), "", "utf8");
    await writeFile(join(archiveRoot, "runtime", "package.json"), JSON.stringify({ type: "module" }), "utf8");
    await writeFile(join(archiveRoot, "manifest.json"), JSON.stringify({ product: "quin-server", target: "linux-x64", appVersion: "1.2.3", nodeVersion: "22.16.0", entrypoints: { cli: "runtime/server-cli.js", core: "runtime/server-core.js", agent: "runtime/quin.cjs" }, native: ["node-pty"] }), "utf8");
    const archivePath = join(root, "release.tar.gz");
    const { execFile } = await import("node:child_process");
    await new Promise<void>((resolve, reject) => execFile(resolveHostTarCommand(), ["-czf", "release.tar.gz", "quin-server-linux-x64"], { cwd: root }, (error) => error ? reject(error) : resolve()));
    const installed = await new ReleaseInstaller(layout).installArchive({ archivePath, target: "linux-x64", version: "1.2.3" });
    expect(installed.target).toBe("linux-x64");
    expect(JSON.parse(await readFile(layout.pendingFile, "utf8"))).toMatchObject({ version: "1.2.3" });
    const launcher = await readFile(join(layout.stableBinDir, "quin"), "utf8");
    expect(launcher).toContain("current.json");
    expect(launcher).toContain('"$ROOT/releases"/*)');
  });

  it("installs a Windows zip and writes a launcher that is safe for quoted paths", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-release-installer-win-"));
    const layout = resolveServerLayout(join(root, "server"));
    const archiveRoot = join(root, "quin-server-win32-x64");
    await mkdir(join(archiveRoot, "runtime"), { recursive: true });
    await writeFile(join(archiveRoot, "runtime", "node.exe"), "node", "utf8");
    await writeFile(join(archiveRoot, "runtime", "server-cli.js"), "", "utf8");
    await writeFile(join(archiveRoot, "runtime", "server-core.js"), "", "utf8");
    await writeFile(join(archiveRoot, "runtime", "quin.cjs"), "", "utf8");
    await writeFile(join(archiveRoot, "manifest.json"), JSON.stringify({ product: "quin-server", target: "win32-x64", appVersion: "1.2.4", nodeVersion: "22.16.0", entrypoints: { cli: "runtime/server-cli.js", core: "runtime/server-core.js", agent: "runtime/quin.cjs" }, native: ["node-pty"] }), "utf8");
    const archivePath = join(root, "release.zip");
    const { execFile } = await import("node:child_process");
    // Bugfix: Windows 本机没有 Info-ZIP 的 `zip` 命令；System32 自带 bsdtar，`tar -a`
    // 可按 .zip 后缀写归档，与产品 stageRelease 在 Windows 上的产包方式一致。
    await new Promise<void>((resolve, reject) => execFile(
      process.platform === "win32" ? resolveHostTarCommand() : "zip",
      process.platform === "win32"
        ? ["-acf", "release.zip", "quin-server-win32-x64"]
        : ["-qr", "release.zip", "quin-server-win32-x64"],
      { cwd: root },
      (error) => error ? reject(error) : resolve(),
    ));
    await new ReleaseInstaller(layout).installArchive({ archivePath, target: "win32-x64", version: "1.2.4" });
    const launcher = await readFile(join(layout.stableBinDir, "quin.cmd"), "utf8");
    expect(launcher).toContain("QUIN_SERVER_ROOT");
    // 越界校验已改为 PowerShell 内联比较 releases 前缀，失配时 `exit 1`；批处理侧只负责
    // 把 errorlevel 翻成 fail-closed 的提示并退出。提示文案统一用产品内的 "Quin Server"。
    expect(launcher).toContain("[IO.Path]::DirectorySeparatorChar");
    expect(launcher).toContain("if errorlevel 1 (");
    expect(launcher).toContain("Invalid current Quin Server release");
  });

  // Bugfix: 该用例验证 POSIX shell 版 stable launcher 的 fail-closed 输出，靠 shebang
  // 直接执行 shell 脚本；Windows 无法 spawn 无扩展名脚本（ENOENT），只在 POSIX 宿主运行。
  it.skipIf(process.platform === "win32")("fails closed when the POSIX stable launcher reads an external current release", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-release-launcher-boundary-"));
    const layout = resolveServerLayout(join(root, "server"));
    await writeStableLauncher(layout, "linux");
    await writeFile(layout.currentFile, JSON.stringify({ version: "1.0.0", releaseDir: join(root, "outside") }), "utf8");
    const { execFile } = await import("node:child_process");
    await expect(new Promise<void>((resolve, reject) => {
      execFile(join(layout.stableBinDir, "quin"), [], (error, _stdout, stderr) => {
        if (error) reject(new Error(`${error.message}: ${stderr}`));
        else resolve();
      });
    })).rejects.toThrow(/Invalid current Quin Server release/);
  });

  // Bugfix: 远端以 "$HOME/.quin/server/bin/quin" 调用 launcher，NAS 等环境的 $HOME 经过符号链接
  // （/var/services/homes -> /volume1/homes）。update 写 current.json 前把 root 收敛为 realpath，launcher
  // 却用逻辑 pwd 计算 root，两者前缀不同，合法 release 被判越界，SSH 连接固定报
  // "Invalid current Quin Server release"。这里按真实调用方式，从别名路径执行 launcher。
  it.skipIf(process.platform === "win32")("runs the canonical current release when the POSIX launcher is invoked through a symlinked root", async () => {
    const root = await realpath(await mkdtemp(join(tmpdir(), "quin-release-launcher-alias-")));
    await mkdir(join(root, "volume1", "homes", "dev"), { recursive: true });
    await mkdir(join(root, "var", "services"), { recursive: true });
    await symlink(join(root, "volume1", "homes"), join(root, "var", "services", "homes"));
    const aliasServerRoot = join(root, "var", "services", "homes", "dev", ".quin", "server");
    const archiveRoot = join(root, "quin-server-linux-x64");
    await mkdir(join(archiveRoot, "runtime"), { recursive: true });
    await writeFile(join(archiveRoot, "runtime", "node"), "node", "utf8");
    await writeFile(join(archiveRoot, "runtime", "server-cli.js"), "", "utf8");
    await writeFile(join(archiveRoot, "runtime", "server-core.js"), "", "utf8");
    await writeFile(join(archiveRoot, "runtime", "quin.cjs"), "", "utf8");
    await writeFile(join(archiveRoot, "manifest.json"), JSON.stringify({ product: "quin-server", target: "linux-x64", appVersion: "1.2.5", nodeVersion: "22.16.0", entrypoints: { cli: "runtime/server-cli.js", core: "runtime/server-core.js", agent: "runtime/quin.cjs" }, native: ["node-pty"] }), "utf8");
    const archivePath = join(root, "release.tar.gz");
    const { execFile } = await import("node:child_process");
    await new Promise<void>((resolve, reject) => execFile(resolveHostTarCommand(), ["-czf", "release.tar.gz", "quin-server-linux-x64"], { cwd: root }, (error) => error ? reject(error) : resolve()));
    // 与 cli.ts 的 update 一致：生命周期命令先把 --server-root 收敛为 canonical layout，再安装并切换 current。
    const layout = await resolveCanonicalServerLayout(aliasServerRoot);
    const installed = await new ReleaseInstaller(layout).installArchive({ archivePath, target: "linux-x64", version: "1.2.5" });
    await new ReleaseManager(layout).applyPending();
    // runtime/node 换成指向系统 echo 的链接：能观察 launcher 实际 exec 的 release，又不触发 XProtect 首次扫描。
    await rm(join(installed.releaseDir, "runtime", "node"));
    await symlink("/bin/echo", join(installed.releaseDir, "runtime", "node"));
    const output = await new Promise<string>((resolve, reject) => {
      execFile("/bin/sh", [join(aliasServerRoot, "bin", "quin"), "serve", "--daemon"], (error, stdout, stderr) => {
        if (error) reject(new Error(`${error.message}: ${stderr}`));
        else resolve(stdout);
      });
    });
    expect(output.trim()).toBe(`${join(installed.releaseDir, "runtime", "server-cli.js")} serve --daemon`);
  });

  it("reuses an identical immutable release without deleting or replacing its live directory", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-release-installer-immutable-"));
    const layout = resolveServerLayout(join(root, "server"));
    const archiveRoot = join(root, "quin-server-linux-x64");
    await mkdir(join(archiveRoot, "runtime"), { recursive: true });
    await writeFile(join(archiveRoot, "runtime", "node"), "node", "utf8");
    await writeFile(join(archiveRoot, "runtime", "server-cli.js"), "", "utf8");
    await writeFile(join(archiveRoot, "runtime", "server-core.js"), "", "utf8");
    await writeFile(join(archiveRoot, "runtime", "quin.cjs"), "", "utf8");
    await writeFile(join(archiveRoot, "runtime", "package.json"), JSON.stringify({ type: "module" }), "utf8");
    await writeFile(join(archiveRoot, "manifest.json"), JSON.stringify({
      product: "quin-server",
      target: "linux-x64",
      appVersion: "2.0.0",
      nodeVersion: "22.16.0",
      entrypoints: { cli: "runtime/server-cli.js", core: "runtime/server-core.js", agent: "runtime/quin.cjs" },
      native: ["node-pty"],
    }), "utf8");
    const archivePath = join(root, "release.tar.gz");
    const { execFile } = await import("node:child_process");
    await new Promise<void>((resolve, reject) => execFile(resolveHostTarCommand(), ["-czf", "release.tar.gz", "quin-server-linux-x64"], { cwd: root }, (error) => error ? reject(error) : resolve()));
    const installer = new ReleaseInstaller(layout);
    const [first, concurrent] = await Promise.all([
      installer.installArchive({ archivePath, target: "linux-x64", version: "2.0.0" }),
      installer.installArchive({ archivePath, target: "linux-x64", version: "2.0.0" }),
    ]);
    expect(concurrent.releaseDir).toBe(first.releaseDir);
    const firstDirectory = await stat(first.releaseDir);
    const second = await installer.installArchive({ archivePath, target: "linux-x64", version: "2.0.0" });

    expect(second.releaseDir).toBe(first.releaseDir);
    expect((await stat(second.releaseDir)).ino).toBe(firstDirectory.ino);
    await expect(readFile(join(second.releaseDir, "runtime", "node"), "utf8")).resolves.toBe("node");
    expect((await readdir(layout.releasesDir)).filter((entry) => entry.startsWith(".incoming-"))).toEqual([]);
  });

  it("rejects an existing release whose immutable archive identity is missing", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-release-installer-conflict-"));
    const layout = resolveServerLayout(join(root, "server"));
    const archiveRoot = join(root, "quin-server-linux-x64");
    await mkdir(join(archiveRoot, "runtime"), { recursive: true });
    await writeFile(join(archiveRoot, "runtime", "node"), "node", "utf8");
    await writeFile(join(archiveRoot, "runtime", "server-cli.js"), "", "utf8");
    await writeFile(join(archiveRoot, "runtime", "server-core.js"), "", "utf8");
    await writeFile(join(archiveRoot, "runtime", "quin.cjs"), "", "utf8");
    await writeFile(join(archiveRoot, "manifest.json"), JSON.stringify({
      product: "quin-server",
      target: "linux-x64",
      appVersion: "2.1.0",
      nodeVersion: "22.16.0",
      entrypoints: { cli: "runtime/server-cli.js", core: "runtime/server-core.js", agent: "runtime/quin.cjs" },
      native: ["node-pty"],
    }), "utf8");
    const archivePath = join(root, "release.tar.gz");
    const { execFile } = await import("node:child_process");
    await new Promise<void>((resolve, reject) => execFile(resolveHostTarCommand(), ["-czf", "release.tar.gz", "quin-server-linux-x64"], { cwd: root }, (error) => error ? reject(error) : resolve()));
    const installer = new ReleaseInstaller(layout);
    const first = await installer.installArchive({ archivePath, target: "linux-x64", version: "2.1.0" });
    // `.release-integrity.json` 是“该目录即本 archive 副本”的唯一证据。记录缺失时无法证明
    // 可复用，必须按不可变 release 冲突拒绝；记录存在但内容被篡改属于 damaged 自愈重放路径，
    // 由 componentCache 的用例覆盖，这里只锁住“身份缺失即拒绝”。
    await rm(join(first.releaseDir, RELEASE_INTEGRITY_FILE), { force: true });

    await expect(
      installer.installArchive({ archivePath, target: "linux-x64", version: "2.1.0" }),
    ).rejects.toThrow(/immutable release conflict/);
  });
});
