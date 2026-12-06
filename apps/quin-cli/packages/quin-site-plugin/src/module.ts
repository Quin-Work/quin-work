/**
 * quin-site-panel 模块清单（在 architecture-policy.yaml 中登记，当前为 unmanaged：
 * 面板单文件行数超过 Quin 的 400 行上限）。层：app。
 *
 * 面板不依赖仓库内其他模块：部署服务的基址与凭证都从环境读
 * （`QUIN_SITE_BASE_URL` / `QUIN_SITE_TOKEN`），与 bootstrap 的 site 命令端点同一套语义。
 */
export const quinSitePanelModule = {
  id: "quin-site-panel",
  requires: [],
  provides: ["quin-site-panel"],
  publicEntrypoints: ["index.ts", "contract.ts"],
} as const;
