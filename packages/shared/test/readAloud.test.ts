import assert from "node:assert/strict";
import test from "node:test";
import {
  READ_ALOUD_MAX_CHARS,
  splitTextForSpeech,
  v4SpeakTextPayloadSchema,
  v4SpeakTextResultSchema,
} from "../src/luan-protocol-v4/read-aloud.js";

/**
 * 「朗读」（PRD-Luan-Work.md FR-14.8）的协议与分段。
 *
 * 分段这一层只有一条真正重要的性质：**用户听到的必须就是屏幕上那段话**。
 * 所以断言的核心是 `chunks.join("") === 归一化原文`，外加三条边界：
 * 空文本、单句超长、以及每段都不超过上限。
 */

test("短文本：原样一段（标点与空格归一后不丢字）", () => {
  const text = "已经改好了。";
  assert.deepEqual(splitTextForSpeech(text), [text]);
});

test("不变式：分段拼回去必须与归一化原文逐字相同", () => {
  const text =
    "第一句先说明背景，这句话可能有点长，需要在中间硬切。第二句结论。\n第三段换行写，'带' 引号与  多余空格都要归一。" +
    "最后一段很长".repeat(40);
  const chunks = splitTextForSpeech(text, 60);
  assert.ok(chunks.length > 1);
  for (const chunk of chunks) {
    assert.ok(chunk.length <= 60, `分段超限：${chunk.length}`);
  }
  assert.equal(chunks.join(""), text.replace(/\s+/gu, " ").trim());
});

test("长句硬切优先落在次级断点上，不把词切两半", () => {
  const sentence = `${"甲".repeat(20)}，${"乙".repeat(20)}，${"丙".repeat(20)}。`;
  const chunks = splitTextForSpeech(sentence, 25);
  assert.ok(chunks.length >= 3);
  // 每一段都以次级断点或句末标点收尾（不是从词中间切开）
  for (const chunk of chunks.slice(0, -1)) {
    assert.match(chunk, /[，,、：:\s）)】」》。！？!?；;…]$/u);
  }
  assert.equal(chunks.join(""), sentence);
});

test("没有任何断点的超长串：按字数硬切，仍然不丢字", () => {
  const text = "甲".repeat(250);
  const chunks = splitTextForSpeech(text, 100);
  assert.deepEqual(
    chunks.map((chunk) => chunk.length),
    [100, 100, 50],
  );
  assert.equal(chunks.join(""), text);
});

test("空文本与纯空白：没有可朗读的内容（不产生空段）", () => {
  assert.deepEqual(splitTextForSpeech(""), []);
  assert.deepEqual(splitTextForSpeech("   \n\t "), []);
});

test("默认上限与载荷约束一致：超上限的文本在信封层被拒", () => {
  assert.equal(READ_ALOUD_MAX_CHARS, 1000);
  const ok = v4SpeakTextPayloadSchema.safeParse({ text: "甲".repeat(READ_ALOUD_MAX_CHARS) });
  assert.equal(ok.success, true);
  const tooLong = v4SpeakTextPayloadSchema.safeParse({ text: "甲".repeat(READ_ALOUD_MAX_CHARS + 1) });
  assert.equal(tooLong.success, false);
  // 音色是自由字符串（各家命名不同），但不能是空串
  assert.equal(v4SpeakTextPayloadSchema.safeParse({ text: "你好", voice: "  " }).success, false);
});

test("结果：内联音频 + 引用 + 成本三样都在，缺一不可", () => {
  const result = {
    artifactId: "artifact-1",
    audioBase64: "QUJD",
    byteSize: 3,
    chars: 2,
    cost: { unknown: true },
    mimeType: "audio/mpeg",
    providerId: "openai",
    type: "speakText",
    voice: "alloy",
  };
  assert.equal(v4SpeakTextResultSchema.safeParse(result).success, true);
  // 成本不能省（要区分"免费"与"没算"）
  const { cost: _cost, ...withoutCost } = result;
  assert.equal(v4SpeakTextResultSchema.safeParse(withoutCost).success, false);
  // 内联字节不能省（省了界面就没东西可播）
  const { audioBase64: _audio, ...withoutAudio } = result;
  assert.equal(v4SpeakTextResultSchema.safeParse(withoutAudio).success, false);
});
