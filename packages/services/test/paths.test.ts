import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DATA_BASE_DIR_MIGRATION_SYMLINK_ERROR_CODE } from "@quin/shared";
import { afterEach, describe, expect, it, vi } from "vitest";

const originalHome = process.env.HOME;
const tempHomes: string[] = [];

function makeTempHome(): string {
  const home = mkdtempSync(join(tmpdir(), "quin-paths-home-"));
  tempHomes.push(home);
  return home;
}

afterEach(() => {
  process.env.HOME = originalHome;
  while (tempHomes.length > 0) {
    const home = tempHomes.pop();
    if (home) {
      rmSync(home, { recursive: true, force: true });
    }
  }
});

describe("paths", () => {
  it("copyDataDirectory 遇到源目录里的符号链接直接拒绝，不创建目标目录", async () => {
    const oldBase = makeTempHome();
    const newBase = makeTempHome();
    process.env.HOME = oldBase;
    vi.resetModules();

    const { copyDataDirectory } = await import("../src/paths.js");
    const oldV2Dir = join(oldBase, ".quin", "v2");
    const bootstrap = join(oldV2Dir, "setting.json");
    const oldSharedSkillRoot = join(oldV2Dir, "agent-config", "claude", "skills");
    const oldWorkspaceRoot = join(oldV2Dir, "agent-config", "claude", "workspace-hash-1");
    mkdirSync(join(oldSharedSkillRoot, "demo-skill"), { recursive: true });
    writeFileSync(join(oldSharedSkillRoot, "demo-skill", "SKILL.md"), "demo", "utf-8");
    mkdirSync(oldWorkspaceRoot, { recursive: true });
    writeFileSync(join(oldWorkspaceRoot, "settings.json"), '{"model":"demo"}', "utf-8");
    writeFileSync(bootstrap, "{}", "utf-8");
    const linkType: "dir" | "junction" = process.platform === "win32" ? "junction" : "dir";
    symlinkSync(oldSharedSkillRoot, join(oldWorkspaceRoot, "skills"), linkType);

    // 旧实现把链接当非普通文件跳过，即使缺数据也能提交；新实现预检即拒绝。
    await expect(
      copyDataDirectory(oldBase, newBase, {
        bootstrapSettingsFile: bootstrap,
        commit: async () => undefined,
      }),
    ).rejects.toMatchObject({ code: DATA_BASE_DIR_MIGRATION_SYMLINK_ERROR_CODE });
    expect(existsSync(join(newBase, ".quin", "v2"))).toBe(false);
  });

  it("copyDataDirectory 会跳过 setting.json 及其原子写入瞬时文件", async () => {
    const oldBase = makeTempHome();
    const newBase = makeTempHome();
    const oldV2Dir = join(oldBase, ".quin", "v2");
    const newV2Dir = join(newBase, ".quin", "v2");
    const bootstrap = join(oldV2Dir, "setting.json");
    mkdirSync(oldV2Dir, { recursive: true });
    writeFileSync(join(oldV2Dir, "setting.json"), '{"locale":"zh-CN"}', "utf-8");
    writeFileSync(join(oldV2Dir, "setting.json.lock"), "lock", "utf-8");
    writeFileSync(join(oldV2Dir, "setting.json.123.tmp"), "temp", "utf-8");
    writeFileSync(join(oldV2Dir, "app-canary.txt"), "app-data", "utf-8");

    vi.resetModules();
    const { copyDataDirectory } = await import("../src/paths.js");
    const commits: Array<string | undefined> = [];
    await copyDataDirectory(oldBase, newBase, {
      bootstrapSettingsFile: bootstrap,
      commit: async (selectionId) => {
        commits.push(selectionId);
      },
    });

    expect(readFileSync(join(newV2Dir, "app-canary.txt"), "utf-8")).toBe("app-data");
    expect(existsSync(join(newV2Dir, "setting.json"))).toBe(false);
    expect(existsSync(join(newV2Dir, "setting.json.lock"))).toBe(false);
    expect(existsSync(join(newV2Dir, "setting.json.123.tmp"))).toBe(false);
    // 已提交的迁移会清掉凭据；只留下目标目录里的业务数据。
    expect(existsSync(join(newV2Dir, ".data-directory-migration.jsonl"))).toBe(false);
    expect(commits).toHaveLength(1);
  });

  it("提交失败时保留原目录、原指针和迁移凭据，不半迁移", async () => {
    const oldBase = makeTempHome();
    const newBase = makeTempHome();
    const oldV2Dir = join(oldBase, ".quin", "v2");
    const bootstrap = join(oldV2Dir, "setting.json");
    mkdirSync(oldV2Dir, { recursive: true });
    writeFileSync(bootstrap, "{}", "utf-8");
    writeFileSync(join(oldV2Dir, "app-canary.txt"), "app-data", "utf-8");

    vi.resetModules();
    const { copyDataDirectory } = await import("../src/paths.js");
    await expect(
      copyDataDirectory(oldBase, newBase, {
        bootstrapSettingsFile: bootstrap,
        commit: async () => {
          throw new Error("pointer commit failed");
        },
      }),
    ).rejects.toThrow("pointer commit failed");

    expect(readFileSync(join(oldV2Dir, "app-canary.txt"), "utf-8")).toBe("app-data");
    // 指针路径不变；只先落盘一次提交代数（旧版本可能丢弃该字段，缺少代数不能作为证据）。
    const persisted = JSON.parse(readFileSync(bootstrap, "utf-8")) as Record<string, unknown>;
    expect(persisted.dataBaseDir).toBeUndefined();
    expect(typeof persisted.dataDirectorySelectionId).toBe("string");
    // 完成凭据留在目标目录，下次启动据此核验指针与库身份，而不是当作新库写入。
    expect(existsSync(join(newBase, ".quin", "v2", ".data-directory-migration.jsonl"))).toBe(true);
  });

  it("Windows 数据目录不能选择 Quin Work 安装目录或其子目录", async () => {
    vi.resetModules();

    const { validateDataBaseDirTarget } = await import("../src/paths.js");
    const env = {
      ProgramFiles: "C:\\Program Files",
      LOCALAPPDATA: "C:\\Users\\tester\\AppData\\Local",
      QUIN_WINDOWS_APP_INSTALL_DIR: "C:\\Users\\tester\\AppData\\Local\\Programs\\Quin Work",
    };

    expect(
      validateDataBaseDirTarget("c:\\program files\\quin", {
        platform: "win32",
        env,
      }),
    ).toMatchObject({ ok: false });
    expect(
      validateDataBaseDirTarget("C:\\Users\\tester\\AppData\\Local\\Programs\\Quin Work\\data", {
        platform: "win32",
        env,
      }),
    ).toMatchObject({ ok: false });
  });

  it("Windows 数据目录保护不会误伤同名前缀的普通目录", async () => {
    vi.resetModules();

    const { validateDataBaseDirTarget } = await import("../src/paths.js");
    const env = {
      LOCALAPPDATA: "C:\\Users\\tester\\AppData\\Local",
      QUIN_WINDOWS_APP_INSTALL_DIR: "C:\\Users\\tester\\AppData\\Local\\Programs\\Quin Work",
    };

    expect(
      validateDataBaseDirTarget("C:\\Users\\tester\\AppData\\Local\\Programs\\QuinData", {
        platform: "win32",
        env,
      }),
    ).toEqual({ ok: true });
    expect(
      validateDataBaseDirTarget("C:\\Users\\tester\\Documents\\Quin Work", {
        platform: "win32",
        env,
      }),
    ).toEqual({ ok: true });
  });
});
