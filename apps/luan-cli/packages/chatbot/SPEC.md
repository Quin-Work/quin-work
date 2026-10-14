# 聊天机器人基座（FR-16）规格

> 对应 PRD-Luan-Work.md **FR-16**（8 个聊天平台的 Bot 接入，条款 N4「8 个 Bot 同一批做」）。
> 代码：`apps/luan-cli/packages/chatbot/`。当前**适配器就绪：Telegram / Discord / 飞书 / Lark**；
> **连接就绪：Telegram（长轮询）/ Discord（Gateway）**。飞书与 Lark 的长连接（事件订阅）尚未接通，
> 因此 `bot platforms` 的两列状态里它们是「适配器 就绪 / 连接 未接」。
> **8 个平台全部交付**（PRD 的 N4「同一批做」）；其中企微 / Teams / WhatsApp 需要平台侧公网入口或审核，
> 两列状态表会如实标注各自的门槛。

## 产品规则

1. **一个平台账号 = 一个 bot 实例**。实例由配置声明（令牌、允许的用户、默认工作区），
   实例之间互不共享会话状态。
2. **会话隔离**：私聊按人隔离，群/频道按群隔离。群里刻意**不**按人分——群里每个人看到的是同一段对话，
   按人分会让人以为 bot 失忆。
3. **默认最小权限**：空白名单时只响应私聊；群/频道必须显式列允许的用户 id。
   bot 自己发出的消息永远不触发处理（否则会自我递归）。
4. **默认人工审批**：bot 触发的工具调用沿用会话本身的权限模式，不因为来自聊天平台就放宽。
5. **命令**（各平台一致的语义，平台差异只在呈现）：
   - `/new [初始需求]`：在当前会话键下开一个新 Luan 会话；
   - `/stop`：停止当前运行中的任务；
   - `/status`：报告当前会话、运行状态与最近一次错误；
   - `/help`：能力与命令说明。
   未知命令**不猜**：当作普通文本交给模型。
6. **长回复分条**：按平台上限切分，切点优先级为 空行 > 换行 > 句末标点 > 空格 > 硬切；
   拼回去必须与原文一致（不丢字）。只有真正分多条时才加 `(1/3)` 形式的后缀，且只有第一条带引用回复。

## 状态所有者

| 状态 | 所有者 | 说明 |
| --- | --- | --- |
| 平台游标（如 Telegram `offset`） | 适配器 + `ChatBotCursorStore` | 只前移；落盘在"返回消息之前"，重启不会重复处理 |
| 已处理消息 id | `ChatBotCursorStore` | 每平台保留最近 500 条，用于跨平台通用的去重 |
| 会话映射（`platform:kind:id` → Luan 会话） | `ChatBotRuntime` 的 `scope` + 会话桥实现 | 运行时只算确定的键并把它交给桥；桥由宿主实现（CLI 侧） |
| 运行中的任务、权限 | 既有 session runtime | bot 不新建一套执行栈 |
| 退避状态（连续失败次数） | `ChatBotRuntime` 实例内 | 不落盘：重启后从 0 开始退避是正确行为（重启本身就重置了外部限流窗口） |

## 运行时循环（`src/runtime.ts`）

```
poll ──► 权限判定 ──► 命令? ──是──► /help /status /new /stop
  │                        └─否──► 会话桥 ask ──► 回复（按平台上限分条）
  └─► acknowledge（逐条，处理完一条落盘一条）
```

三条硬规则（都在测试里钉住）：

1. **先处理再确认**：`acknowledge` 在处理之后调用；反过来会在处理失败时永久丢消息；
2. **一条失败不杀死循环**：拉取失败按平台 `retry_after`（有则用）或指数退避（1s 起、60s 封顶）重试；
   处理失败把原因回复给用户后继续下一条；
3. **不猜测式兜底**：桥返回什么就发什么，没内容就不发；只有附件时如实说"只能处理文字"，
   不用占位文案冒充结果。

