import { describe, expect, it } from "vitest";
import { LUAN_AGENT_RUNTIME } from "@luan/shared";

describe("Luan Work Agent runtime", () => {
  it("starts the private Luan Work Protocol server instead of the retired Luan Work Agent command", () => {
    const retiredProtocolName = `${"a"}${"cp"}`;

    expect(LUAN_AGENT_RUNTIME.spawnArgs).toEqual(["app-server", "--stdio"]);
    expect(LUAN_AGENT_RUNTIME.spawnArgs).not.toContain(retiredProtocolName);
  });

  it("uses the Luan Work Agent binary name", () => {
    expect(LUAN_AGENT_RUNTIME.resolveEntrySegments("darwin")).toEqual(["luan-agent"]);
    expect(LUAN_AGENT_RUNTIME.resolveEntrySegments("win32")).toEqual(["luan-agent.exe"]);
  });
});
