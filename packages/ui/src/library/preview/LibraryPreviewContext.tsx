import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { LibraryItem } from "@quin/services";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { useServices } from "@/hooks/useServices.js";
import { useLibraryService } from "@/hooks/useLibraryService.js";
import { useLibraryResource } from "@/library/preview/useLibraryResource.js";
import type { DetectedFileType, LibraryViewerStatus } from "@/library/preview/types.js";

/**
 * 从 Markdown 图片地址中提取条目附件名。
 * 仅接受 `assets/<name>`（可带 `./` 前缀）这一种相对路径；其他地址返回 null。
 */
export function resolveLibraryAssetName(src: string): string | null {
  const match = /^(?:\.\/)?assets\/([^/?#]+)$/u.exec(src.trim());
  const rawName = match?.[1];
  if (!rawName) return null;
  try {
    return decodeURIComponent(rawName);
  } catch {
    return rawName;
  }
}

export interface LibraryPreviewContextValue {
  readonly item: LibraryItem;
  readonly detected: DetectedFileType;
  readonly status: LibraryViewerStatus;
  readonly text: string | null;
  readonly bytes: ArrayBuffer | null;
  readonly url: string | null;
  readonly mediaType: string | null;
  readonly error: string | null;
  readonly oversizedLimit: number | null;
  /** 把查看器内的编辑写回条目；预览态不提供编辑器时为空。 */
  readonly saveText?: (content: string) => Promise<void>;
  /** 把 Markdown 内的 `assets/<name>` 相对路径解析为 data URL。 */
  readonly resolveAsset?: (src: string) => Promise<string>;
  /** 把粘贴的图片写入条目附件，返回 `assets/<name>` 相对路径。 */
  readonly writeAsset?: (base64: string, name: string) => Promise<string>;
  /** 复制原件 file:// 链接；预览容器负责写入剪贴板并提示。 */
  readonly copyLink?: () => void;
  /**
   * 把查看器内的外链交给平台打开（Markdown / Office 内链接）。
   * 查看器不得自行使用 `target="_blank"` 或渲染器内导航。
   */
  readonly openExternalUrl?: (url: string) => void;
  /** 查看器内轻量操作提示（插入失败等）。 */
  readonly toast?: (message: string) => void;
  /** AI 编辑：选区文本 + 指令交给宿主创建任务。 */
  readonly aiEdit?: (text: string, instruction: string) => void;
}

const LibraryPreviewContext = createContext<LibraryPreviewContextValue | null>(null);

/**
 * 预览上下文：把当前条目与读取结果提供给所有查看器，
 * 避免每层组件重复读取文件或层层透传 props。
 */
export function LibraryPreviewProvider({
  item,
  saveText,
  copyLink,
  toast,
  writeAsset: providedWriteAsset,
  aiEdit,
  children,
}: {
  item: LibraryItem;
  saveText?: (content: string) => Promise<void>;
  copyLink?: () => void;
  toast?: (message: string) => void;
  aiEdit?: (text: string, instruction: string) => void;
  /** 预览容器可注入已绑定条目 id 的实现；未注入时回落到上下文里的资料库服务。 */
  writeAsset?: (base64: string, name: string) => Promise<string>;
  children: ReactNode;
}) {
  const services = useServices();
  const library = useLibraryService();
  // 纯查看器测试可能没有 PlatformProvider；此时外链保持不可用，而不是抛错。
  const platform = useOptionalPlatform();
  const resource = useLibraryResource(item, services);

  /** 外链统一走平台能力；渲染器内不创建新窗口。 */
  const openExternalUrl = useMemo<((url: string) => void) | undefined>(() => {
    if (!platform?.openExternal) return undefined;
    return (url: string) => {
      platform.openExternal(url);
    };
  }, [platform]);

  /** 图片粘贴：优先使用容器注入的实现，否则直接调用资料库服务。 */
  const writeAsset = useMemo<((base64: string, name: string) => Promise<string>) | undefined>(() => {
    if (providedWriteAsset) return providedWriteAsset;
    if (!library) return undefined;
    return async (base64: string, name: string) => {
      const result = await library.writeItemAsset({ itemId: item.id, name, base64 });
      return result.relativePath;
    };
  }, [item.id, library, providedWriteAsset]);

  // 只解析 `assets/<name>` 相对路径；解析函数在服务缺失时保持 undefined。
  const resolveAsset = useMemo<((src: string) => Promise<string>) | undefined>(() => {
    if (!library) return undefined;
    return async (src: string) => {
      const name = resolveLibraryAssetName(src);
      if (!name) return src;
      const asset = await library.readItemAsset({ itemId: item.id, name });
      return `data:${asset.mimeType};base64,${asset.base64}`;
    };
  }, [item.id, library]);

  const value = useMemo<LibraryPreviewContextValue>(
    () => ({
      item,
      detected: resource.detected,
      status: resource.status,
      text: resource.text,
      bytes: resource.bytes,
      url: resource.url,
      mediaType: resource.mediaType,
      error: resource.error,
      oversizedLimit: resource.oversizedLimit,
      saveText,
      resolveAsset,
      writeAsset,
      copyLink,
      openExternalUrl,
      toast,
      aiEdit,
    }),
    [item, resource, saveText, resolveAsset, writeAsset, copyLink, openExternalUrl, toast, aiEdit],
  );
  return <LibraryPreviewContext.Provider value={value}>{children}</LibraryPreviewContext.Provider>;
}

export function useLibraryPreview(): LibraryPreviewContextValue {
  const value = useContext(LibraryPreviewContext);
  if (!value) throw new Error("useLibraryPreview 必须在 LibraryPreviewProvider 内使用");
  return value;
}