会话桥（`ChatBotSessionBridge`）由宿主实现，运行时只依赖四个方法：
`describe(scope)` / `startNewSession(scope, initialPrompt?)` / `stopCurrent(scope)` / `ask(scope, text, ctx)`。

## 接口契约

```ts
interface ChatBotAdapter {
  platform: ChatBotPlatform;
  capabilities: { maxMessageChars: number; supportsEditMessage: boolean; supportsAttachments: boolean };
  poll(signal?: AbortSignal): Promise<ChatBotInboundMessage[]>;   // 必须幂等
  send(message: ChatBotOutboundMessage): Promise<ChatBotSendResult>;
  acknowledge(messages: readonly ChatBotInboundMessage[]): Promise<void>;
}
```

- 适配器**只依赖注入的 HTTP**（`TelegramHttpPost` 形态），不引平台 SDK：8 个 SDK 会一起放大依赖体积、
  版本冲突与供应链面，而多数平台只需要 REST + 长轮询。
- 失败必须带回可操作的原因与退避信息（`retryAfterSeconds`），不吞错、不假装成功。
- 令牌**永不进日志/错误文本**：`redactTelegramToken` 会把 `bot<id>:<secret>` 形态抹掉。

## 飞书 / Lark（`src/feishu/`）

飞书与 Lark **共用一套实现**（PRD FR-16 设计要点："8 个平台实际是 7 套适配器"），
差异只有两处：API 基址（`open.feishu.cn` / `open.larksuite.com`）与 `platform` 字段
（后者决定游标文件名与会话键，因此必须按实例区分，不能硬编码）。

### 凭据与鉴权

| 项 | 规则 |
| --- | --- |
| 凭据 | **App ID + App Secret**（自建应用），不是单一 token → CLI 用 `--app-id` / `--app-secret` |
| 鉴权 | `POST /open-apis/auth/v3/tenant_access_token/internal` 换 `tenant_access_token` |
| 缓存 | 进程内缓存，**到期前 60s 主动刷新**；并发取用只发一次请求（在途 promise 复用） |
| 脱敏 | `app_secret` 与 `t-` 形态的 token 永不进日志/错误文本 |

### 收发语义

- **下发**：`POST /open-apis/im/v1/messages?receive_id_type=chat_id`，`msg_type: "text"`，
  `content` 是 `{"text": "..."}` 的 **JSON 字符串**（飞书把文本再包一层，这是最容易写错的地方）；
- **引用回复**：`POST /open-apis/im/v1/messages/{message_id}/reply`。
  回复失败（消息过旧、bot 不可见）时**退化为普通发送**——宁可少一层引用，也不能让这句话发不出去；
- **入站**：事件里的 `message.content` 同样是 JSON 字符串；`message_type !== "text"` 时按附件交付引用
  （`feishu-image://<image_key>` / `feishu-file://<file_key>`），不下载；
- **自我过滤**：飞书没有 Telegram 的 `is_bot`。只接受 `sender_type === "user"`，并按 `selfOpenId` 二次过滤；
- **@ 占位符**：群聊里提及会以 `@_user_1` 形态混进文本，映射时去掉，否则 `/new` 这类命令解析不到；
- **单条上限**：声明 `FEISHU_MAX_MESSAGE_CHARS = 4000`。飞书真实上限远高于此，
  但基座把出站统一夹在 `DEFAULT_MAX_MESSAGE_CHARS`(4000)——声明同一个值，
  避免出现"能力声明 4096、实际只发 4000"的假象（Telegram 的 4096 就是这种旧口径，保留原样不动）。

### 连接（与适配器分离）

飞书的事件订阅有两种：**长连接**（WebSocket，无需公网 IP，PRD 的「长连接优先」）与 webhook。
适配器只依赖注入的 `FeishuEventSource`：实现方负责建连/心跳/重连/ACK，把事件交给适配器；
`poll()` 只从队列取——与 Discord 的分层同一理由（协议细节易错，队列语义可共享测试思路）。

