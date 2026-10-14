import { describe, expect, it } from "vitest";
import type { QuinConfigOption } from "@quin/shared";
import { readCurrentQuinMode } from "../src/hooks/chatActionHelpers.js";

function createModeOption(currentValue: string | boolean): QuinConfigOption {
  return {
    id: "mode",
    name: "Mode",
    category: "mode",
    type: "select",
    currentValue,
  };
}

describe("chatActionHelpers", () => {
  it("reads yolo from Quin Work Agent mode config options", () => {
    expect(readCurrentQuinMode([createModeOption("yolo")])).toBe("yolo");
  });

  it("reads edit from Quin Work Agent mode config options", () => {
    expect(readCurrentQuinMode([createModeOption("edit")])).toBe("edit");
  });

  it("keeps provider-native Quin Work Agent modes", () => {
    expect(readCurrentQuinMode([createModeOption("bypassPermissions")])).toBe("bypassPermissions");
  });

  it("does not normalize retired provider-native agent mode ids", () => {
    const readMode = readCurrentQuinMode as (
      options: readonly QuinConfigOption[],
      provider?: string,
    ) => unknown;
    expect(readCurrentQuinMode([createModeOption("agent")])).toBeUndefined();
    expect(readMode([createModeOption("agent-full-access")], "gemini")).toBeUndefined();
  });

  it("ignores invalid mode values", () => {
    expect(readCurrentQuinMode([createModeOption("unknown")])).toBeUndefined();
    expect(readCurrentQuinMode([createModeOption(true)])).toBeUndefined();
  });
});
