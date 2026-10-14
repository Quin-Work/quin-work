import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BUILTIN_MODEL_PROVIDER_IDS } from "@luan/shared";
import type { IServiceAccessor } from "@luan/services";
import {
  CODING_PLAN_SURFACE_UNAVAILABLE,
  codingPlanSurfaceUnavailable,
  unavailableCodingPlanProductList,
} from "../src/lib/codingPlanPurchaseUnavailable.js";
import { useCodingPlanProducts } from "../src/settings/model-provider-section/useCodingPlanProducts.js";
import { useEnterpriseCodingPlanProducts } from "../src/settings/model-provider-section/useEnterpriseCodingPlanProducts.js";
import { useStartPlanPreview } from "../src/settings/model-provider-section/useStartPlanPreview.js";
import { getEnterprisePricingProducts } from "../src/root/oauthTeamPricing.js";

/**
 * 官方「套餐与订阅」服务删除后的**调用面结果**（PRD FR-4.14 / D3）。
 *
 * 这一批 hook 是"保留但换数据源"的典型：官方服务删掉后它们不能再打远端，但也**不能抛错、
 * 不能返回 `undefined`、不能一直 loading**——三者都会让保留下来的购买/套餐界面说谎
 * （永远转圈、看起来是坏的、或者把"这个部署没有收费面"渲染成"商城的错"）。
 *
 * 因此这里逐条钉住可观察结果：**空商品目录 + `status: "unavailable"`**，
 * 且 `error === null`（不是失败）、`loading === false`（不是待查）。
 * hook 用 react-dom/server 渲染一次即可（项目里没有 React 渲染器 / jsdom）；
 * 这批 hook 没有副作用，SSR 的覆盖是完整的。
 */

function captureHook<T>(useHook: () => T): T {
  let captured: T | undefined;
  function Probe() {
    captured = useHook();
    return null;
  }
  renderToStaticMarkup(createElement(Probe));
  assert.notEqual(captured, undefined, "hook 没有被渲染到");
  return captured as T;
}

test("个人 Coding Plan 商品目录：空列表 + unavailable（不是报错，也不是 undefined）", () => {
  const state = captureHook(() =>
    useCodingPlanProducts(BUILTIN_MODEL_PROVIDER_IDS.bigmodelIndividualCodingPlan, {
      remotePreviewEnabled: false,
    }),
  );

  assert.equal(state.status, CODING_PLAN_SURFACE_UNAVAILABLE);
  assert.notEqual(state.status, "error");
  assert.notEqual(state.status, "loading");
  assert.deepEqual(state.snapshot?.productList, []);
  assert.equal(state.loading, false);
  assert.equal(state.error, null);
  // refresh 必须还在：购买完成/手动刷新等调用点仍然调用它，缺这个字段会在运行时炸。
  assert.equal(typeof state.refresh, "function");
});

test("团队（企业）商品目录：空列表 + unavailable，且不因缺数据源报错", () => {
  const state = captureHook(() =>
    useEnterpriseCodingPlanProducts({ enabled: true, authenticated: true, family: "bigmodel" }),
  );

  assert.equal(state.status, CODING_PLAN_SURFACE_UNAVAILABLE);
  assert.deepEqual(state.snapshot.productList, []);
  assert.deepEqual(state.snapshot.staticProductIds, []);
  assert.equal(state.loading, false);
  assert.equal(state.error, null);
  assert.equal(typeof state.refresh, "function");
});

test("Start Plan 预览：preview 为 null + unavailable（不是 loading 卡住）", () => {
  const state = captureHook(() => useStartPlanPreview({ enabled: true }));

  assert.equal(state.status, CODING_PLAN_SURFACE_UNAVAILABLE);
  assert.equal(state.preview, null);
  assert.equal(state.loading, false);
  assert.equal(state.error, null);
  assert.equal(typeof state.refresh, "function");
});

test("团队定价读取面：unavailable 结果不是 error，也不是抛错", async () => {
  // 该函数已不读 services（自托管实例不提供商品目录/收款，接口位保留），
  // 这里只为满足签名传一个空 accessor；不构造假实现是为了避免掩盖"它真的不查任何服务"。
  const services = {} as IServiceAccessor;
  await assert.doesNotReject(async () => {
    await getEnterprisePricingProducts(services, "bigmodel");
  });

  const pricing = await getEnterprisePricingProducts(services, "zai");
  assert.equal(pricing.status, CODING_PLAN_SURFACE_UNAVAILABLE);
  assert.deepEqual(pricing.productList, []);
});

test("不可用结果的形状本身：显式 status、显式空列表、无 error/loading", () => {
  const state = codingPlanSurfaceUnavailable();
  assert.equal(state.status, CODING_PLAN_SURFACE_UNAVAILABLE);
  assert.equal(state.loading, false);
  assert.equal(state.error, null);

  const catalog = unavailableCodingPlanProductList<{ productId: string }>();
  assert.equal(catalog.status, CODING_PLAN_SURFACE_UNAVAILABLE);
  assert.deepEqual(catalog.productList, []);
  assert.notEqual(catalog.productList, undefined);
});
