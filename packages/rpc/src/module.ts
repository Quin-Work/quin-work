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
   * 跨模块只允许从 contract.ts 进入。
   *
   * 注意口径：治理脚本只解析**相对路径**导入，`@quin/rpc` 这类包名导入不参与 deep-import 判定
   * （见 `scripts/architecture/policy.mjs` 的 `resolveImport`，非相对说明符直接返回 null）。
   * 所以这里声明公开入口的意义是**约束包内与相对导入**、并让"这个模块对外是什么"有单一落点，
   * 不是"所有调用方都会被拦住"。
   */
  publicEntrypoints: ["contract.ts"],
  owner: "platform-runtime",
} as const;
