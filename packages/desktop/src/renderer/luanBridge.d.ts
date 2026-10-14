import type { LuanDesktopBridge } from "../preload/index.js";

declare global {
  interface Window {
    luan: LuanDesktopBridge;
  }
}
