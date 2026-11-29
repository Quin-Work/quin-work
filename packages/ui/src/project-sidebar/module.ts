/**
 * project-sidebar 模块清单。
 *
 * 自上游同名模块移植，但**暂不登记进 architecture-policy**：Quin 这一层还没有
 * project RPC 端口，模块目前只提供本地投影与默认关闭的开关；
 * 等数据面接通后再把 requires 与公开入口写进架构策略。
 *
 * 远端一侧已按上游同一套实现补齐：目录 owner（`useProjectTree`）、导航
 * （`remote-navigation` / `useProjectTaskNavigation`）、文件树（`useProjectFileTree`）、
 * 连接诊断与同步菜单。手机 relay v2 专用的 renderer 动作（`useWebRemoteControlRendererActions`）
 * 按既定口径不迁。
 */
export const projectSidebarModule = {
  id: "project-sidebar",
  requires: ["shared", "services", "ui"],
  provides: ["project-sidebar"],
  publicEntrypoints: [
    "index.tsx",
    "contract.ts",
    "ProjectSidebarMount.tsx",
    "flag.ts",
    "useProjectTree.ts",
  ],
} as const;
