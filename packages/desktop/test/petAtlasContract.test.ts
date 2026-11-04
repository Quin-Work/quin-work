import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { ATLAS_ROWS } from "@quin/shared";

// 仓库根目录：packages/desktop/test -> 上三级
const repoRoot = resolve(import.meta.dirname, "../../..");
const scriptsDir = join(repoRoot, "scripts");

/** 在 scripts 目录执行 Python 脚本，失败时返回退出码与已捕获输出。 */
function runPython(args: string[]): { status: number; stdout: string; stderr: string } {
  try {
    const stdout = execFileSync("python", args, { cwd: scriptsDir, encoding: "utf8" });
    return { status: 0, stdout, stderr: "" };
  } catch (error) {
    const failure = error as { status?: number; stdout?: string; stderr?: string };
    return {
      status: failure.status ?? -1,
      stdout: failure.stdout ?? "",
      stderr: failure.stderr ?? "",
    };
  }
}

interface PetManifestRow {
  row: number;
  key: string;
  frames: number;
  durationsMs: number[];
  loop: boolean;
  static: boolean;
}

interface PetManifest {
  cellWidth: number;
  cellHeight: number;
  columns: number;
  rows: PetManifestRow[];
}

/** 用 Python 侧生成占位图并构建图集，读回 quin-pet.json；调用方负责清理 dir。 */
function buildManifest(): { dir: string; manifest: PetManifest } {
  const dir = mkdtempSync(join(tmpdir(), "pet-atlas-contract-"));
  try {
    const source = join(dir, "atlas.png");
    const out = join(dir, "out");
    const placeholder = runPython(["placeholder_pet_atlas.py", source]);
    assert.equal(placeholder.status, 0, placeholder.stderr);
    const build = runPython(["build_pet_atlas.py", "--source", source, "--out", out]);
    assert.equal(build.status, 0, build.stderr);
    const manifest = JSON.parse(readFileSync(join(out, "quin-pet.json"), "utf8")) as PetManifest;
    return { dir, manifest };
  } catch (error) {
    rmSync(dir, { recursive: true, force: true });
    throw error;
  }
}

test("Python 构建产物的行契约与 TS ATLAS_ROWS 逐项一致", () => {
  const { dir, manifest } = buildManifest();
  try {
    // 单元格尺寸契约
    assert.equal(manifest.cellWidth, 192);
    assert.equal(manifest.cellHeight, 208);
    assert.equal(manifest.columns, 8);

    assert.equal(
      manifest.rows.length,
      ATLAS_ROWS.length,
      "Python 与 TS 的行数不一致",
    );

    for (let index = 0; index < ATLAS_ROWS.length; index += 1) {
      const expected = ATLAS_ROWS[index]!;
      const actual = manifest.rows[index]!;
      const label = `第 ${index} 行 ${expected.key}`;

      assert.equal(actual.row, expected.row, `${label} 的 row 不一致`);
      assert.equal(actual.key, expected.key, `${label} 的 key 不一致`);
      assert.equal(actual.frames, expected.frames, `${label} 的 frames 不一致`);
      assert.equal(actual.loop, expected.loop, `${label} 的 loop 不一致`);
      assert.equal(actual.static, expected.static, `${label} 的 static 不一致`);

      // 逐元素比较时长，顺序错误（如末帧长停顿被挪到首位）也能被捕获
      assert.deepEqual(
        actual.durationsMs,
        [...expected.durationsMs],
        `${label} 的 durationsMs 不一致`,
      );
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
