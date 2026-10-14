import { describe, expect, it } from "vitest";
import { resolveDefaultEmbeddedSearchBackend } from "../src/app/embedded-search-backend.js";

describe("resolveDefaultEmbeddedSearchBackend", () => {
  it("uses bundled bfs, ugrep, and ripgrep paths by default", () => {
    expect(
      resolveDefaultEmbeddedSearchBackend({
        env: {
          QUIN_BFS_BINARY: "/opt/quin/tools/bfs/bfs",
          QUIN_RG_BINARY: "/opt/quin/tools/ripgrep/rg",
          QUIN_UGREP_BINARY: "/opt/quin/tools/ugrep/ugrep",
        },
      }),
    ).toEqual({
      kind: "native-binaries",
      findCommand: "/opt/quin/tools/bfs/bfs",
      grepCommand: "/opt/quin/tools/ugrep/ugrep",
      rgCommand: "/opt/quin/tools/ripgrep/rg",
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
        env: { QUIN_EMBEDDED_SEARCH_COMMAND: "/tmp/quin-test" },
      }),
    ).toEqual({
      kind: "internal-cli",
      command: "/tmp/quin-test",
      args: ["__internal-search"],
    });
  });
});
