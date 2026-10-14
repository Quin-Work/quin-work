/**
 * HTML 产物沙箱的**唯一常量**（PRD-Luan-Work.md FR-6.15 / NFR-S14）。
 *
 * 单独放在 `.ts` 里而不是组件文件里，是因为它是一条**安全不变量**，
 * 必须有测试钉住；而组件文件会拉进 React 与 `@/` 别名，node:test 跑不起来。
 *
 * **不给 `allow-same-origin`**：带上它，iframe 文档会拿到我们自己的源，可以读 storage、
 * 直接操作我们的 DOM——那不是"更宽松的沙箱"，而是把不受信任的 HTML 提权成我们自己的页面。
 * 去掉它之后文档落到不透明源（opaque origin）：脚本仍可运行，但跨不过同源边界。
 */

export const HTML_ARTIFACT_IFRAME_SANDBOX = "allow-scripts allow-forms allow-modals allow-popups";

/** 解析成 token 列表：测试与调用方都用它，避免各处自己 split 出不一致的结果。 */
export function htmlArtifactSandboxTokens(): readonly string[] {
  return HTML_ARTIFACT_IFRAME_SANDBOX.split(/\s+/u).filter(Boolean);
}
