import { describe, expect, it } from "vitest";
import {
  FileAudioIcon,
  FileCodeIcon,
  FileImageIcon,
  FileUnknownIcon,
} from "@/library/preview/workbuddyFileIcons.js";
import { resolveLibraryFileIcon } from "@/library/preview/libraryFileIcon.js";

describe("library file icon", () => {
  it("uses WorkBuddy colored icons by extension", () => {
    expect(resolveLibraryFileIcon("a.png")).toBe(FileImageIcon);
    expect(resolveLibraryFileIcon("a.ts")).toBe(FileCodeIcon);
    expect(resolveLibraryFileIcon("a.mp3")).toBe(FileAudioIcon);
    expect(resolveLibraryFileIcon("a.unknown")).toBe(FileUnknownIcon);
  });

  it("uses the folder icon for folders", () => {
    expect(resolveLibraryFileIcon("Folder", true)).not.toBe(FileUnknownIcon);
  });
});
