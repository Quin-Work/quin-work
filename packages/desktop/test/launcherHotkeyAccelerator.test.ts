import { describe, expect, it } from "vitest";
import { toLauncherHotkeyAccelerator } from "../src/main/launcherHotkeyAccelerator.js";

describe("toLauncherHotkeyAccelerator", () => {
  it("单 token 原样保留（键盘钩子 helper 键表）", () => {
    expect(toLauncherHotkeyAccelerator("AltRight")).toBe("AltRight");
    expect(toLauncherHotkeyAccelerator("AltLeft")).toBe("AltLeft");
    expect(toLauncherHotkeyAccelerator("F9")).toBe("F9");
  });

  it("组合键原样输出为内核规范绑定串（不再转 Electron 格式；helper 自己解析）", () => {
    expect(toLauncherHotkeyAccelerator("CmdOrCtrl+Shift+Space")).toBe("CmdOrCtrl+Shift+Space");
    expect(toLauncherHotkeyAccelerator("Ctrl+p")).toBe("Ctrl+p");
    expect(toLauncherHotkeyAccelerator("  Shift+Ctrl+p  ")).toBe("Ctrl+Shift+p");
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
