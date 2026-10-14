import { createWindowsDevHelper, parseWindowsDevHelperArgs } from "./windowsDevHelper.js";

/**
 * Windows Computer Use Helper 的**进程入口**（PRD FR-7）。
 *
 * 宿主 fork 的就是这个文件（打成 JS 之后由产线契约指向它）。它只做三件事：
 * 解析 argv → 建 helper → 把 `process.send` / `process.on("message")` 接上。
 * 真正的逻辑在 `windowsDevHelper` / `windowsCuaHelperServer` / `windowsCuaCapabilities` 里，
 * 这一层保持薄，是因为它**没法被单测**（要真的起进程），逻辑放在可测的地方。
 */

const args = parseWindowsDevHelperArgs(process.argv.slice(2));

const helper = createWindowsDevHelper({
  socketPath: args.socketPath,
  // 没有 IPC 通道时 `process.send` 是 undefined：如实返回 false，让权限判定走 fail-closed 分支。
  sendToParent: (message) =>
    typeof process.send === "function" ? process.send(message) === true : false,
});

process.on("message", (message) => {
  void helper.handleParentMessage(message);
});

// 宿主会先杀进程再等退出；收到信号时把管道关掉，不留悬挂的命名管道。
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    void helper.stop().finally(() => process.exit(0));
  });
}

// 用 `.then/.catch` 而不是顶层 await：工件是 CJS（宿主 fork 的入口按 CJS 加载），
// 顶层 await 在 cjs 输出格式下不被支持（esbuild 直接报错，踩过）。
void helper.start().catch(() => {
  // 起不来时 helper 已经给宿主发过 error 消息；这里只负责以非零码退出（宿主据此判失败）。
  process.exit(2);
});