`src/feishu/long-connection.ts` 是长连接的实现，协议对着官方 SDK 核对（`protobuf.ts` 里手写了
`pbbp2.Frame` 的编解码，零依赖）：

| 环节 | 规则 |
| --- | --- |
| 取配置 | `POST /callback/ws/endpoint`（body `{AppID, AppSecret}`）→ `data.URL` + `data.ClientConfig` |
| 心跳 | 连上后不发握手帧；按 `PingInterval` 发**控制帧 ping**，pong 的 payload 带新配置（采纳，从下一轮生效） |
| 事件 | **数据帧**（`method: 1`，头 `type: event`），可能分片（`sum`/`seq`），拼完才派发（`fragments.ts`） |
| 回执 | 把同一帧原样发回、payload 换成 `{"code":200}`；不回执平台会重发 |
| 存活 | 发过 ping 后 60s 内没有任何入站帧 → 主动断开重连（只发心跳不检查回执 = 看着活着其实收不到） |
| 重连 | 用平台下发的 `ReconnectInterval` + `ReconnectNonce` 抖动，**不做指数放大**；`ReconnectCount` 用尽即停 |

### 一个必须记住的上层约束：空轮要给事件循环让步

推送型适配器（飞书 / Lark / Discord）的 `poll()` **立刻返回**，而 Telegram 的长轮询会自己阻塞。
因此 `ChatBotRuntime.run()` 在"空轮"时必须至少睡 50ms（`MIN_IDLE_YIELD_MS`）：
不睡就变成微任务热循环，事件循环永远轮不到定时器，**长连接的心跳、重连、存活看门狗全部不触发**——
表现为"bot 在跑，但消息永远不来"。这条在 `runtime.ts` 与它的用例里都有说明。

## 钉钉（`src/dingtalk/`）

接入方式是 **Stream 模式长连接**（PRD 的「长连接优先」）：不需要公网 IP，也不需要回调验签。

### 凭据与令牌

| 项 | 规则 |
| --- | --- |
| 凭据 | **AppKey + AppSecret**（自建应用）→ CLI 的 `--app-id` / `--app-secret` |
| 令牌 | `POST /v1.0/oauth2/accessToken {appKey, appSecret}` → `accessToken` / `expireIn`（**驼峰**，与老接口的 `access_token` 不同） |
| 缓存 | 进程内缓存，**到期前 5 分钟**刷新（与官方 Python SDK 同口径）；并发取用共享在途请求 |
| 脱敏 | `appSecret` 与 `accessToken` 永不进日志/错误文本 |

### 收发语义

- **入站**：Stream 帧（**纯 JSON 文本帧**）`{specVersion, type, headers, data}`，`type` ∈ SYSTEM/EVENT/CALLBACK；
  机器人消息走 `CALLBACK` + topic `/v1.0/im/bot/messages/get`，`data` 是 JSON **字符串**；
- **会话类型**：`conversationType` `"1"` 单聊 → `direct`，`"2"` 群聊 → `group`；
- **文本**：`text.content` **要 trim**（钉钉会把前导空格留在里面），否则 `/new` 解析不到；
- **自我过滤**：`senderId === chatbotUserId` 的消息是机器人自己发的，不过滤就会自我递归；
- **回复**：POST 到消息带来的 `sessionWebhook`（**随消息下发、会过期**），按会话缓存，
  过期时**如实报错**而不是假装发出去；需要长期主动推送的 REST 路径未做（见「未做」）；
- **附件**：只交付引用（`dingtalk-image://<downloadCode>` / `dingtalk-file://<downloadCode>`）；
- **单条上限**：钉钉文档站不可达，真实上限未能核实；这里与基座夹紧值一致取 4000。

### 连接（与适配器分离）

`src/dingtalk/stream-connection.ts` 实现 `DingTalkEventSource`，协议对着官方四语言 SDK 核对：

