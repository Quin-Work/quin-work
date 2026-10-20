import type { ComponentType } from "react";
import { getFileExtension } from "./fileTypeDetector.js";
import {
  FileArchiveIcon,
  FileAudioIcon,
  FileCodeIcon,
  FileDiagramIcon,
  FileDocIcon,
  FileFolderIcon,
  FileHtmlIcon,
  FileImageIcon,
  FileMarkdownIcon,
  FilePdfIcon,
  FileSheetIcon,
  FileSlideIcon,
  FileTxtIcon,
  FileUnknownIcon,
  FileVideoIcon,
  type WorkBuddyFileIconProps,
} from "./workbuddyFileIcons.js";

type FileIconComponent = ComponentType<WorkBuddyFileIconProps>;

const CODE_EXTENSIONS =
  "js mjs cjs ts jsx tsx vue svelte astro css scss less styl py java go php rb rs cs kt kts swift dart lua r json jsonl yaml yml xml toml ini env sh bash zsh fish bat cmd ps1 dockerfile sql graphql gql proto wasm wxml wxss m scala ex exs erl pas vb asm diff patch".split(
    " ",
  );

const ICON_BY_EXTENSION: Record<string, FileIconComponent> = {
  ...Object.fromEntries(CODE_EXTENSIONS.map((extension) => [extension, FileCodeIcon])),
  doc: FileDocIcon,
  docx: FileDocIcon,
  dot: FileDocIcon,
  dotx: FileDocIcon,
  docm: FileDocIcon,
  dotm: FileDocIcon,
  wps: FileDocIcon,
  wpt: FileDocIcon,
  rtf: FileDocIcon,
  odt: FileDocIcon,
  pages: FileDocIcon,
  txt: FileTxtIcon,
  log: FileTxtIcon,
  md: FileMarkdownIcon,
  markdown: FileMarkdownIcon,
  mdx: FileMarkdownIcon,
  pdf: FilePdfIcon,
  xls: FileSheetIcon,
  xlsx: FileSheetIcon,
  xlt: FileSheetIcon,
  xltx: FileSheetIcon,
  xlsm: FileSheetIcon,
  xltm: FileSheetIcon,
  xlsb: FileSheetIcon,
  csv: FileSheetIcon,
  tsv: FileSheetIcon,
  ods: FileSheetIcon,
  numbers: FileSheetIcon,
  et: FileSheetIcon,
  ett: FileSheetIcon,
  ets: FileSheetIcon,
  ppt: FileSlideIcon,
  pptx: FileSlideIcon,
  pptm: FileSlideIcon,
  pps: FileSlideIcon,
  ppsx: FileSlideIcon,
  ppsm: FileSlideIcon,
  pot: FileSlideIcon,
  potx: FileSlideIcon,
  potm: FileSlideIcon,
  key: FileSlideIcon,
  keynote: FileSlideIcon,
  odp: FileSlideIcon,
  png: FileImageIcon,
  jpg: FileImageIcon,
  jpeg: FileImageIcon,
  gif: FileImageIcon,
  webp: FileImageIcon,
  bmp: FileImageIcon,
  svg: FileImageIcon,
  ico: FileImageIcon,
  avif: FileImageIcon,
  heic: FileImageIcon,
  heif: FileImageIcon,
  tif: FileImageIcon,
  tiff: FileImageIcon,
  mp3: FileAudioIcon,
  wav: FileAudioIcon,
  aac: FileAudioIcon,
  ogg: FileAudioIcon,
  flac: FileAudioIcon,
  m4a: FileAudioIcon,
  wma: FileAudioIcon,
  opus: FileAudioIcon,
  aiff: FileAudioIcon,
  ape: FileAudioIcon,
  mid: FileAudioIcon,
  midi: FileAudioIcon,
  mp4: FileVideoIcon,
  webm: FileVideoIcon,
  mov: FileVideoIcon,
  mkv: FileVideoIcon,
  avi: FileVideoIcon,
  wmv: FileVideoIcon,
  m4v: FileVideoIcon,
  flv: FileVideoIcon,
  html: FileHtmlIcon,
  htm: FileHtmlIcon,
  xhtml: FileHtmlIcon,
  mhtml: FileHtmlIcon,
  drawio: FileDiagramIcon,
  dio: FileDiagramIcon,
  excalidraw: FileDiagramIcon,
  xmind: FileDiagramIcon,
  zip: FileArchiveIcon,
  rar: FileArchiveIcon,
  "7z": FileArchiveIcon,
  tar: FileArchiveIcon,
  gz: FileArchiveIcon,
  tgz: FileArchiveIcon,
  bz2: FileArchiveIcon,
  xz: FileArchiveIcon,
  zst: FileArchiveIcon,
  lz: FileArchiveIcon,
  lzma: FileArchiveIcon,
  cab: FileArchiveIcon,
  iso: FileArchiveIcon,
};

/** 按扩展名解析 WorkBuddy 彩色文件图标；未知类型回落问号文档图标。 */
export function resolveLibraryFileIcon(
  fileName: string,
  isFolder = false,
): FileIconComponent {
  if (isFolder) return FileFolderIcon;
  return ICON_BY_EXTENSION[getFileExtension(fileName)] ?? FileUnknownIcon;
}

export { FileUnknownIcon };

/** 文件列表行使用的图标组件。WorkBuddy 图标自带颜色，不再叠加语义色 class。 */
export function LibraryFileIcon({
  fileName,
  isFolder = false,
  size = 14,
  className,
}: {
  fileName: string;
  isFolder?: boolean;
  size?: number;
  className?: string;
}) {
  const Icon = resolveLibraryFileIcon(fileName, isFolder);
  // 尺寸由 CSS 精确控制：文件夹 14×13，文件 12×13；size 仅作为无样式时的兜底。
  const iconClassName = [
    "library-file-icon",
    isFolder ? "library-file-icon--folder" : "library-file-icon--file",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");
  // `shrink-0` 很关键：左栏文件名很长时，flex 不允许把图标压扁。
  return (
    <span className="inline-flex shrink-0">
      <Icon size={size} className={iconClassName} />
    </span>
  );
}
