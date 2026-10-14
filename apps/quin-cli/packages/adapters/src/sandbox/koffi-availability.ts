/**
 * koffi 可用性探测（Windows 侧唯一可用的原生桥）。
 *
 * 为什么要有这个文件：`SandboxBackendCapabilities` 要如实回答"这台机器上进程树约束到底有没有"，
 * 而这取决于 koffi 这个原生模块**能不能真的加载**（打包形态、缺少 VC 运行库、被安全软件拦截
 * 都会失败）。按平台名推断是不行的——那会在一个加载失败的环境里声称有保护。
 *
 * **为什么要有多个解析基点**：同一份源码会跑在三种形态里——tsx/tsc 输出的 ESM（`import.meta.url`
 * 可用）、CJS 打包的 agent 单文件（`import.meta.url` 会被 esbuild 处理掉）、以及测试进程。
 * 只用 `import.meta.url` 会在 CJS 打包里静默失败，结果是**在一个 koffi 完全可用的机器上
 * 报告"koffi 不可用"**——那是把能力说小了，会误导用户以为连进程树约束都没有（实测踩到过）。
 * 所以这里按"能拿到的最可靠基点"逐个尝试，任一成功即算可用。
 */

import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

let cached: boolean | undefined;

/** 候选解析基点：越靠前越贴近"当前正在运行的这份代码"。 */
function candidateBases(): string[] {
  const bases: string[] = [];
  // ESM 下可用；CJS 打包里 esbuild 会把它变成 undefined 或空串，所以必须判断。
  const metaUrl = typeof import.meta?.url === "string" ? import.meta.url : "";
  if (metaUrl.startsWith("file:")) bases.push(metaUrl);
  // 正在运行的入口文件（打包成 .cjs 时的实际形态）。
  const entry = process.argv[1];
  if (entry) bases.push(pathToFileURL(entry).href);
  // 兜底：当前工作目录（连入口都拿不到时的最后一条路）。
  bases.push(pathToFileURL(`${process.cwd()}/`).href);
  return bases;
}

/** koffi 的可加载形态（`require` 在 ESM 里不存在，必须经 createRequire）。 */
export type KoffiModule = typeof import("koffi");

/**
 * 同步加载 koffi；解析基点逐个尝试（理由与 `isKoffiLoadable` 相同：打包成 CJS 单文件时
 * `import.meta.url` 不可用，只用它会让**能加载的机器**误报不可用）。失败返回 undefined。
 */
export function loadKoffiSync(): KoffiModule | undefined {
  for (const base of candidateBases()) {
    try {
      return createRequire(base)("koffi") as KoffiModule;
    } catch {
      // 换下一个基点继续试。
    }
  }
  return undefined;
}

export function isKoffiLoadable(): boolean {
  if (cached !== undefined) return cached;
  // 只有 Windows 会用它（Job Object）；其它平台不必付加载原生模块的代价。
  if (process.platform !== "win32") {
    cached = false;
    return cached;
  }
  cached = loadKoffiSync() !== undefined;
  return cached;
}

/** 仅供测试：清掉缓存，让不同基点/不同平台的分支都能被覆盖。 */
export function resetKoffiLoadableCacheForTesting(): void {
  cached = undefined;
}
