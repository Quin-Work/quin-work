import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

// 仓库根目录：packages/desktop/test -> 上三级
const repoRoot = resolve(import.meta.dirname, "../../..");
const scriptsDir = join(repoRoot, "scripts");

/**
 * 在 scripts 目录执行 Python 脚本。
 * 失败时不抛错，返回退出码与已捕获输出，便于断言负例路径。
 */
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

/**
 * 直接读取 PNG 的 IHDR 块拿宽高，不引入图像解码依赖。
 * PNG 结构：8 字节签名 + 4 字节块长 + 4 字节类型（IHDR）+ 宽(4) + 高(4)，均为大端。
 */
function readPngSize(path: string): { width: number; height: number } {
  const buffer = readFileSync(path);
  assert.ok(buffer.length >= 24, `${path} 不是完整的 PNG`);
  assert.equal(buffer.readUInt32BE(0), 0x89504e47, `${path} 缺少 PNG 签名`);
  assert.equal(buffer.toString("ascii", 12, 16), "IHDR", `${path} 首个块不是 IHDR`);
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

/** 生成占位源图并构建完整产物到临时目录；由调用方负责清理 dir。 */
function buildAtlas(): { dir: string; out: string } {
  const dir = mkdtempSync(join(tmpdir(), "pet-atlas-build-"));
  try {
    const source = join(dir, "atlas-source.png");
    const out = join(dir, "out");
    const placeholder = runPython(["placeholder_pet_atlas.py", source]);
    assert.equal(placeholder.status, 0, placeholder.stderr);
    const build = runPython(["build_pet_atlas.py", "--source", source, "--out", out]);
    assert.equal(build.status, 0, build.stderr);
    return { dir, out };
  } catch (error) {
    rmSync(dir, { recursive: true, force: true });
    throw error;
  }
}

/** 构建一次产物，执行断言后清理临时目录。 */
function withBuiltAtlas(assertions: (out: string) => void): void {
  const { dir, out } = buildAtlas();
  try {
    assertions(out);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("产物完整性：图集尺寸与 pet.json 符合契约", () => {
  withBuiltAtlas((out) => {
    const atlas = join(out, "spritesheet.png");
    const codexAtlas = join(out, "codex", "spritesheet.png");
    assert.ok(existsSync(atlas), "缺少 spritesheet.png");
    assert.ok(existsSync(codexAtlas), "缺少 codex/spritesheet.png");

    // 全量图集 12 行，Codex 派生包裁掉 Quin 扩展的 sleeping 行（11 行）
    assert.deepEqual(readPngSize(atlas), { width: 1536, height: 2496 });
    assert.deepEqual(readPngSize(codexAtlas), { width: 1536, height: 2288 });

    const pet = JSON.parse(readFileSync(join(out, "pet.json"), "utf8"));
    assert.equal(pet.id, "quin");
    assert.equal(pet.spriteVersionNumber, 2);
    assert.equal(pet.spritesheetPath, "spritesheet.png");
    assert.equal(pet.displayName, "Quin");
  });
});

test("manifest 正确性：行表与热区覆盖全部使用帧", () => {
  withBuiltAtlas((out) => {
    const quin = JSON.parse(readFileSync(join(out, "quin-pet.json"), "utf8"));
    assert.equal(quin.cellWidth, 192);
    assert.equal(quin.cellHeight, 208);
    assert.equal(quin.columns, 8);
    assert.equal(quin.rows.length, 12);

    for (const row of quin.rows) {
      for (const field of ["row", "key", "frames", "durationsMs", "loop", "static"]) {
        assert.ok(field in row, `第 ${row.row} 行缺少字段 ${field}`);
      }
      assert.equal(
        row.durationsMs.length,
        row.frames,
        `第 ${row.row} 行（${row.key}）durationsMs 数量应等于 frames`,
      );
    }

    assert.equal(quin.rows[0].key, "idle");
    assert.equal(quin.rows[0].frames, 6);
    assert.equal(quin.rows[0].durationsMs.length, 6);
    assert.equal(quin.rows[11].key, "sleeping");
    assert.equal(quin.rows[11].frames, 8);

    const expectedCells = quin.rows.reduce(
      (total: number, row: { frames: number }) => total + row.frames,
      0,
    );
    assert.equal(expectedCells, 81);

    const hitboxes = JSON.parse(readFileSync(join(out, "atlas-hitboxes.json"), "utf8"));
    assert.equal(hitboxes.cellWidth, 192);
    assert.equal(hitboxes.cellHeight, 208);
    assert.equal(
      Object.keys(hitboxes.cells).length,
      expectedCells,
      "热区键数应等于各行帧数之和",
    );
    for (const key of Object.keys(hitboxes.cells)) {
      assert.match(key, /^\d+-\d+$/u, `热区键格式错误: ${key}`);
    }

    const first = hitboxes.cells["0-0"];
    assert.ok(first, "idle 首帧应有热区");
    assert.equal(first.length, 4, "热区应为 [x1, y1, x2, y2] 四个数字");
    const [x1, y1, x2, y2] = first;
    assert.ok(
      x1 >= 0 && x1 < x2 && x2 <= 192,
      `热区 x 越界: ${JSON.stringify(first)}`,
    );
    assert.ok(
      y1 >= 0 && y1 < y2 && y2 <= 208,
      `热区 y 越界: ${JSON.stringify(first)}`,
    );
  });
});

test("坏图集构建失败且不落盘任何产物", () => {
  const dir = mkdtempSync(join(tmpdir(), "pet-atlas-build-bad-"));
  try {
    const badSource = join(dir, "bad-atlas.png");
    const out = join(dir, "out");
    const generated = runPython(["pet_atlas_fixtures.py", "empty-cell", badSource]);
    assert.equal(generated.status, 0, generated.stderr);

    const result = runPython(["build_pet_atlas.py", "--source", badSource, "--out", out]);
    assert.notEqual(result.status, 0, "校验不通过时构建应返回非 0 退出码");

    // 失败原因应可归因到空的自用格
    const report = JSON.parse(result.stdout) as { ok: boolean; errors: { code: string }[] };
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some((item) => item.code === "used-cell-empty"),
      `报告遗漏 used-cell-empty: ${JSON.stringify(report.errors)}`,
    );

    // 失败路径必须在 mkdir 之前退出，不能留下半成品
    assert.ok(
      !existsSync(out) || readdirSync(out).length === 0,
      `失败构建不应落盘产物，实际残留: ${existsSync(out) ? readdirSync(out).join(", ") : ""}`,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
