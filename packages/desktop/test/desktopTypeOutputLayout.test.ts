import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * 类型产物与运行时产物必须分家。
 *
 * `packages/desktop` 的 `pre-dev` 会 `rm -rf out`（清 tsup 产物）。历史上
 * `tsconfig.scheduler.json` / `tsconfig.guestRuntime.json` 把 composite 的 .d.ts 也写进
 * `out/`，于是每次 dev 启动后 `tsc -b` 都认为工程「已是最新」（tsbuildinfo 在包根、
 * 没被删）却找不到声明产物，消费方报 TS6305 —— 这就是交接文档里那两条「基线 tsc 错误」
 * 的真正成因。回归守住：这两个工程的 outDir 不许落在 out/ 下。
 */
const DESKTOP_DIR = resolve(process.cwd(), "packages/desktop");

function readJsonc(relativePath: string): { compilerOptions?: { outDir?: string } } {
  const raw = readFileSync(resolve(DESKTOP_DIR, relativePath), "utf8");
  return JSON.parse(raw.replace(/^\s*\/\/.*$/gm, "")) as {
    compilerOptions?: { outDir?: string };
  };
}

describe("desktop 复合工程产物布局", () => {
  for (const project of ["tsconfig.scheduler.json", "tsconfig.guestRuntime.json"]) {
    it(`${project} 的声明产物不写进 out/（pre-dev 会清掉 out）`, () => {
      const outDir = readJsonc(project).compilerOptions?.outDir ?? "";

      expect(outDir.length).toBeGreaterThan(0);
      expect(outDir.startsWith("out/")).toBe(false);
      expect(outDir.startsWith(".tsbuild/")).toBe(true);
    });
  }
});
