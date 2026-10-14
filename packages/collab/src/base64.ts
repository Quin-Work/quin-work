/**
 * base64 编解码（**浏览器安全**）。
 *
 * 为什么不能直接用 Node 的 `Buffer`：协同的读写路径同时跑在渲染层（浏览器）与 Host 进程，
 * `Buffer` 只在后者存在。2026-09-22 真机撞到过：房间 id 修好之后，渲染层第一次真正走进
 * Yjs 的收发路径，立刻抛 `Uncaught ReferenceError: Buffer is not defined`
 * ——之前的门禁只查"是否 import 了 Node 内置模块"，查不到**全局对象**的用法。
 *
 * 所以这里用 `btoa` / `atob`（浏览器与 Node ≥16 都有），并且分块处理：
 * `String.fromCharCode(...largeArray)` 会在十万级元素上抛 RangeError，
 * 而 Yjs 的 update 完全可能到那个量级。
 */

const CHUNK_SIZE = 0x2000;

export function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += CHUNK_SIZE) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + CHUNK_SIZE));
  }
  return btoa(binary);
}

export function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}
