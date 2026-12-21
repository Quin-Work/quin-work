import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse } from "yaml";
import { afterEach, describe, expect, it } from "vitest";
import { prepareGitHubUpdateMetadata } from "../scripts/prepare-github-update-metadata.mjs";

const tempDirs: string[] = [];

function createTempOutputDir() {
  const dir = mkdtempSync(join(tmpdir(), "quin-update-metadata-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("GitHub Releases 更新清单准备", () => {
  it("macOS 按架构改名为 latest-<arch>-mac.yml 并对齐 GitHub 资产名", () => {
    const outputDir = createTempOutputDir();
    writeFileSync(
      join(outputDir, "latest-mac.yml"),
      [
        "version: 2.2.1",
        "files:",
        "  - url: Quin Work-2.2.1-mac-arm64.zip",
        "    sha512: abc",
        "    size: 123",
        "path: Quin Work-2.2.1-mac-arm64.zip",
        "sha512: abc",
        "",
      ].join("\n"),
      "utf8",
    );

    const targetPath = prepareGitHubUpdateMetadata({ outputDir, os: "mac", arch: "arm64" });

    expect(targetPath).toBe(join(outputDir, "latest-arm64-mac.yml"));
    expect(existsSync(join(outputDir, "latest-mac.yml"))).toBe(false);
    const info = parse(readFileSync(targetPath, "utf8"));
    expect(info.version).toBe("2.2.1");
    // GitHub 上传 Release 资产时把空格换成点；electron-updater 按清单 url 下载，必须同步改写。
    expect(info.path).toBe("Quin.Work-2.2.1-mac-arm64.zip");
    expect(info.files[0].url).toBe("Quin.Work-2.2.1-mac-arm64.zip");
  });

  it("Windows 按架构改名为 latest-<arch>.yml 且不会覆盖另一架构", () => {
    const outputDir = createTempOutputDir();
    const write = (arch: string) => {
      writeFileSync(
        join(outputDir, "latest.yml"),
        `version: 2.2.1\nfiles:\n  - url: Quin Work-2.2.1-win-${arch}.exe\n    sha512: abc\npath: Quin Work-2.2.1-win-${arch}.exe\nsha512: abc\n`,
        "utf8",
      );
      return prepareGitHubUpdateMetadata({ outputDir, os: "win", arch });
    };

    const arm64Path = write("arm64");
    const x64Path = write("x64");

    expect(arm64Path).toBe(join(outputDir, "latest-arm64.yml"));
    expect(x64Path).toBe(join(outputDir, "latest-x64.yml"));
    const arm64Info = parse(readFileSync(arm64Path, "utf8"));
    const x64Info = parse(readFileSync(x64Path, "utf8"));
    expect(arm64Info.files[0].url).toBe("Quin.Work-2.2.1-win-arm64.exe");
    expect(x64Info.files[0].url).toBe("Quin.Work-2.2.1-win-x64.exe");
  });

  it("缺少 electron-builder 清单时直接失败", () => {
    const outputDir = createTempOutputDir();
    expect(() => prepareGitHubUpdateMetadata({ outputDir, os: "win32", arch: "x64" })).toThrow(
      /Missing electron-builder update metadata/,
    );
  });
});
