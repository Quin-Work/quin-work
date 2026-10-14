/**
 * Web PWA 的注册入口（PRD-Luan-Work.md FR-8 的 PWA 部分）。
 *
 * 只在**生产构建**里注册：开发态用 Vite dev server，注册 SW 会让改完刷新看不到新代码
 * （SW 从缓存里发旧壳），那是最容易把"我的改动没生效"归因错的坑之一。
 *
 * 失败也不阻塞应用：注册是增强能力，不是启动前提，因此这里只记日志。
 */

export function registerWebServiceWorker(): void {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  if (import.meta.env.PROD !== true) return;

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch((error: unknown) => {
      // 与 web 包其它入口一致用 console（web 不依赖 @luan/ui 的 logger）；注册失败不影响应用使用。
      console.warn("[luan-web-pwa]", "service_worker_register_failed", error);
    });
  });
}
