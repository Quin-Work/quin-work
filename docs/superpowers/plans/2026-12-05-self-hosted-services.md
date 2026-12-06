# Quin 自建服务端方案（2026-12-05 设计稿 · 待审核）

> 范围：预装工具资源托管（阶段 5）、site 部署服务、手机远控 V2 relay 三件事的共同服务端。
> 依据：2026-12-03-handoff.md §九；客户端契约由本仓源码调研得出（引用见文末）。
> **本文只出方案，不含实现**。先审核决策项（§八）再开工。

## 一、结论摘要

三块能力都能落在**一个后端**上，但它们的难度与阻塞点完全不同：

| 能力 | 服务端职责 | 难度 | 真阻塞 |
|---|---|---|---|
| 预装工具资源托管 | 纯静态文件托管，无 API、无鉴权 | 极低（1–2 天） | **1.71 GiB 归档字节从哪来**（客户端 sha256 写死，换字节=重做 2636 行 catalog） |
| 手机 V2 relay | 设备注册表 + 一次性 token + WS 哑管道转发 | 中（1–2 周） | **`getQuinJwtToken()` 恒 null**，客户端根本到不了服务端 |
| site 部署 | REST + 部署状态机 + 跑用户代码 + 日志 | 高（3–4 周） | 运行时隔离与安全、配额、TLS/域名 |

建议顺序：**先定 D2（归档来源）→ 静态托管 → relay（先做 D3 的 JWT 小改）→ site**。
理由：静态托管零风险、能立刻让「未配置资源源」消失；relay 价值最高但依赖一个客户端小改动；site 会引入「执行用户代码」的攻击面，必须最后做且单独设计。

## 二、边界（不变）

- 不接上游官方服务：官方 CDN、官方 OAuth、官方 Sites 托管、套餐/区域一律不接。
- 自建服务只服务于「Quin 客户端自己」：现有三处降级路径（`target=null`、`503 unconfigured`、`auth-required`）继续保留，服务端缺席时行为不变。
- 零遥测：服务端只做业务转发与部署，不采集使用数据（`[[quin-excludes-upstream-telemetry]]`）。

## 三、总体架构

```
                        ┌─────────────────────────────┐
  桌面 App ──静态GET────▶│  A. tools CDN（无状态）      │  静态文件 / 对象存储 + CDN
                        └─────────────────────────────┘

  移动浏览器 ──HTTP/WS──▶┌─────────────────────────────┐
                        │  B. relay（有状态、哑管道）   │  设备注册 + token + WS 路由
  桌面 App ──WS/HTTP────▶└─────────────────────────────┘

  CLI/面板 ──本机端点──▶┌─────────────────────────────┐
                        │  C. site 服务（有状态）       │  REST + 构建/运行沙箱 + 日志
                        └─────────────────────────────┘
```

三者共用：TLS 终止、反向代理、进程监督、基础监控（只看健康与错误，不做用户行为遥测）。
**可以部署为同一个进程/同一 compose**，但代码上三块互不依赖，允许分批上线。

---

## 四、能力 A：预装工具资源托管

### 4.1 客户端契约（已实现，服务端必须适配）

- 目录布局固定：`<baseUrl>/<toolId>/<resourceId>/<resourceId>.tar.gz`，与 `catalog.json` 的 `archive.path` 逐字相同（`shared/src/preinstalled-tools/contract.ts:141-144` 的 `joinDownloadUrl`，段级 `encodeURIComponent`）。
- `sha256` 与 `sizeBytes` **内嵌在客户端 catalog**，服务端不提供 manifest/`.sha256`，客户端也从不请求这类文件。
- 下载是**纯全量 GET**：只发 `accept-encoding: identity`，不发 Range / ETag / If-None-Match；不支持断点续传；超长即判校验失败（`desktop/src/preinstalled-tools/download.ts:75-111`）。
- 允许 302（undici 默认跟随），所以文件本体可放对象存储，源站只做重定向。
- 并发上限为 1（`coordinator.ts:198-240` 全局串行），单次安装只会打一个文件。

### 4.2 服务端要做什么

1. **取得 15 个归档**（1.71 GiB；清单见 §4.4）。
2. 原样托管，**不得重新压缩、改名、重新打包**——文件字节必须与 catalog 内 sha256 完全一致。
3. 配置 `QUIN_PREINSTALLED_TOOLS_CDN_BASE_URL`（支持逗号分隔多基址，按序回退）。
4. 建议：对象存储 + CDN 前置，源站只放 15 个文件；`Cache-Control: immutable`（文件名带资源版本 r1/r2/r3，不会变）。

