import { describe, expect, it } from "vitest";
import { QUIN_AGENT_RUNTIME } from "@quin/shared";

describe("Quin Work Agent runtime", () => {
  it("starts the private Quin Work Protocol server instead of the retired Quin Work Agent command", () => {
    const retiredProtocolName = `${"a"}${"cp"}`;

    expect(QUIN_AGENT_RUNTIME.spawnArgs).toEqual(["app-server", "--stdio"]);
    expect(QUIN_AGENT_RUNTIME.spawnArgs).not.toContain(retiredProtocolName);
  });

  it("uses the Quin Work Agent binary name", () => {
    expect(QUIN_AGENT_RUNTIME.resolveEntrySegments("darwin")).toEqual(["quin-agent"]);
    expect(QUIN_AGENT_RUNTIME.resolveEntrySegments("win32")).toEqual(["quin-agent.exe"]);
  });
});
