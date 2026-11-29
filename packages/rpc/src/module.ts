/**
 * rpc 模块清单（PRD-Quin-Work.md FR-12.12：新模块从第一天进治理）。
 *
 * 这个包对本仓库其它包**零依赖**（只用 node 内置与 typescript 的工具类型），
 * 是被 services / desktop / client 反复引用的传输层底座。
 */
export const rpcModule = {
  id: "rpc",
  requires: [],
  provides: ["rpc-protocol", "rpc-channel", "rpc-remote"],
  /**
   * 两个公开入口同源导出同一批符号（contract.ts 是 re-export，见 contract.ts 文件头注释）。
   *
   * 口径说明：治理脚本按 Node/TS 解析顺序把相对路径、`@quin/rpc`、`@/`、`#src/*` 都解析成
   * 仓库内真实源文件（见 `scripts/architecture/resolver.mjs` 的 `resolveSpecifier`），
   * 因此包名导入 `@quin/rpc` 会落到 index.ts——它必须与 contract.ts 一起登记为公开入口，
   * 否则既有调用方会被判成 deep-import。
   */
  publicEntrypoints: ["contract.ts", "index.ts"],
  owner: "platform-runtime",
} as const;
