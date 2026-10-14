import assert from "node:assert/strict";
import test from "node:test";

import {
  decodeFeishuFrame,
  encodeFeishuFrame,
  frameHeadersToMap,
  FEISHU_FRAME_METHOD,
  type FeishuFrame,
} from "../src/feishu/protobuf.js";

/**
 * 飞书帧的 protobuf 编解码（PRD-Luan-Work.md FR-16）。
 *
 * 协议是逐字节约定，所以这里不只做"编了能解"的自证，还**手算了一份期望字节**：
 * ping 帧（`service=1, method=0, headers=[{type,ping}]`）的十六进制是钉死的，
 * 一旦字段号或线类型写错，这条就会红。
 */

function hex(bytes: Uint8Array): string {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function fromHex(text: string): Uint8Array {
  const pairs = text.match(/../gu) ?? [];
  return Uint8Array.from(pairs.map((pair) => Number.parseInt(pair, 16)));
}

test("ping 帧的字节与手算一致（字段号/线类型/varint 都对得上）", () => {
  const frame: FeishuFrame = {
    LogID: 0,
    SeqID: 0,
    headers: [{ key: "type", value: "ping" }],
    method: FEISHU_FRAME_METHOD.control,
    service: 1,
  };
  // 手算：08 00 (SeqID=0) 10 00 (LogID=0) 18 01 (service=1) 20 00 (method=0)
  //       2a 0c (headers 长度 12) 0a 04 "type" 12 04 "ping"
  assert.equal(
    hex(encodeFeishuFrame(frame)),
    "080010001801200 02a0c0a0474797065120470696e67".replace(/ /gu, ""),
  );
});

test("编解码往返：头、负载、数值字段都不丢", () => {
  const frame: FeishuFrame = {
    LogID: 123456789, // 超过 32 位：验证 varint 走的是乘加而不是位运算
    SeqID: 42,
    headers: [
      { key: "type", value: "event" },
      { key: "message_id", value: "om_x" },
      { key: "sum", value: "2" },
      { key: "seq", value: "1" },
    ],
    method: FEISHU_FRAME_METHOD.data,
    payload: new TextEncoder().encode(JSON.stringify({ 中文: "负载", n: 7 })),
    service: 33554433,
  };

  const decoded = decodeFeishuFrame(encodeFeishuFrame(frame));

  assert.equal(decoded.SeqID, 42);
  assert.equal(decoded.LogID, 123456789);
  assert.equal(decoded.service, 33554433);
  assert.equal(decoded.method, FEISHU_FRAME_METHOD.data);
  assert.deepEqual(frameHeadersToMap(decoded.headers), {
    message_id: "om_x",
    seq: "1",
    sum: "2",
    type: "event",
  });
  assert.equal(new TextDecoder().decode(decoded.payload), JSON.stringify({ 中文: "负载", n: 7 }));
});

test("没有负载时不写第 8 字段（ping 帧只有头）", () => {
  const decoded = decodeFeishuFrame(
    encodeFeishuFrame({
      LogID: 0,
      SeqID: 0,
      headers: [{ key: "type", value: "ping" }],
      method: FEISHU_FRAME_METHOD.control,
      service: 0,
    }),
  );
  assert.equal(decoded.payload, undefined);
});

test("未知字段与未知线类型被跳过：平台加字段不该把解码器打挂", () => {
  // 在合法帧后面追加：字段 6/7（string，会走 length 分支）+ 字段 99（fixed64，走 skip）
  const base = encodeFeishuFrame({
    LogID: 0,
    SeqID: 1,
    headers: [],
    method: FEISHU_FRAME_METHOD.control,
    service: 0,
  });
  const extra = Uint8Array.from([
    0x32,
    0x03,
    0x61,
    0x62,
    0x63, // 字段 6："abc"
    0x3a,
    0x02,
    0x78,
    0x79, // 字段 7："xy"
    0x99,
    0x06,
    1,
    2,
    3,
    4,
    5,
    6,
    7,
    8, // 字段 99：fixed64（9*8+1）
  ]);
  const merged = Uint8Array.from([...base, ...extra]);

  const decoded = decodeFeishuFrame(merged);
  assert.equal(decoded.SeqID, 1);
  assert.equal(decoded.method, FEISHU_FRAME_METHOD.control);
});

test("解码坏数据要报错而不是静默产出半截帧", () => {
  // 头里声明了 16 字节的负载，但后面什么都没有
  assert.throws(() => decodeFeishuFrame(fromHex("2a10")), /截断|长度/u);
  // varint 没结束就到头了
  assert.throws(() => decodeFeishuFrame(fromHex("08ff")), /截断/u);
  // 负数：本层只处理非负整数，写错方向要立刻报错
  assert.throws(
    () => encodeFeishuFrame({ LogID: 0, SeqID: -1, headers: [], method: 0, service: 0 }),
    /非负整数/u,
  );
});
