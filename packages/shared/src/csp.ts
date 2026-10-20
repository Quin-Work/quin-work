/**
 * Quin 自身的 CSP 策略（PRD-Quin-Work.md FR-6.11）。
 *
 * 只有一处策略文本：Electron renderer、Web dev server、自托管 server 三处都从这里取，
 * 三份各写一遍的后果是"桌面端生效、Web 没生效"这种最难发现的安全漂移。
 *
 * ## 为什么默认 report-only
 *
 * PRD 的验收标准写的是「先 report-only 观察 1 周再 enforce」。这条不是形式主义：
 * enforce 的代价是**静默白屏**——被 CSP 拦掉的资源不会抛错给用户，只会让页面停在半截。
 * 所以默认用 `Content-Security-Policy-Report-Only`，把违规报到控制台；
 * 要收紧时用 `QUIN_CSP_MODE=enforce`（部署方自己承担"先观察"这一步的替代方案）。
 *
 * ## 两处刻意的宽松（写清楚，别让下一个人以为是漏了）
 *
 * 1. **`style-src` 含 `'unsafe-inline'`**：Tailwind 的运行时样式、xyflow 注入的样式表、
 *    以及大量组件的内联 `style` 都依赖它。收紧它需要先做完样式重构，不属于 CSP 落地这一刀。
 * 2. **production 的 `connect-src` 允许 `https: wss: http: ws:`**：远端 workspace 的地址
 *    由用户自己填（FR-5 / 远程开发），不在我们的白名单里。这条**确实削弱了防外传能力**，
 *    所以它是"观察期先看清楚再决定"的对象，而不是可以直接 enforce 的策略。
 */

export type CspMode = "development" | "production";
export type CspEnforcement = "report-only" | "enforce";

export interface CspBuildOptions {
  readonly mode: CspMode;
  readonly enforcement: CspEnforcement;
}

const LOCAL_DEV_ORIGINS = ["http://localhost:*", "http://127.0.0.1:*"] as const;

/** 从环境变量读 enforce 开关：只认显式的 `enforce`，其余一律 report-only。 */
export function resolveCspEnforcement(env: NodeJS.ProcessEnv | undefined): CspEnforcement {
  return env?.["QUIN_CSP_MODE"]?.trim().toLowerCase() === "enforce" ? "enforce" : "report-only";
}

export function resolveCspMode(input: { readonly isDevelopment: boolean }): CspMode {
  return input.isDevelopment ? "development" : "production";
}

export function cspHeaderName(enforcement: CspEnforcement): string {
  return enforcement === "enforce"
    ? "Content-Security-Policy"
    : "Content-Security-Policy-Report-Only";
}

export function buildAppContentSecurityPolicy(options: CspBuildOptions): string {
  const development = options.mode === "development";

  const scriptSrc = development
    ? // Vite dev 会注入内联脚本并做 eval 式的模块替换（HMR），dev 下不放宽就连不上。
      ["'self'", "'unsafe-inline'", "'unsafe-eval'"]
    : ["'self'"];

  // quin-media: 是资料库本地文件预览的自定义协议（Task 4），图片/音视频/fetch 都要放行。
  const connectSrc = development
    ? ["'self'", "ws:", "wss:", ...LOCAL_DEV_ORIGINS, "quin-media:"]
    : ["'self'", "https:", "wss:", "http:", "ws:", "quin-media:"];

  const directives: Record<string, readonly string[]> = {
    "default-src": ["'self'"],
    "script-src": scriptSrc,
    // 见文件头第 1 条：内联样式是当前前端的既有事实，这一刀不动它。
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", "quin-media:"],
    "media-src": ["'self'", "blob:", "data:", "quin-media:"],
    "font-src": ["'self'", "data:"],
    "connect-src": connectSrc,
    "worker-src": ["'self'", "blob:"],
    "manifest-src": ["'self'"],
    // HTML 产物沙箱渲染（FR-6.15）：只允许同源与 blob（srcdoc 不额外取源）。
    // 真正的防线是 iframe 上的 **sandbox 且不带 allow-same-origin**（不透明源），
    // 这里只是不把 frame 通道整体关掉。
    "frame-src": ["'self'", "blob:"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };

  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");
}
