export interface HelloMessage {
  type: "luan-hello";
  version: string;
  platform: string;
  arch: string;
  pid: number;
}

export interface HelloAckMessage {
  type: "luan-hello-ack";
  version: string;
  clientId: string;
}
