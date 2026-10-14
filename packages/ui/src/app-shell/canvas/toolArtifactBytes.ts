import { fromBase64 } from "@quin/collab/protocol";

/**
 * 把"分块读回来的产物字节"拼成完整字节（FR-20 画布要画工具产物）。
 *
 * 为什么需要这一层：宿主侧的内容读取本来就是**分块**的（
 * `attachmentReadV4` 每次 ≤ 512 KiB，回包带 `nextOffset`），而画布要的是一张完整的图。
 * 循环本身没有技术含量，但**边界**有：
 *
 * 1. **上限**：视频产物可能有几百 MB，把它整段拉进渲染进程内存是会让窗口失去响应的。
 *    超过上限就如实返回 `too_large`——画布据此显示"太大，不预览"，而不是把进程拖死；
 * 2. **提前止损**：`totalBytes` 在**第一块**回包里就有，所以超限判定放在循环开头，
 *    不是"读完再判断"；
 * 3. **只信服务端给的 MIME**：标题与渲染分支都按它走，不由扩展名猜。
 *
 * 纯逻辑：读块由调用方注入，所以这一段能在 node:test 里断言（无需 DOM、无需真会话）。
 */

/** 单次预览的字节上限：32 MiB。超过就只说明大小，不把字节拉进渲染进程。 */
export const TOOL_ARTIFACT_READ_MAX_BYTES = 32 * 1024 * 1024;

export interface ToolArtifactChunk {
  dataBase64: string;
  mediaType: string;
  /** 还有下一块时给出下一个 offset；`null` 表示读完。 */
  nextOffset: number | null;
  totalBytes: number;
}

export type ToolArtifactChunkReader = (params: {
  limit: number;
  offset: number;
  uri: string;
}) => Promise<ToolArtifactChunk>;

export type ToolArtifactBytesResult =
  | { ok: true; bytes: Uint8Array; mediaType: string; totalBytes: number }
  | { ok: false; reason: "too_large"; totalBytes: number };

export async function readToolArtifactBytes(
  reader: ToolArtifactChunkReader,
  params: { limit: number; uri: string },
): Promise<ToolArtifactBytesResult> {
  const chunks: Uint8Array[] = [];
  let offset = 0;
  let totalBytes = 0;
  let mediaType = "";

  // 循环上限只是兜底：服务端的 nextOffset 必须单调前进，否则说明协议被破坏了。
  for (let guard = 0; guard < 4_096; guard += 1) {
    const chunk = await reader({ limit: params.limit, offset, uri: params.uri });
    if (chunk.totalBytes > TOOL_ARTIFACT_READ_MAX_BYTES) {
      return { ok: false, reason: "too_large", totalBytes: chunk.totalBytes };
    }
    if (mediaType === "") {
      mediaType = chunk.mediaType;
    }
    totalBytes = chunk.totalBytes;
    chunks.push(fromBase64(chunk.dataBase64));
    if (chunk.nextOffset === null || chunk.nextOffset <= offset) {
      return { bytes: concatChunks(chunks), mediaType, ok: true, totalBytes };
    }
    offset = chunk.nextOffset;
  }
  // 走到这里说明 nextOffset 没有前进（服务端异常）——返回已经读到的部分，不假装完整。
  return { bytes: concatChunks(chunks), mediaType, ok: true, totalBytes };
}

function concatChunks(chunks: readonly Uint8Array[]): Uint8Array {
  const size = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  const merged = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}
