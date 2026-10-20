export type LibraryPreviewContentType =
  | "snapshot"
  | "video"
  | "audio"
  | "document"
  | "presentation"
  | "spreadsheet"
  | "diagram"
  | "miora"
  | "code";

export type LibraryReadFormat = "text" | "blob";

export interface DetectedFileType {
  readonly contentType: LibraryPreviewContentType;
  readonly extension: string;
  readonly mimeContentType: string;
  readonly isPreviewable: boolean;
}

export type LibraryViewerStatus =
  | "loading"
  | "ready"
  | "error"
  | "empty"
  | "oversized"
  | "unsupported";

export interface SniffedContentType {
  readonly actualType: LibraryPreviewContentType;
  readonly actualMime: string;
  readonly actualExtension: string;
}
