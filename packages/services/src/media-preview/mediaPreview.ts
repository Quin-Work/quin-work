import { getMediaPreviewFormat, ServiceChannels, type MediaPreviewKind } from "@quin/shared";
import type { IFileService } from "../file/file.js";
import { createServiceDescriptor } from "../descriptors.js";

export type MediaPreviewPreparation =
  | {
      kind: "local-url";
      mediaType: string;
      path: string;
      size: number;
      url: string;
    }
  | {
      kind: "host-range-url";
      mediaType: string;
      path: string;
      previewId: string;
      size: number;
      url: string;
      urlExpiresAt: number;
    }
  | {
      kind: "inline";
      dataBase64: string;
      mediaType: string;
      path: string;
      size: number;
    };

export interface IMediaPreviewService {
  prepare(params: {
    path: string;
    expectedKind: MediaPreviewKind;
  }): Promise<MediaPreviewPreparation>;
  /** 任意资料库文件的本地 URL 或 inline 读取（Office/PDF/文本也走这里）。 */
  prepareFile(params: { path: string }): Promise<MediaPreviewPreparation>;
  refreshPlaybackUrl?(params: { previewId: string }): Promise<{
    url: string;
    expiresAt: number;
  }>;
  release?(params: { previewId: string }): Promise<void>;
}

export const IMediaPreviewService = createServiceDescriptor<IMediaPreviewService>(
  ServiceChannels.MediaPreview,
);

export function createMediaPreviewService(options: {
  fileService: IFileService;
  authorizeLocalMediaPreviewPath?: (path: string) => Promise<string>;
  createLocalMediaPreviewUrl?: (path: string) => string;
  /**
   * prepareFile 的路径白名单判定；不传时保持旧行为（调用方可指定任意路径）。
   * 传入后先校验入参路径，授权返回 canonicalPath 后再校验一次，越界直接拒绝。
   * 由 Host 侧注入，避免在 renderer 可加载的模块里引用 node:path。
   */
  isFilePreviewPathAllowed?: (path: string) => boolean | Promise<boolean>;
  inlineMaxBytes?: number;
}): IMediaPreviewService {
  const inlineMaxBytes = options.inlineMaxBytes ?? 8 * 1024 * 1024;
  const isFilePreviewPathAllowed = options.isFilePreviewPathAllowed;

  return {
    async prepare({ path, expectedKind }) {
      const format = getMediaPreviewFormat(path);
      if (!format || format.kind !== expectedKind) {
        throw new Error(`Unsupported media preview format: ${path}`);
      }

      const fileStat = await options.fileService.stat({ path });
      if (fileStat.type !== "file" || typeof fileStat.size !== "number") {
        throw new Error(`Path is not a media file: ${path}`);
      }

      if (options.authorizeLocalMediaPreviewPath && options.createLocalMediaPreviewUrl) {
        const canonicalPath = await options.authorizeLocalMediaPreviewPath(path);
        return {
          kind: "local-url",
          mediaType: format.mediaType,
          path: canonicalPath,
          size: fileStat.size,
          url: options.createLocalMediaPreviewUrl(canonicalPath),
        };
      }

      if (fileStat.size > inlineMaxBytes) {
        throw new Error(`Media file is too large for inline preview: ${path}`);
      }

      const preview = await options.fileService.readMediaPreview({
        path,
        maxBytes: inlineMaxBytes,
      });
      return {
        kind: "inline",
        dataBase64: preview.dataBase64,
        mediaType: preview.mediaType,
        path,
        size: preview.totalBytes,
      };
    },

    async prepareFile({ path }) {
      // 白名单校验必须先于 stat / 授权：越界路径连探测（stat）都不允许发生。
      if (isFilePreviewPathAllowed && !(await isFilePreviewPathAllowed(path))) {
        throw new Error(`File preview path is outside allowed roots: ${path}`);
      }

      const fileStat = await options.fileService.stat({ path });
      if (fileStat.type !== "file" || typeof fileStat.size !== "number") {
        throw new Error(`Path is not a file: ${path}`);
      }

      if (options.authorizeLocalMediaPreviewPath && options.createLocalMediaPreviewUrl) {
        const canonicalPath = await options.authorizeLocalMediaPreviewPath(path);
        // 授权结果（realpath）可能在解析符号链接后落到根外，必须再校验一次。
        if (isFilePreviewPathAllowed && !(await isFilePreviewPathAllowed(canonicalPath))) {
          throw new Error(`Authorized file preview path is outside allowed roots: ${canonicalPath}`);
        }
        return {
          kind: "local-url",
          mediaType: "application/octet-stream",
          path: canonicalPath,
          size: fileStat.size,
          url: options.createLocalMediaPreviewUrl(canonicalPath),
        };
      }

      const preview = await options.fileService.readBinaryPreview({
        path,
        maxBytes: inlineMaxBytes,
      });
      return {
        kind: "inline",
        dataBase64: preview.dataBase64,
        mediaType: "application/octet-stream",
        path,
        size: preview.totalBytes,
      };
    },
  };
}