### 4.3 核心风险：字节来源（D2）

catalog 里的 15 个 sha256 是**上游 ZCode 打包的归档**。Quin 手上没有这些字节，且上游 CDN 属排除项。两条路：

| 方案 | 做法 | 代价 |
|---|---|---|
| A. 沿用上游字节 | 从上游发布渠道取得同版本归档，校验 sha256 后自托管 | 需确认上游归档的分发许可与「可再分发」边界；用户/团队需接受这些二进制的来源 |
| B. 自行构建 | 用相同版本自行构建（conda-forge / LibreOffice 官方包 / pandoc 官方包），再重写 catalog 的 sha256/sizeBytes/requiredFiles/rewrite | 1.71 GiB 构建链 + **2636 行 catalog 重做**，且 rewrite 占位符（`/__zcode_python_install__`、conda 长路径）必须在新构建里原样存在 |

**推荐 A**，前提是确认许可；否则 B 是数周级工程，建议直接推迟阶段 5。
无论哪条路，`zcode-tool-resource.json`、`zcode/constraints.txt`、`/__zcode_python_install__`、conda 长路径占位符都不能改名（归档字节绑定，见 `contract.ts:193-199`、`validation.ts:13-80`）。

### 4.4 归档清单（catalog 实测）

| toolId | darwin-arm64 | darwin-x64 | win32-x64 |
|---|---|---|---|
| python 3.12.16 | 173.4 MB | 120.9 MB | 106.2 MB |
| qpdf 12.4.2 | 4.2 MB | 4.0 MB | 4.3 MB |
| pandoc | 35.1 MB (3.1.12.2) | 23.3 MB (3.8.1) | 42.4 MB (3.13，兼容 arm64) |
| poppler 26.10.0 | 32.6 MB | 33.3 MB | 30.1 MB（兼容 arm64） |
| libreoffice 26.8.1 | 331.1 MB | 340.2 MB | **554.2 MB** |

合计 1.71 GiB；解压 4.93 GiB。Windows 归档不覆盖 arm64 的：python / qpdf / libreoffice（arm64 Windows 会显示「不支持」）。

### 4.5 验收

- 五个工具在 UI 里从「未配置资源源」变为可安装；每个平台至少实装一条（Windows x64 + macOS arm64 优先）。
- 断网 / 换错基址时回到原降级行为，不崩、不写脏安装记录。

---

## 五、能力 B：site 部署服务

### 5.1 客户端契约（已实现，服务端必须适配）

链路：`CLI(quin-site.mjs) → 本地端点(bootstrap) → 自建服务`。端点只放行 `/api/v1/sites*`，附加 `Authorization: Bearer $QUIN_SITE_TOKEN` 与 `X-Quin-App-Version`，其他头一律丢弃（`bootstrap/src/site-command-endpoint/endpoint.ts:126-147`）。

