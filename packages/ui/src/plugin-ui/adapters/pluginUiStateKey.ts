/**
 * 面板窗口键：surfaceKey 含工作区路径与会话身份，页面只需要稳定标识做窗口级缓存，
 * 因此只下发它的 SHA-256 摘要（不透明、不可逆），不能把内部键直接暴露给沙箱页面。
 */
export async function pluginUiStateKey(surfaceKey: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(surfaceKey));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