| 环节 | 规则 |
| --- | --- |
| 取接入点 | `POST /v1.0/gateway/connections/open`（`{clientId, clientSecret, ua, subscriptions}`，**必须带 `Accept: application/json`**）→ `{endpoint, ticket}`；**ticket 一次性**，每次重连都要重取 |
| 心跳 | 服务端下发 `SYSTEM/ping`，客户端**原样回包**（`code:200` + 原 headers + data 原样）；`KEEPALIVE` 只用来记活 |
| 回执 | `CALLBACK` 帧**先回执再派发**（`{code:200, headers:{contentType, messageId}, message:"OK", data:"{\"response\":…}"}`）；不回执平台约 60s 重投，去重由适配器的 `hasSeen` 负责 |
| 断连 | `SYSTEM/disconnect`：回包后重连（ticket 已失效） |
| 存活 | 120s 内没有任何入站帧就主动断开重连 |
| 重连 | `min(1s × 2ⁿ + 抖动, 60s)`（与官方 Node SDK 同口径） |

## 企业微信（`src/wecom/`）

接入方式是 **HTTP 回调**（PRD 接入表里唯一需要公网入口的一类）：
本机只监听 `127.0.0.1`，由用户自己把公网入口转发过来（反代 / 内网穿透 / 隧道）。

### 凭据与令牌

| 项 | 规则 |
| --- | --- |
| 凭据 | **corpid + 自建应用 Secret + AgentId + 回调 Token + EncodingAESKey**（五个值，CLI 分别用 `--app-id` / `--app-secret` / `--agent-id` / `--callback-token` / `--aes-key`） |
| 令牌 | `GET /cgi-bin/gettoken?corpid=&corpsecret=` → `access_token` / `expires_in`（7200s），缓存并**到期前 5 分钟刷新** |
| 失效重取 | `errcode 42001`（平台会提前失效）→ 作废缓存重取一次再发 |
| 限流 | `45009`（接口超限）与 `45033`（并发超限）→ 保守退避 60s。企微**不给 `Retry-After`**，不编造 |

### 回调协议（`crypto.ts` + `xml.ts` + `callback-server.ts`）

| 环节 | 规则 |
| --- | --- |
| 签名 | `sha1(sort([token, timestamp, nonce, encrypt]).join(""))`，**字符串字典序**；GET 验证签 `echostr`、POST 消息签密文；不匹配回 **401** |
| 解密 | AES-256-CBC，key = `Base64(EncodingAESKey + "=")`（**必须校验 32 字节**），IV = key 前 16 字节 |
| 补位 | **PKCS#7 块长 32 字节**，所以必须 `setAutoPadding(false)` 自己剥；Node 默认自动补位会直接 `bad decrypt` |
| 明文结构 | `random(16B) + msg_len(4B 大端，**字节数**) + msg + receiveid`；自建应用的 `receiveid` = corpid，**要校验** |
| GET 验证 | 解密 `echostr` 后返回**裸文本**（不加引号、无 BOM、无换行），1 秒内 |
| POST 消息 | **5 秒内**必须应答，否则企微重试三次 → 这里只入队，立刻回 **200 空 body**；回复走主动发送接口 |
| 状态码 | 签名不符 401、解密失败 400、密文缺失 400 —— 非 200 才会让企微按失败处理 |
| 去重 | `MsgId` 是 **64 位整型**（超过 `Number.MAX_SAFE_INTEGER`），全程当字符串；重复投递由适配器的 `hasSeen` 负责 |

### 收发语义

- **只有单聊**：自建应用与成员的会话天生一对一（群聊要另一套接口），`conversationId` 就是成员 UserID；
- **发送**：`POST /cgi-bin/message/send?access_token=`，body 带 `touser` / `msgtype: text` / `agentid` / `text.content`；
- **成功判据是 `errcode === 0`**，不是 HTTP 状态码；
- **单条上限**：官方是 **2048 字节**（超了静默截断），所以按**字节**分条（中文一个字 3 字节）；
  能力声明取 `floor(2048/3)`，两层都拦得住；
