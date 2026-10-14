export interface HelloMessage {
  type: "quin-hello";
  version: string;
  platform: string;
  arch: string;
  pid: number;
}

export interface HelloAckMessage {
  type: "quin-hello-ack";
  version: string;
  clientId: string;
}
