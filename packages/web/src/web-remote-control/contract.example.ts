// 上游 a4b44451 packages/web/src/web-remote-control/contract.example.ts
import type { WebRemoteControlEntryView } from "./contract.js";
export const emptyDeviceList: WebRemoteControlEntryView = {
  kind: "devices",
  devices: [],
  loading: false,
  error: false,
};