- **部分失败可见**：接收人不在应用可见范围时平台照发并回报 `invaliduser`，适配器把它带在结果里。

## Microsoft Teams（`src/teams/`）

接入方式是 **Bot Framework 回调**：本机监听 `127.0.0.1:<port>/api/messages`，
公网入口由用户自己转发（与企业微信同一套本地端点，见 `src/callback/http-endpoint.ts`）。

### 凭据与令牌

| 项 | 规则 |
| --- | --- |
| 凭据 | **Azure 机器人 App ID + 应用密码 + 租户 id**（多租户可填 `botframework.com`） |
| 令牌 | `POST https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token`，body 是**表单编码**，`grant_type=client_credentials`，scope 固定 `.default` |
| 缓存 | 进程内缓存 + 到期前 5 分钟刷新；并发共享在途请求 |
| 失败信息 | `error` 与 `error_description` **都带上**（前者是机器可读判据，后者是平台补充说明），凭据脱敏 |

### 收发语义

- **入站**：Activity JSON；只认 `type: "message"`（Teams 会推几十种 Activity），
  `from.id === recipient.id` 是机器人自己（过滤），`conversationType: personal` → 私聊、其余 → 群/频道；
- **出站**：`POST {serviceUrl}/v3/conversations/{id}/activities`，**`serviceUrl` 随每条 Activity 下发**，
  适配器按会话记住它——写死一个全局地址换租户就废；
- **限流**：429 带 `Retry-After`（秒），照它退避；
- **回调端点**：立刻 200（处理与回复都不在回调里）；坏 JSON 400；**缺 Bearer 头 401**。

### 一处必须如实说明的边界

回调**只做授权头的形状校验，不做完整 JWT 验签**（拉 JWKS、校验 issuer/audience/signature）。
完整验签要求定期联网取密钥，属于"上线前必做、离线无法自证"的一类——这里**不假装验证通过**：
缺头或形状不对直接 401。见「未做」。

### 平台审核状态

Teams 机器人在 Azure 侧需要注册并**等待平台审核**。适配器与配置已完整交付，
未过审时 `bot check` 会给出明确原因（PRD 的「配置界面完整 + 连接错误可读 + 明确的待审状态」口径）。

## WhatsApp（`src/whatsapp/`）

接入方式是 **Meta Cloud API + webhook**（本机监听 `127.0.0.1:<port>/whatsapp/webhook`，公网入口自行转发）。

| 项 | 规则 |
| --- | --- |
| 凭据 | **phone_number_id + 长期访问令牌 + Meta 应用 Secret + 自定校验串**（CLI：`--app-id` / `--app-secret` / `--signing-secret` / `--callback-token`） |
| 令牌 | 平台直接签发，**没有换取步骤**；"验凭据"= 读一次号码信息（同时验号码 id） |
| GET 握手 | `hub.mode=subscribe` 且 `hub.verify_token` 一致 → **原样返回 `hub.challenge`**；不一致 403 |
| POST 验签 | `X-Hub-Signature-256: sha256=HMAC-SHA256(app secret, 原始 body)`；必须用**原始 body**（重新序列化就验不过）；不符 401 |
| 应答 | 立刻 200（Meta 超时会重投），处理与回复走 Graph API 主动发送 |
| 发送 | `POST /{version}/{phone_number_id}/messages`，`type: text`；**版本段由客户端统一拼**（少一处漏版本的机会） |
| **24 小时窗口** | 超出后平台回 `131047`：这不是网络故障，是"必须换模板消息"。适配器把 `needsTemplate` **原样带给上层**，并在错误里写清 + 带 `fbtrace_id`（Meta 支持排查要用） |
| 上限 | 自由文本 4096 字符；附件只交付引用（`whatsapp-media://<id>`） |
| 单聊 | Cloud API 是业务号码与用户一对一，`conversationId` = 用户 `wa_id` |
| 平台审核 | 需要 Meta 应用 + 号码 + 模板消息审核；未过审时 `check` 给出明确原因 |

