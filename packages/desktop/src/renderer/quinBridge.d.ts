import type { QuinDesktopBridge } from "../preload/index.js";

declare global {
  interface Window {
    quin: QuinDesktopBridge;
  }
}
