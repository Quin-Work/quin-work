import type { DesktopPetBridge } from "../../../preload/desktopPet.js";

declare global {
  interface Window {
    desktopPet: DesktopPetBridge;
  }
}

export {};
