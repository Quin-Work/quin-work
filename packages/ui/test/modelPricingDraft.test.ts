import assert from "node:assert/strict";
import test from "node:test";
import {
  createEmptyProviderModelPricingDraft,
  createProviderModelPricingDraft,
  resolveProviderModelPricingDraft,
} from "../src/settings/model-provider-section/pricingDraftState.js";

/**
 * 模型价格草稿（PRD-Quin-Work.md FR-3.16 的 UI 侧）。
 *
 * 这一层的价值全在"界面上允许填的"与"schema 接受的"是同一套规则：
 * 一条规则两边各写一份，差一处的表现就是"保存时才报错，而用户看不出哪一格错了"。
 * 所以这里的断言都对着具体失败字段，而不是笼统的"校验失败"。
 */

test("全空 → null：没配价格就是没配，不能留下一个空对象", () => {
  const resolved = resolveProviderModelPricingDraft(createEmptyProviderModelPricingDraft());
  assert.deepEqual(resolved, { ok: true, pricing: null });
});

test("往返一致：从已有价格生成草稿再解析回同样的结构（含可选缓存价）", () => {
  const pricing = {
    embedding: { inputPerMillionTokens: 0.02 },
    image: { perImage: 0.04 },
    stt: { perMinute: 0.006 },
    text: { cachedInputPerMillionTokens: 0.3, inputPerMillionTokens: 1, outputPerMillionTokens: 2 },
    tts: { perThousandChars: 15 },
    video: { perSecond: 0.1 },
  };

  const draft = createProviderModelPricingDraft(pricing);
  const resolved = resolveProviderModelPricingDraft(draft);

  assert.deepEqual(resolved, { ok: true, pricing });
});

test("非法数字：拒绝并指向具体那一格（不是笼统一句失败）", () => {
  for (const bad of ["abc", "-1", "1.2.3", "1e", " "]) {
    if (bad.trim() === "") continue;
    const draft = { ...createEmptyProviderModelPricingDraft(), "image.perImage": bad };
    const resolved = resolveProviderModelPricingDraft(draft);
    assert.equal(resolved.ok, false, `${bad} 应当被拒绝`);
    assert.equal(resolved.ok === false ? resolved.field : "", "image.perImage");
  }
});

test("0 是合法价格：免费额度要能表达，不能与没配混为一谈", () => {
  const draft = { ...createEmptyProviderModelPricingDraft(), "image.perImage": "0" };
  const resolved = resolveProviderModelPricingDraft(draft);
  assert.deepEqual(resolved, { ok: true, pricing: { image: { perImage: 0 } } });
});

test("文本价成对：只填输入价 → 指向输出价；只填缓存价 → 指向输入价", () => {
  const onlyInput = {
    ...createEmptyProviderModelPricingDraft(),
    "text.inputPerMillionTokens": "1",
  };
  const inputResolved = resolveProviderModelPricingDraft(onlyInput);
  assert.equal(inputResolved.ok, false);
  assert.equal(
    inputResolved.ok === false ? inputResolved.field : "",
    "text.outputPerMillionTokens",
  );

  const onlyCached = {
    ...createEmptyProviderModelPricingDraft(),
    "text.cachedInputPerMillionTokens": "0.3",
  };
  const cachedResolved = resolveProviderModelPricingDraft(onlyCached);
  assert.equal(cachedResolved.ok, false);
  assert.equal(
    cachedResolved.ok === false ? cachedResolved.field : "",
    "text.inputPerMillionTokens",
  );
});

test("语音至少一种计量：只填按分钟或只填按千字符都合法（与 schema 的 refine 一致）", () => {
  const byMinute = resolveProviderModelPricingDraft({
    ...createEmptyProviderModelPricingDraft(),
    "tts.perMinute": "0.5",
  });
  assert.deepEqual(byMinute, { ok: true, pricing: { tts: { perMinute: 0.5 } } });

  const byChars = resolveProviderModelPricingDraft({
    ...createEmptyProviderModelPricingDraft(),
    "stt.perThousandChars": "0.15",
  });
  assert.deepEqual(byChars, { ok: true, pricing: { stt: { perThousandChars: 0.15 } } });

  const both = resolveProviderModelPricingDraft({
    ...createEmptyProviderModelPricingDraft(),
    "tts.perMinute": "0.5",
    "tts.perThousandChars": "0.15",
  });
  assert.deepEqual(both, {
    ok: true,
    pricing: { tts: { perMinute: 0.5, perThousandChars: 0.15 } },
  });
});
