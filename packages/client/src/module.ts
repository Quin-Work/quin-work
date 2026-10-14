/**
 * client 模块清单（PRD-Quin-Work.md FR-12.12：新模块从第一天进治理）。
 *
 * 渲染进程侧的连接与代理层（WebSocket / MessagePort / remote service access）：把宿主或远端 Host 暴露的服务接成可调用对象。
 */
export const clientModule = {
  id: "client",
  requires: ["rpc", "services", "shared"],
  provides: ["renderer-service-access", "websocket-transport"],
  /** 跨模块只允许从 contract.ts 进入（口径见 rpc/src/module.ts 的注释：包名导入不参与该判定）。 */
  publicEntrypoints: ["contract.ts"],
  owner: "platform-runtime",
} as const;
