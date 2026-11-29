/**
 * 自托管 webhook 入站的公共契约（PRD-Quin-Work.md FR-16.10 / FR-4.16）。
 *
 * 回调型平台（WhatsApp / 企微 / Teams）的"验签 + 解析"必须只有一份：本地监听
 * （`LocalCallbackEndpoint`）与自托管 server 的 webhook 路由都要走**同一个处理函数**，
 * 否则两边各验一遍签、各解一遍析，迟早漂移出"本地能收、服务器收不到"的哑案。
 *
 * 这里刻意不引 HTTP 框架的类型：请求就是"方法 + URL + 头 + 原始 body"四元组，
 * 回包就是"状态码 + 文本 + 头"。两边的主机形态（node:http / Hono）各自适配这四元组。
 *
 * 放在 chatbot 包本地而不是 `@quin/shared`：本包被 packages/* 侧的 tsconfig 沿
 * services → chatbotPlatformFactories 的引用链一起编译，而那条链解析不到 apps
 * 工作区的 `@quin/shared`（两套 workspace 各装一份）。本包因此保持零外部依赖。
 */
export interface BotWebhookRequest {
    method: string;
    /** 路径 + query（处理函数只消费 method 与 query；host 部分被忽略）。 */
    url: string;
    headers: Record<string, string | string[] | undefined>;
    /** **原始** body 文本。验签必须用原始字节对应的文本，重新序列化会让签名对不上。 */
    rawBody: string;
}
export interface BotWebhookReply {
    status: number;
    body: string;
    headers?: Record<string, string> | undefined;
}
/** 单平台 webhook 处理器：验签、解析、把归一化消息交给回调。 */
export interface BotWebhookHandler {
    handle(request: BotWebhookRequest): Promise<BotWebhookReply> | BotWebhookReply;
}
/**
 * 处理器的注册口（FR-16.10）：回调源在构造时把处理器挂到宿主（自托管 server 的
 * ingress），stop 时摘掉。放在本包是为了让回调源不反向依赖宿主的具体类型——
 * services 侧把 ingress 适配成这个最小接口传进来。
 */
export interface BotWebhookRegistrar {
    register(handler: BotWebhookHandler): void;
    unregister(): void;
}
//# sourceMappingURL=webhook.d.ts.map