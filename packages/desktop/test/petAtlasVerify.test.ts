import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

// 仓库根目录：packages/desktop/test -> 上三级
const repoRoot = resolve(import.meta.dirname, "../../..");

/**
 * 在 scripts 目录下执行 Python 脚本。
 * 失败时不抛错，返回退出码与已捕获的 stdout，便于断言校验报告。
 */
function runPython(args: string[]): { status: number; stdout: string } {
  try {
    const stdout = execFileSync("python", args, { cwd: join(repoRoot, "scripts"), encoding: "utf8" });
    return { status: 0, stdout };
  } catch (error) {
    const failure = error as { status?: number; stdout?: string };
    return { status: failure.status ?? -1, stdout: failure.stdout ?? "" };
  }
}

test("占位图集通过校验", () => {
  const dir = mkdtempSync(join(tmpdir(), "pet-atlas-"));
  try {
    const file = join(dir, "atlas.png");
    runPython(["placeholder_pet_atlas.py", file]);
    const result = runPython(["verify_pet_atlas.py", file]);
    const report = JSON.parse(result.stdout) as { ok: boolean; errors: unknown[] };
    assert.equal(result.status, 0, JSON.stringify(report.errors));
    assert.equal(report.ok, true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("尺寸不符时校验失败并指出 code", () => {
  const dir = mkdtempSync(join(tmpdir(), "pet-atlas-bad-"));
  try {
    const file = join(dir, "bad.png");
    runPython([
      "-c",
      [
        "from PIL import Image",
        `Image.new('RGBA', (1500, 2496), (0, 0, 0, 0)).save(r'${file.replace(/\\/gu, "\\\\")}')`,
      ].join("\n"),
    ]);
    const result = runPython(["verify_pet_atlas.py", file]);
    assert.equal(result.status, 1);
    const report = JSON.parse(result.stdout) as { ok: boolean; errors: { code: string }[] };
    assert.equal(report.ok, false);
    assert.ok(report.errors.some((item) => item.code === "atlas-size"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

//: 每条校验规则的负例：破坏方式 -> 期望报告中的 code
const brokenVariants: { kind: string; code: string }[] = [
  { kind: "shift-x", code: "anchor-center" },
  { kind: "lift", code: "anchor-baseline" },
  { kind: "shrink", code: "height-deviation" },
  { kind: "empty-cell", code: "used-cell-empty" },
  { kind: "dirty-unused", code: "unused-cell-not-transparent" },
  { kind: "outside-safe", code: "safe-box" },
  { kind: "look-shift", code: "look-diff" },
];

for (const { kind, code } of brokenVariants) {
  test(`变体 ${kind} 校验失败并报告 ${code}`, () => {
    const dir = mkdtempSync(join(tmpdir(), `pet-atlas-${kind}-`));
    try {
      const file = join(dir, "variant.png");
      const generated = runPython(["pet_atlas_fixtures.py", kind, file]);
      assert.equal(generated.status, 0, generated.stdout);

      const result = runPython(["verify_pet_atlas.py", file]);
      assert.equal(result.status, 1, `期望退出码 1，实际 ${result.status}`);
      const report = JSON.parse(result.stdout) as { ok: boolean; errors: { code: string }[] };
      assert.equal(report.ok, false);
      assert.ok(
        report.errors.some((item) => item.code === code),
        `报告遗漏 ${code}: ${JSON.stringify(report.errors)}`,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}
