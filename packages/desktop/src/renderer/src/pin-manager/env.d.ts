import type { PinManagerBridge } from "../../../preload/pinManager.js";

declare global {
  interface Window {
    pinManagerAPI: PinManagerBridge;
  }
}

export {};
