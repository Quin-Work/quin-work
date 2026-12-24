import { describe, expect, it } from "vitest";
import { toLauncherHotkeyAccelerator } from "../src/main/launcherHotkeyAccelerator.js";

describe("toLauncherHotkeyAccelerator", () => {
  it("单 token 原样保留（键盘钩子 helper 键表）", () => {
    expect(toLauncherHotkeyAccelerator("AltRight")).toBe("AltRight");
    expect(toLauncherHotkeyAccelerator("AltLeft")).toBe("AltLeft");
    expect(toLauncherHotkeyAccelerator("F9")).toBe("F9");
  });

  it("组合键转 Electron 加速键；空串/无法映射返回 null", () => {
    expect(toLauncherHotkeyAccelerator("CmdOrCtrl+Shift+Space")).toBe(
      "CommandOrControl+Shift+Space",
    );
    expect(toLauncherHotkeyAccelerator("")).toBeNull();
    expect(toLauncherHotkeyAccelerator("CmdOrCtrl+Escape")).toBeNull();
  });

  it("裸命名键不放行（避免全局吞掉 Delete/Home/Space 等系统键）", () => {
    expect(toLauncherHotkeyAccelerator("Delete")).toBeNull();
    expect(toLauncherHotkeyAccelerator("Home")).toBeNull();
    expect(toLauncherHotkeyAccelerator("Space")).toBeNull();
    expect(toLauncherHotkeyAccelerator("End")).toBeNull();
  });
});
