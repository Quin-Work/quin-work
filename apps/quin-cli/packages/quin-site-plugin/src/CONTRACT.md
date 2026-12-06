# quin-site-panel

quin-site 插件自带的 Sites 面板（UI plugin）：插件 MCP server（`server/`）把自建部署服务的 `/api/v1/sites/*` 包装成面板可读的资源和三个写工具，面板页面（`ui/`）用 `@modelcontextprotocol/ext-apps` 渲染。

不变量：

- 模型看不到：工具全部 `_meta.ui.visibility: ["app"]`，server 不返回 instructions。Agent 只经 Skill + CLI 操作站点。
- 读走资源，写走工具。资源 URI 以插件名开头、路径与 REST 一致，只放行契约里的读接口和查询参数；写只有改名、角标和删除三个工具，经宿主现有审批链。
- **不接官方服务**：部署服务基址与凭证只从进程环境读（`QUIN_SITE_BASE_URL` / `QUIN_SITE_TOKEN`），与 `bootstrap/src/site-command-endpoint/` 同一套语义；不缓存、不落盘、不写日志。
  未配置基址时 server 不发任何请求，直接返回 `{ error: { reason: "unconfigured" } }`，面板显示「未配置部署服务」与配置方法。
- 401 不重试：凭证来自环境，用户改完配置后下一轮轮询自然重试。
- 构建必定产出 `SITES_PANEL_OUTPUTS`（`dist/server.mjs`、`dist/ui/panel.html`），官方插件定义把它们列为必需资产；改产物路径时这两处一起改。产物自包含，运行时不读 `node_modules`。
- 入口隐藏：插件默认不启用（`defaultEnabled: false`），商店列表由 `packages/ui/src/settings/pluginStoreListing.ts` 的隐藏名单过滤。
