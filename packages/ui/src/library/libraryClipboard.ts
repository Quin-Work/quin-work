/**
 * 资料库内的剪贴板写入：优先 `navigator.clipboard`，失败时回退到
 * `document.execCommand("copy")`。
 *
 * 非安全上下文（Web 构建）或权限被拒时，`navigator.clipboard.writeText`
 * 会抛出异常；调用方只能根据返回的布尔值决定是否展示「已复制」。
 */
export async function writeLibraryClipboardText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 继续尝试旧版回退路径。
  }
  return fallbackCopy(text);
}

/** 旧版回退：临时 textarea + execCommand；失败时返回 false。 */
function fallbackCopy(text: string): boolean {
  if (typeof document === "undefined") return false;
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "0";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  try {
    textarea.select();
    return document.execCommand?.("copy") ?? false;
  } catch {
    return false;
  } finally {
    textarea.remove();
  }
}
