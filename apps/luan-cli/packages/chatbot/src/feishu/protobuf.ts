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
export const FEISHU_FRAME_METHOD = { control: 0, data: 1 } as const;

/** 帧头 `type` 的取值。 */
export const FEISHU_FRAME_TYPE = { event: "event", ping: "ping", pong: "pong" } as const;

const WIRE_TYPE_VARINT = 0;
const WIRE_TYPE_FIXED64 = 1;
const WIRE_TYPE_LENGTH = 2;
const WIRE_TYPE_FIXED32 = 5;

const FIELD_HEADERS = 5;
const FIELD_METHOD = 4;
const FIELD_PAYLOAD = 8;
const FIELD_SEQ_ID = 1;
const FIELD_LOG_ID = 2;
const FIELD_SERVICE = 3;

class FrameWriter {
  private readonly bytes: number[] = [];

  finish(): Uint8Array {
    return Uint8Array.from(this.bytes);
  }

  /** 字段 1/2 是 uint64、字段 3/4 是 int32，都走同一个 varint 写法（非负）。 */
  varintField(field: number, value: number): void {
    if (!Number.isFinite(value) || value < 0) {
      throw new Error(`飞书帧字段 ${field} 只支持非负整数，收到 ${String(value)}`);
    }
    this.tag(field, WIRE_TYPE_VARINT);
    this.varint(Math.floor(value));
  }

  bytesField(field: number, value: Uint8Array): void {
    this.tag(field, WIRE_TYPE_LENGTH);
    this.varint(value.byteLength);
    for (const byte of value) this.bytes.push(byte);
  }

  stringField(field: number, value: string): void {
    this.bytesField(field, new TextEncoder().encode(value));
  }

  private tag(field: number, wireType: number): void {
    this.varint(field * 8 + wireType);
  }

  private varint(value: number): void {
    let rest = value;
    while (rest >= 0x80) {
      this.bytes.push((rest % 128) | 0x80);
      rest = Math.floor(rest / 128);
    }
    this.bytes.push(rest);
  }
}

class FrameReader {
  private offset = 0;

  constructor(private readonly bytes: Uint8Array) {}

  get done(): boolean {
    return this.offset >= this.bytes.byteLength;
  }

  varint(): number {
    let result = 0;
    let scale = 1;
    for (;;) {
      const byte = this.bytes[this.offset];
      if (byte === undefined) throw new Error("飞书帧被截断（varint 未结束）");
      this.offset += 1;
      result += (byte & 0x7f) * scale;
      if ((byte & 0x80) === 0) return result;
      scale *= 128;
      if (!Number.isSafeInteger(scale) || !Number.isSafeInteger(result)) {
        throw new Error("飞书帧里的 varint 超出安全整数范围");
      }
    }
  }

  lengthDelimited(): Uint8Array {
    const length = this.varint();
    const end = this.offset + length;
    if (end > this.bytes.byteLength) throw new Error("飞书帧被截断（长度超出缓冲）");
    const slice = this.bytes.subarray(this.offset, end);
    this.offset = end;
    return slice;
  }

  /** 未知字段按线类型跳过：平台加字段不该让我们的解码器崩。 */
  skip(wireType: number): void {
    switch (wireType) {
      case WIRE_TYPE_VARINT:
        this.varint();
        return;
      case WIRE_TYPE_LENGTH:
        this.lengthDelimited();
        return;
      case WIRE_TYPE_FIXED64:
        this.advance(8);
        return;
      case WIRE_TYPE_FIXED32:
        this.advance(4);
        return;
      default:
        throw new Error(`飞书帧里出现不支持的线类型 ${wireType}`);
    }
  }

  private advance(count: number): void {
    if (this.offset + count > this.bytes.byteLength) throw new Error("飞书帧被截断");
    this.offset += count;
  }
}

export function encodeFeishuFrame(frame: FeishuFrame): Uint8Array {
  const writer = new FrameWriter();
  writer.varintField(FIELD_SEQ_ID, frame.SeqID);
  writer.varintField(FIELD_LOG_ID, frame.LogID);
  writer.varintField(FIELD_SERVICE, frame.service);
  writer.varintField(FIELD_METHOD, frame.method);
  for (const header of frame.headers) {
    const headerWriter = new FrameWriter();
    headerWriter.stringField(1, header.key);
    headerWriter.stringField(2, header.value);
    writer.bytesField(FIELD_HEADERS, headerWriter.finish());
  }
  if (frame.payload) writer.bytesField(FIELD_PAYLOAD, frame.payload);
  return writer.finish();
}

export function decodeFeishuFrame(input: Uint8Array | ArrayBuffer): FeishuFrame {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const reader = new FrameReader(bytes);
  const frame: FeishuFrame = { LogID: 0, SeqID: 0, headers: [], method: 0, service: 0 };
  while (!reader.done) {
    const tag = reader.varint();
    const field = Math.floor(tag / 8);
    const wireType = tag % 8;
    if (wireType !== WIRE_TYPE_VARINT && wireType !== WIRE_TYPE_LENGTH) {
      reader.skip(wireType);
      continue;
    }
    switch (field) {
      case FIELD_SEQ_ID:
        frame.SeqID = reader.varint();
        break;
      case FIELD_LOG_ID:
        frame.LogID = reader.varint();
        break;
      case FIELD_SERVICE:
        frame.service = reader.varint();
        break;
      case FIELD_METHOD:
        frame.method = reader.varint();
        break;
      case FIELD_HEADERS:
        frame.headers.push(decodeHeader(reader.lengthDelimited()));
        break;
      case FIELD_PAYLOAD:
        frame.payload = reader.lengthDelimited();
        break;
      default:
        reader.skip(wireType);
    }
  }
  return frame;
}

function decodeHeader(bytes: Uint8Array): FeishuFrameHeader {
  const reader = new FrameReader(bytes);
  const header: FeishuFrameHeader = { key: "", value: "" };
  while (!reader.done) {
    const tag = reader.varint();
    const field = Math.floor(tag / 8);
    const wireType = tag % 8;
    if (wireType === WIRE_TYPE_LENGTH) {
      const value = new TextDecoder().decode(reader.lengthDelimited());
      if (field === 1) header.key = value;
      else if (field === 2) header.value = value;
    } else {
      reader.skip(wireType);
    }
  }
  return header;
}

/** 把帧头数组折成 map；重复键取后者（与官方 SDK 一致）。 */
export function frameHeadersToMap(headers: readonly FeishuFrameHeader[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const header of headers) map[header.key] = header.value;
  return map;
}

export function readFramePayloadText(frame: FeishuFrame): string {
  return frame.payload ? new TextDecoder().decode(frame.payload) : "";
}