服务端必须实现的 REST 面（`quin-site-plugin/skills/site-deploy/scripts/quin-site.mjs:146-168`）：

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/api/v1/sites?limit&cursor` | 站点分页列表 |
| POST | `/api/v1/sites` | 建站 |
| GET / PATCH / DELETE | `/api/v1/sites/{id}` | 详情 / 改名·上下线·域名前缀·角标·实例模式 / 删站 |
| POST | `/api/v1/sites/{id}/deployments` | 建部署（body 含 `artifactSize`） |
| PUT | `/api/v1/sites/{id}/deployments/{id}/package` | 上传 gzip tar 包（`Content-Length` 必须等于 `artifactSize`） |
| GET | `/api/v1/sites/{id}/deployments/{id}` | 部署状态 |
| GET | `/api/v1/sites/{id}/deployments/{id}/logs?offset` | 增量日志 |
| GET | `/api/v1/sites/usage` | 配额 |
| GET | `/api/v1/sites/{id}/analytics?range=24h\|7d\|30d` | 访问统计 |
| GET | `/api/v1/sites/plans`、`/api/v1/sites/analytics/pv24h?siteIds=`、`/api/v1/sites/{id}/cover` | 面板用（`quin-site-plugin/src/server/routes.ts:26-101`） |

统一信封 `{code, msg, data, logid}`，`code:0` 成功；业务码沿用 `errors.mjs:5-89` 的 3xxx 表（3610 部署进行中、3603 已上传、3604 重传、3608 角标付费、3611 改名机审、3614 前缀机审等）；HTTP 401 → CLI `UNAUTHENTICATED` exit 2。

### 5.2 部署产物与运行时

- 产物：**单个 gzip 压缩的 tar 流**（内存构建，`application/gzip`），ustar + PAX 扩展头，二进制 0755（`stage.mjs:262-299`）。
- 包根 = 云端 `/app`，必须有 `start.sh`（LF），运行时 `bash /app/start.sh`，监听 `0.0.0.0:3000`，`GET /` 90 秒内 <500 即健康。
- 服务端预检必须镜像本地 preflight：`start.sh` 缺失/CRLF、文件数 ≤20000、解包 ≤400MB、单文件 ≤25MB、路径深度 ≤32、禁止 `.env*`、`package.json` 必须带 `node_modules/`、`requirements.txt` 必须带 `vendor/`、禁止非 linux-x64 二进制（`stage.mjs:17-23,124-203`）。违规返回 `PACKAGE_INVALID`。
- 部署状态机：`preparing → uploading → publishing → verifying → success | failed`，四态为 in-flight，终态带 `failure:{code,stage,message}`；服务端需在 10 分钟内把卡死状态兜底置 `failed`。
- 回写字段：Site 需含 `id,name,url,status,domainLabel,offlineReason?,region,badgeHidden,badgeVisible,multiInstance,currentDeployment,latestDeployment`；Deployment 需含 `id,status,artifactSize,createdAt,finishedAt,failure`（`artifactSize` 参与续传判定）。
- 域名：`{normalizedPrefix}-{4 随机字符}`，前缀小写、非法字符转 `-`、截断 30、不足 4 用 `site`。

### 5.3 服务端实现要点

1. **存储**：站点/部署元数据（SQLite 起步足够）、产物包、构建产物、日志（分块 append + offset 读）。
2. **构建/运行隔离（D5）**：每站点一个容器（Debian 12 + Node 24 + Python 3.12 + tini），只读根 + 独立可写层；CPU/内存/磁盘配额；出网默认关闭或限域；生命周期 `publishing → verifying → running`。
3. **路由/域名（D4）**：`<domainLabel>.<sites域>` 反代到对应容器 3000 端口；TLS 用通配证书或按需签发。
4. **鉴权**：校验 `Authorization: Bearer $QUIN_SITE_TOKEN`（单租户模式够用）；若要多人共用则升级为账号体系（D6）。
5. **配额与限流**：`usage` 返回站数/存储/带宽；超限返回 `QUOTA_EXCEEDED`（exit 3 语义）。
6. **观测**：只保留健康检查、错误率、部署耗时（不做用户行为遥测）。

### 5.4 风险

- **最大的风险是「执行用户代码」**：此服务本质是一个 PaaS。必须假定部署包是恶意的，隔离、配额、出网限制缺一不可。
- 若只服务少数可信用户，可先做「共享容器 + 按目录隔离」的简化版，但要在文档里写明安全边界，不能默认它安全。
- 面板的 `plans / pv24h / cover` 属上游云服务字段，自建版返回最小可用数据（空 plans、无统计或自算）。

### 5.5 验收

- `quin-site check`（本地）继续可用；`deploy` 在配置 `QUIN_SITE_BASE_URL/TOKEN` 后完整跑通：建站 → 上传 → 状态轮询 → 日志增量 → 终态 URL 可访问。
- 失败路径：包非法（exit 1）、未登录（exit 2）、配额（exit 3）、部署失败（exit 4）各一条。

---

## 六、能力 C：手机远控 V2 relay

### 6.1 客户端契约（已实现，服务端必须适配）

**HTTP（同源，Bearer JWT）**：

| 方法 | 路径 | 请求 | 响应 `data` |
|---|---|---|---|
| POST | `/api/v1/remote/token` | `{role:"terminal"\|"device"}` | `{token, expires_in}`，token 须匹配 `^[A-Za-z0-9_-]{21}[AQgw]$`（16 字节 base64url 无填充，22 字符） |
| GET | `/api/v1/remote/device` | — | `Device[]`（`{device_sid,device_mid,online,created_at,meta}`） |
| POST | `/api/v1/remote/device` | `{device_mid}` | `Device`（register，当前仓库无客户端调用方） |
| POST | `/api/v1/remote/device/delete` | `{device_sid}` | `null`（delete，无调用方） |

**WS**：`ws(s)://<relayWsUrl>?token=<一次性token>&mid=<device_mid?>`
- 出站：`auth_init{device_sid,meta:{platform,version,name},client_ts}`、`pair_status_query`、`data{payload}`。
- 入站：`auth_ack{device_sid,terminal_sid?,pair_status,server_ts}`（必须回显 `device_sid`）、`pair_status_ack`、`data`、`error{code∈AUTH_FAILED|WRONG_PARAM|KICKED|INTERNAL|DEVICE_OFFLINE}`。
- 入站帧是 **strictObject**：多一个字段整帧判非法丢弃；服务端不能加字段。
- 时间戳全部秒级；`payload` 对服务端不透明，原样转发。
- 心跳 5s（±1s）、ACK 超时 15s；重连退避 500ms→10s；`KICKED` 2–5s，60s 内二次 KICKED 判 `session-conflict`。

