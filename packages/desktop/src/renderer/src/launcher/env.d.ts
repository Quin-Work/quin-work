import type { LauncherBridge } from "../../../preload/launcher.js";

declare global {
  interface Window {
    launcherAPI: LauncherBridge;
  }
}

export {};
