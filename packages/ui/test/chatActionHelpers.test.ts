import { describe, expect, it } from "vitest";
import type { LuanConfigOption } from "@luan/shared";
import { readCurrentLuanMode } from "../src/hooks/chatActionHelpers.js";

function createModeOption(currentValue: string | boolean): LuanConfigOption {
  return {
    id: "mode",
    name: "Mode",
    category: "mode",
    type: "select",
    currentValue,
  };
}

describe("chatActionHelpers", () => {
  it("reads yolo from Luan Work Agent mode config options", () => {
    expect(readCurrentLuanMode([createModeOption("yolo")])).toBe("yolo");
  });

  it("reads edit from Luan Work Agent mode config options", () => {
    expect(readCurrentLuanMode([createModeOption("edit")])).toBe("edit");
  });

  it("keeps provider-native Luan Work Agent modes", () => {
    expect(readCurrentLuanMode([createModeOption("bypassPermissions")])).toBe("bypassPermissions");
  });

  it("does not normalize retired provider-native agent mode ids", () => {
    const readMode = readCurrentLuanMode as (
      options: readonly LuanConfigOption[],
      provider?: string,
    ) => unknown;
    expect(readCurrentLuanMode([createModeOption("agent")])).toBeUndefined();
    expect(readMode([createModeOption("agent-full-access")], "gemini")).toBeUndefined();
  });

  it("ignores invalid mode values", () => {
    expect(readCurrentLuanMode([createModeOption("unknown")])).toBeUndefined();
    expect(readCurrentLuanMode([createModeOption(true)])).toBeUndefined();
  });
});