### 6.2 两个必须先解决的客户端侧问题

1. **JWT 恒 null（D3，硬阻塞）**
   `webAuthService.getQuinJwtToken()` 恒返回 `null`（会话是 HttpOnly cookie），入口第一件事就 `requireLogin()`，**连 HTTP 都不会发**。三个选项：
   - **C1（推荐）**：服务端新增「用同源 cookie 换短时 JWT」的端点（如 `POST /api/auth/relay-token`，HttpOnly cookie 认证 → 返回 5 分钟 JWT），客户端把 `getJwtToken()` 改成先调它。改动小（1 个适配器 + 1 个端点），保持现有 HTTP 契约不动。
   - **C2**：客户端改走同源 cookie 认证（去掉 `Authorization`），服务端接受 cookie。改动跨 relay/设备两客户端，且与「Bearer」契约脱钩。
   - **C3**：桌面/移动端各自签发静态设备 JWT（弱鉴权，仅限内网/个人部署）。
2. **WS 基址与 HTTP 不同源**
   HTTP 走 `window.location.origin`，WS 默认 `wss://www.quinwork.com/ws`（可用 `VITE_QUIN_WEB_REMOTE_CONTROL_RELAY_WS_URL` 覆盖）。自托管时要么用同一域名反代 `/ws` 与 `/api/v1/remote/*`，要么显式配置 WS 覆盖。`/api/v1/remote/ws2` 常量当前**没有任何客户端拨号**，服务端不必实现该路径（除非客户端改用它）。

### 6.3 服务端职责

1. **设备注册表**：`device_mid`（稳定机器身份，客户端生成）→ 多个 `device_sid`（连接级）；`list` 按账号返回、`online` 为实时快照；离线项不带 `meta`。
2. **一次性 token**：16 字节随机 base64url，短时效（≤5 分钟）、**消费即失效**；token 绑定 `role` 与账号。
3. **WS 路由**：terminal 与 device 按 `device_sid` 配对；`auth_init` 回 `auth_ack`（回显 `device_sid`，`pair_status=waiting|matched`）；配对后 `data` 帧按对端直接转发，**不解析 payload**。
4. **配对状态机**：`waiting` 超 30s 客户端判 `desktop-disconnected`；设备下线给 15s 宽限再发 `DEVICE_OFFLINE`。
5. **安全**：token 单次使用、绑定账号与设备；同设备重复 terminal 连接按契约可 `KICKED`；限流防刷。

### 6.4 验收

- 手机浏览器打开二维码链接 → 设备列表 → 选中 → 配对成功 → 任务列表可读、可发消息。
- 断网重连、桌面离线（`DEVICE_OFFLINE`）、二十分钟空闲后的重连三条路径各验一次。
- 未登录 / 无设备 / 设备被删除时回到友好降级页。

---

## 七、共享基础设施

- **部署形态（D1）**：起步建议单机 Docker Compose（relay + site 服务 + 对象存储/静态 + Caddy/Nginx），一个域名下三个子路径；后续可拆。
- **鉴权（D6）**：单租户（团队内部/个人）用一个静态 `QUIN_SITE_TOKEN` + 一个 relay 账号体系即可；多租户需要账号、配额、计费，属另一个量级。
- **TLS**：全站 HTTPS；site 子域用通配证书。
- **备份**：站点元数据 + 部署产物；tools 归档只读、无需备份（可从源重建）。

