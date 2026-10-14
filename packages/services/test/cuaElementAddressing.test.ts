import assert from "node:assert/strict";
import test from "node:test";
import {
  buildSelectorArgs,
  parseCuaSelector,
  parseElementInfo,
} from "../src/cua/cuaElementAddressing.js";
import { clickCuaElement, waitForCuaElement } from "../src/cua/cuaElementActions.js";
import type { CuaElementInfo } from "../src/cua/cuaElementAddressing.js";

/**
 * 无障碍树寻址（PRD FR-7.5）：**元素优先于坐标**。
 *
 * 用例盯三件事：
 * ① 选择器写法错了要**当场报错**——静默当成"没找到"会把一次笔误变成一次找不到原因的失败；
 * ② 找不到元素**绝不退化**成点屏幕某个坐标（那是误点击，不是兜底）；
 * ③ 等待是轮询且有上限，超时如实返回"没等到"。
 */

const element: CuaElementInfo = {
  autoId: "save",
  center: { x: 310, y: 265 },
  controlType: "ControlType.Button",
  name: "保存",
  rect: { height: 30, width: 120, x: 250, y: 250 },
};

test("选择器：键值串解析成四元组，未知键/空值/重复键都当场报错", () => {
  assert.deepEqual(parseCuaSelector(" autoId=save ; type=Button "), {
    autoId: "save",
    type: "Button",
  });
  assert.deepEqual(parseCuaSelector("nameContains=保存"), { nameContains: "保存" });
  assert.deepEqual(buildSelectorArgs({ autoId: "save", nameContains: "保存" }), [
    "save",
    "",
    "",
    "保存",
  ]);

  for (const bad of ["", "   ", "autoId", "=x", "autoId=", "seletor=x", "name=a;name=b"]) {
    assert.throws(() => parseCuaSelector(bad), undefined, `应该拒绝：${bad}`);
  }
});

test("元素信息：TSV 逐列还原并算出中心点；空输出/坏坐标都当没找到", () => {
  const parsed = parseElementInfo("保存\t save \tControlType.Button\t250\t250\t120\t30\n");
  assert.deepEqual(parsed, {
    autoId: " save ",
    center: { x: 310, y: 265 },
    controlType: "ControlType.Button",
    name: "保存",
    rect: { height: 30, width: 120, x: 250, y: 250 },
  });

  assert.equal(parseElementInfo(""), undefined, "找不到是正常结果，不是错误");
  assert.equal(parseElementInfo("\n"), undefined);
  assert.equal(parseElementInfo("x\ty\tz\t1\t2\t0\t30"), undefined, "宽度为 0 当没找到");
  assert.equal(parseElementInfo("x\ty\tz\tNaN\t2\t10\t30"), undefined);
});

test("等待：轮询到出现为止；超时如实返回 undefined，且不会睡过头", async () => {
  let clock = 0;
  const slept: number[] = [];
  const finder = {
    async findElement() {
      return clock >= 300 ? element : undefined;
    },
  };
  const found = await waitForCuaElement(finder, {
    now: () => clock,
    pollMs: 100,
    selector: { autoId: "save" },
    sleep: async (ms) => {
      slept.push(ms);
      clock += ms;
    },
    timeoutMs: 1_000,
  });
  assert.deepEqual(found, element);
  assert.deepEqual(slept, [100, 100, 100], "每轮 100ms，第 4 次查到");

  clock = 0;
  const missed = await waitForCuaElement(
    {
      async findElement() {
        return undefined;
      },
    },
    {
      now: () => clock,
      pollMs: 400,
      selector: { autoId: "save" },
      sleep: async (ms) => {
        clock += ms;
      },
      timeoutMs: 500,
    },
  );
  assert.equal(missed, undefined);
  assert.equal(clock, 500, "最后一轮只睡到时限为止（不能超时报 400 却等了 800）");
});

test("点击元素：先找再点中心；找不到就抛错，**绝不退回点某个坐标**", async () => {
  const clicks: { x: number; y: number }[] = [];
  const deps = {
    async findElement() {
      return element;
    },
    async click(input: { x: number; y: number }) {
      clicks.push({ x: input.x, y: input.y });
    },
  };
  const clicked = await clickCuaElement(deps, { selector: { autoId: "save" } });
  assert.equal(clicked.name, "保存");
  assert.deepEqual(clicks, [{ x: 310, y: 265 }]);

  let attempted = 0;
  await assert.rejects(
    clickCuaElement(
      {
        async findElement() {
          return undefined;
        },
        async click() {
          attempted += 1;
        },
      },
      { selector: { autoId: "nope" } },
    ),
    /找不到要点击的元素/u,
  );
  assert.equal(attempted, 0, "找不到元素时一次点击都不该发生");
});
