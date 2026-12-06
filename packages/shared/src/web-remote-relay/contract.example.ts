// 上游 a4b44451 packages/shared/src/web-remote-relay/contract.example.ts
import { parseWebRemoteControlRelayV2IncomingMessage } from "./contract.js";
export const matchedDevice = parseWebRemoteControlRelayV2IncomingMessage({
  type: "auth_ack",
  device_sid: "device-example",
  pair_status: "matched",
});