## 八、需要拍板的决策项

| # | 决策 | 选项 | 影响 | 拍板（2026-12-05） |
|---|---|---|---|---|
| D1 | 部署形态 | 单机 Compose / K8s / 云托管 | 决定工期与运维成本 | 待定 |
| D2 | 预装工具归档来源 | 沿用上游字节（需许可确认）/ 自行构建（数周） | 决定阶段 5 能否启动 | **不做**（阶段 5 资源托管搁置） |
| D3 | 手机鉴权 | C1 换取短时 JWT / C2 改 cookie / C3 静态 JWT | 决定 relay 能否开工 | **不做**（手机端按产品口径不需要登录；无 bearer 凭据时 `/remote` 不再进 V2，直接走口令启动器） |
| D4 | 域名与 TLS | 同域反代（`/ws` + `/api`）/ 独立子域 | 决定客户端 env 配置量 | 待定 |
| D5 | site 运行时隔离 | 每站一容器 / 共享容器 | 决定安全边界与成本 | 待定 |
| D6 | 租户模型 | 单租户 / 多租户 | 决定鉴权与配额复杂度 | 待定 |

## 九、建议批次

1. **P0（1–2 天）**：D2 拍板后，静态托管 15 个归档 + 配置 env，跑通一次 Windows 实装。
2. **P1（1–2 周）**：D3 选 C1 → 加「cookie 换 JWT」端点 + 客户端适配 → 实现 relay（token/device/WS 配对）→ 手机全链路验收。
3. **P2（3–4 周）**：site 服务（REST + 状态机 + 沙箱 + 日志），先单租户单容器，再按需加配额。
4. 三块全部落地后，§九 的「等外部条件」三项清零，真机回归只剩产品判断。

## 十、调研依据

- relay 契约：`packages/shared/src/web-remote-relay/contract.ts:119-164`、`packages/web/src/web-remote-control/adapters/{webRemoteControlV2Token,webRemoteControlDeviceClient,webRemoteControlTransport}.ts`、`packages/web/src/auth/webAuthService.ts:165-173`、`packages/shared/src/quinEndpoint.ts:254-272`
- site 契约：`bootstrap/src/site-command-endpoint/{contract.ts,endpoint.ts,CONTRACT.md}`、`quin-site-plugin/skills/site-deploy/scripts/{quin-site.mjs,stage.mjs,errors.mjs}`、`quin-site-plugin/src/server/routes.ts`
- 工具托管：`shared/src/preinstalled-tools/{contract.ts,validation.ts,rewrite-bytes.ts}`、`desktop/src/preinstalled-tools/{catalog.json,download.ts,archive.ts,installation.ts,coordinator.ts}`
- 状态与边界：`docs/superpowers/plans/2026-12-03-handoff.md` §二、§三、§九

## 十一、拍板记录（2026-12-05）

- **D2 = 不做**：阶段 5 资源托管搁置。预装工具保持现状——5 个工具仍列出、`target=null`、UI 显示「未配置资源源」、不报错。已完成的 Windows 入口 shim、受管入口内容、安装框架全部保留，将来有资源源即可直接用。
- **D3 = 不做**：手机 V2 relay 服务端与鉴权均不推进；legacy 扫码/远控通路是唯一在用路径（桌面二维码仍产 legacy 链接，现有扫码流程未变）。
- **D3 连带修复（同日）**：「手机端不需要登录也能对话」是产品口径，与上游 V2 的登录准入冲突。已在 `packages/web/src/main.tsx` 的 `shouldUseWebRemoteControlV2Entry` 加凭据前置——无 bearer 凭据时不进 V2，`/remote` 一律走 v3.15.1 口令启动器；扫码链接（含 `hash`/`t`）本来就走 legacy，行为不变。登录墙页保留但当前不可达，等 self-hosted relay 真能签发凭据后自动恢复。
- **连带待定（不擅自改 UI）**：`帮助 → 预装工具` 入口与手机 V2 设备列表入口目前会展示一条必然失败的路径。是否隐藏或改成更明确的说明文案，另议。
- **剩余可推进**：site 部署服务（唯一还缺服务端的能力；D1/D4/D5/D6 未定，尚未开工）、真机回归、Fork 入口定位。
