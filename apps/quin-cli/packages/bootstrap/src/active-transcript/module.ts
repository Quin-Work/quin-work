export const activeTranscriptModule = {
  id: "cli-active-transcript",
  requires: ["shared", "quin-cli"],
  provides: ["cli-active-transcript"],
  publicEntrypoints: ["index.ts", "contract.ts"],
} as const;
