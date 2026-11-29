/**
 * 飞书长连接的 protobuf 线格式（`pbbp2.Frame`）——**手写的最小实现**。
 *
 * 为什么手写而不是引 `protobufjs`：这个包刻意零运行时依赖（见 `types.ts` 的说明），
 * 而飞书只用到一张极小的 schema：
 *
 * ```proto
 * message Header { string key = 1; string value = 2; }
 * message Frame {
 *   uint64 SeqID = 1; uint64 LogID = 2; int32 service = 3; int32 method = 4;
 *   repeated Header headers = 5; string payloadEncoding = 6; string payloadType = 7;
 *   bytes payload = 8; string LogIDNew = 9;
 * }
 * ```
 *
 * 字段号与线类型是从官方 SDK（`@larksuiteoapi/node-sdk` 里那套 protobufjs 静态代码）
 * 逐字核对过来的；我们只需要读写 3/4/5/8 这几个字段，其余按线类型跳过——
 * 这样平台加字段不会把我们的解码器打挂。
 *
 * 数值一律按 **Number** 处理（不用 BigInt）：SeqID/LogID/service 都是小整数，
 * 而 varint 的累加用乘加而不是位运算，超过 2^53 会明确报错而不是静默截断。
 */
export interface FeishuFrameHeader {
    key: string;
    value: string;
}
export interface FeishuFrame {
    SeqID: number;
    LogID: number;
    service: number;
    method: number;
    headers: FeishuFrameHeader[];
    payload?: Uint8Array;
}
/** 帧方法：0 = 控制帧（心跳/握手），1 = 数据帧（事件）。 */
export declare const FEISHU_FRAME_METHOD: {
    readonly control: 0;
    readonly data: 1;
};
/** 帧头 `type` 的取值。 */
export declare const FEISHU_FRAME_TYPE: {
    readonly event: "event";
    readonly ping: "ping";
    readonly pong: "pong";
};
export declare function encodeFeishuFrame(frame: FeishuFrame): Uint8Array;
export declare function decodeFeishuFrame(input: Uint8Array | ArrayBuffer): FeishuFrame;
/** 把帧头数组折成 map；重复键取后者（与官方 SDK 一致）。 */
export declare function frameHeadersToMap(headers: readonly FeishuFrameHeader[]): Record<string, string>;
export declare function readFramePayloadText(frame: FeishuFrame): string;
//# sourceMappingURL=protobuf.d.ts.map