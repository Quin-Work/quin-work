/**
 * mcp-runtime 标准调用示例：runtime 用一个端口建会话，之后只读视图、不改连接。
 */
import type { McpPort } from "@quin/contracts";
import { createMcpSession } from "./session.js";

export function exampleMcpSession(port: McpPort) {
  const session = createMcpSession({
    port,
    connectOptions: { workingDirectory: "." },
    // 启动任务按宿主自己的"驻留工作"口径纳入记账，示例里直接透传。
    trackStartup: (promise) => promise,
  });
  return {
    session,
    start: () => session.start(),
    // 视图按需投影：工具目录永远来自端口的同步快照，会话不保存第二份。
    readTools: () => session.read().tools,
  };
}