## 验收场景（可执行）

`apps/luan-cli/packages/chatbot/test/` 下 148 条断言，覆盖：

1. 会话键不撞车（私聊 42 ≠ 群 42）、命令解析（含 `/cmd@bot`、大小写、未知命令返回 null）；
2. 分条不丢字、软上限、编号只在多条时出现、出站分片不超平台上限且只有第一条带引用；
3. 权限：空白名单只允许私聊、群聊需点名、bot 自己永远不允许；
4. Telegram：`offset` 前移到 `max(update_id)+1` 且**不回退**、bot 自己的消息被忽略、
   已确认消息不重复、群/频道归类、附件带引用、429 抛可退避错误、发送失败带原因、
   令牌脱敏、`acknowledge` 后不再重复；
5. **运行时循环**：普通消息 → 桥 → 回发（带引用）；`/help` 不触发提问；`/status` 与 `/new`
   各走各的桥方法且 `/new` 带初始需求；`/stop` 区分「真的停了」与「本来就没跑」；
   未授权与群聊默认只回一次拒绝且**不调用任何桥方法**；桥抛错时把原因回给用户；
   只有附件时如实说明；`runOnce` 逐条确认；长回复分条不超限；拉取失败按 `retry_after`
   与指数退避（封顶 60s）；`AbortSignal` 中止后 `run` 立即返回不抛错；
6. **飞书 / Lark 客户端**：令牌只换一次并复用到后续发送、进入刷新窗口（到期前 60s）才重换、
   并发发送只换一次令牌、文本再包一层 JSON 字符串、会话按 `chat_id` 传、引用回复走 reply 接口、
   `code != 0` 虽 HTTP 200 也判失败并带平台原文、HTTP 429 标成限流且**不编造退避秒数**、
   取令牌失败时不再发业务请求、凭据脱敏、飞书/Lark 各走各的基址、bot 信息只读 `bot` 这一层；
7. **飞书 / Lark 适配器**：p2p→私聊 / 群→群、时间戳、`platform` 是实例字段（Lark 不自称 feishu）、
   应用与自己的消息都不进队列、重复投递只交付一次且确认后不再交付、队列上限丢最旧、
   `@_user_N` 占位符被去掉、附件只交付引用、回复失败退化为普通发送、空文本不发送、
   长回复分条不丢内容字符、发送失败原样上抛、`stop` 幂等；
8. **命令层**（`apps/luan-cli/packages/cli/test/bot-command.test.ts`）：两列状态如实（未实现不冒充就绪）、
   凭据按平台形态要（飞书要 App ID + Secret）、`check` 分别走三家的校验端点、
   `serve` 被两列门禁挡住未实现平台、飞书 `serve` 真的去取连接配置、用法说明同时给出两种凭据形态；
9. **飞书 / Lark 长连接**：连接地址来自 `/callback/ws/endpoint`（不写死）、ping 是控制帧且带 URL 里的
   `service_id`、pong 的新心跳间隔从下一轮生效、事件帧派发 + **原样回执**、分片齐了才派发、
   非消息事件不派发、断线按平台间隔重连且成功后计数归零、次数用尽即停、`stop` 清干净定时器、
   心跳后无入站帧则主动断开、以及"长连接 + 适配器"拼起来的端到端一条；
10. **空轮让步**：推送型适配器的 `poll()` 立刻返回时，`run()` 必须 sleep（≥50ms），否则饿死定时器；
11. **钉钉**：入站映射（群=group / 单聊=direct、机器人自己的消息被过滤、`text.content` 去前导空格）、
    重复投递只交付一次、回复 POST 到 sessionWebhook（不带令牌）、回复地址过期/缺失时**如实报错**、
    长回复分条不丢内容、附件只交付引用、两套错误形状（`errcode` / `code`）都认、
    令牌换一次 + 到期前 5 分钟刷新 + 并发共享、脱敏；
