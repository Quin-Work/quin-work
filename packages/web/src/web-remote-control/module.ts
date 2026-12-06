// 上游 a4b44451 packages/web/src/web-remote-control/module.ts
//
// Quin 适配：上游 requires 列的是上游自己的模块 id（mobile-ui / web-auth /
// web-remote-relay 等）；Quin 没有同名边界，这里按 architecture-policy.yaml 的实际
// 模块名收敛。`web` 本身在政策里是 managed: false，本文件只作边界说明用途。
export const webRemoteControlModule = {
  id: "web-remote-control",
  requires: ["client", "shared", "ui", "web", "web-remote-relay"],
  provides: ["web-remote-control"],
  publicEntrypoints: [
    "index.ts",
    "contract.ts",
    "views.ts",
    "adapters/webRemoteControlThemeSeed.ts",
  ],
} as const;
