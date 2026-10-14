import { describe, expect, it } from "vitest";
import { resolveDefaultEmbeddedSearchBackend } from "../src/app/embedded-search-backend.js";

describe("resolveDefaultEmbeddedSearchBackend", () => {
  it("uses bundled bfs, ugrep, and ripgrep paths by default", () => {
    expect(
      resolveDefaultEmbeddedSearchBackend({
        env: {
          LUAN_BFS_BINARY: "/opt/luan/tools/bfs/bfs",
          LUAN_RG_BINARY: "/opt/luan/tools/ripgrep/rg",
          LUAN_UGREP_BINARY: "/opt/luan/tools/ugrep/ugrep",
        },
      }),
    ).toEqual({
      kind: "native-binaries",
      findCommand: "/opt/luan/tools/bfs/bfs",
      grepCommand: "/opt/luan/tools/ugrep/ugrep",
      rgCommand: "/opt/luan/tools/ripgrep/rg",
    });
  });

  it("falls back to bfs, ugrep, and rg command names when bundled paths are unavailable", () => {
    expect(resolveDefaultEmbeddedSearchBackend({ env: {} })).toEqual({
      kind: "native-binaries",
      findCommand: "bfs",
      grepCommand: "ugrep",
      rgCommand: "rg",
    });
  });

  it("preserves the explicit internal CLI compatibility override", () => {
    expect(
      resolveDefaultEmbeddedSearchBackend({
        env: { LUAN_EMBEDDED_SEARCH_COMMAND: "/tmp/luan-test" },
      }),
    ).toEqual({
      kind: "internal-cli",
      command: "/tmp/luan-test",
      args: ["__internal-search"],
    });
  });
});