13. **企业微信**：AES 密钥推导（43→32 字节、42 字符要报错）、签名是字符串字典序、加密往返、
    receiveid 校验、**补位块长 32**（换密钥必须解不开）、`msg_len` 是字节数、XML 读写（CDATA 兜底、
    不解码实体、MsgId 保持字符串）、被动回复的 To/From 对调与信封形状、令牌缓存与 42001 重取、
    限流按错误码退避、按字节分条、脱敏、入站映射（恒为单聊、文本去空白）、去重、附件引用；
14. **企微回调监听**：绑定 127.0.0.1 与指定端口、GET 验证返回裸文本、POST 验签→解密→入队且回 200 空 body、
    签名不符 401 / 密文坏了 401 / 不是回调 XML 是 400、**端口被占用只报警告不崩进程**；
16. **Teams**：OAuth2 表单编码 body 与 scope、并发只换一次、错误带机器可读原因且脱敏、
    发消息回到 Activity 的 serviceUrl（尾斜杠不拼双斜杠）、429 按 Retry-After 退避、
    入站映射（personal→私聊、文本去空白、时间戳）、只认 `message` 且过滤机器人自己、去重、
    分条不丢字、没有服务地址时明确失败、回调端点（200 / 400 / 401 / 405 + 端口占用只报警告）；
18. **WhatsApp**：发文本的 URL 带版本段与 Bearer、24h 窗口（131047 → `needsTemplate` + 文案 + fbtrace_id）、
    其它错误带 code 且脱敏、验凭据读号码信息、签名是 `sha256=` 的 HMAC 且**改一个字节就不过**、
    入站映射（恒为单聊、名字来自 contacts、时间戳按秒）、去重、附件引用、分条不丢字、
    webhook 信封解析（`entry[].changes[].value`）、GET 握手原样返回 challenge（不符 403）、
    POST 验签（签名错 401 / 坏 JSON 400 / 非 GET-POST 405）；
19. **钉钉 Stream**：建连请求体与 `Accept: application/json`、连到 `endpoint?ticket=`、
    `SYSTEM/ping` 原样回包、`CALLBACK` 先回执再派发（用原 messageId）、`EVENT` 回 `SUCCESS`、
    `SYSTEM/disconnect` 回包后重连、断线重连**重新取 ticket** 且退避 1s 起、`stop` 清干净、负载解析健壮。

## 未做（明确记录，避免"看起来像做完了"）

- **WhatsApp 的模板消息发送**：现在只发自由文本，超 24h 窗口会如实报"需要模板"——模板的注册与参数
  编排（`type: template` + components）未做；
- **WhatsApp 的媒体下载**：只交付引用，下载要另一套带令牌的接口；
- **Teams 回调的完整 JWT 验签**（JWKS 拉公钥 + 校验 issuer/audience）：现在只做授权头形状校验，
  缺头/形状不对直接 401，**不假装验签通过**。上线前必须补（需要能访问 `login.microsoftonline.com` 的 JWKS）；
- **企微的群聊**：自建应用只做单聊；群聊要另一套"群机器人"接口（未做）；
- **企微的被动回复**（加密信封）：回复统一走主动发送接口，被动回复的加密回包能力已实现（`xml.ts` 的
  `buildWeComEncryptedReplyEnvelope`）但没有接线——因为我们无法在 5 秒内拿到模型输出；
- **钉钉的 REST 主动推送**（`/v1.0/robot/oToMessages/batchSend` 等，需要 `robotCode` 与额外权限）：
  当前只用 `sessionWebhook` 回复，过期后只能请对方再发一条；
- **凭据入系统钥匙串**：现在只从命令行参数读（见 PRD FR-6.13 的目标）；
- **附件双向**：入站只交付平台引用（`dingtalk-image://` / `feishu-image://` / `telegram-file://`），出站只发文本；
- **流式**：`supportsEditMessage` 在支持编辑的平台已声明但未实现编辑式流式输出；
- **飞书交互卡片 / 钉钉卡片**（PRD FR-16.9 的卡片抽象未做）。
