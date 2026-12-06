# Site command endpoint

部署脚本不持有部署服务凭证。`createSiteCommandEndpoint(options)` 在 agent 进程内建一个本地端点，
按 session token 认出调用方，只放行 `SITE_COMMAND_ROUTES`（`/api/v1/sites` 前缀），再由端点补上凭证转发到自建部署服务。

## 契约要点

- **监听**：POSIX 用私有临时目录里的 `endpoint.sock`（UDS），Windows 用随机名的命名管道。
  首次 `envForSession` 才监听；一个 agent 进程一个端点，跨 session 共用。
- **令牌**：每个 session 一个 `randomBytes(32)` 的 base64url 令牌，注入 `QUIN_SITE_ENDPOINT` / `QUIN_SITE_ENDPOINT_TOKEN`。
  令牌只对应「哪个 session」，不是部署服务凭证；泄漏也只能在 agent 存活期间调用放行接口。
- **路径白名单**：只有 `SITE_COMMAND_ROUTES` 列出的前缀能借到服务身份，其余一律 403。
- **请求头**：调用方只能决定 `accept` / `content-type` / `content-length`；凭证与版本头由端点决定。
- **响应头**：`connection` / `content-encoding` / `content-length` / `keep-alive` / `set-cookie` / `transfer-encoding` 丢弃（响应体已解压并按流重写）。
- **未配置服务**：`resolveSiteBaseOrigin()` 返回空时端点照常监听，但转发一律以
  `503` + `X-Quin-Site-Endpoint-Error: unconfigured` 拒绝，文案指向 `QUIN_SITE_BASE_URL`——
  插件得到的是「未部署服务」而不是含糊的连接失败。
- **调用方断开**：`res` 未写完就 close 时中止向上游的转发。

`withSiteCommandEnv(port, resolveEnv)` 包装 session 的执行端口，只给 `env` overlay 补两个键：
`base: "empty"` 的请求不注入；`resolveEnv` 失败时照常执行。`runBashWithBackgroundLifecycle` /
`waitForBackgroundTask` 不在 `ExecutionPort` 契约里，由 core 按鸭子类型探测，这里按同样规则透传。

## 与上游 ZCode 的差异

上游端点向 host 现取官方身份头并转发到官方 `zcode-server`（Sites 云服务）。Quin 不接官方服务，
因此最后一跳改为「可配置的自建部署服务基址 + 可选 Bearer 凭证」；服务端未就绪时以 `unconfigured` 降级，
端点本身（监听、令牌、白名单、头过滤、环境净化）逐条保留。
