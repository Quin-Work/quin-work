import type { CaptureSurfaceBridge } from "../../../preload/captureSurface.js";

declare global {
  interface Window {
    captureAPI: CaptureSurfaceBridge;
  }
}

export {};
