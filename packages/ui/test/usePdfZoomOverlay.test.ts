import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import {
  capturePdfZoomAnchor,
  clampScale,
  DEFAULT_SCALE,
  getPdfPageDisplaySize,
  getPdfPagePreviewStyle,
  MAX_SCALE,
  MIN_SCALE,
  resolvePdfPageSize,
  restorePdfZoomAnchor,
  usePdfZoomOverlay,
  WHEEL_ZOOM_SENSITIVITY,
  ZOOM_COMMIT_DELAY_MS,
  ZOOM_STEP,
  type PdfPageSize,
} from "../src/components/ui/usePdfZoomOverlay.js";

/**
 * PDF 缩放覆盖层（usePdfZoomOverlay.ts，pdf-viewer.tsx 的缩放链路）。
 *
 * 钉三类会真出问题的事：
 *  1. **倍率边界**：按钮步进和滚轮连续缩放共用同一个夹取函数，越界必须贴到 25% / 400%；
 *  2. **锚点几何**：缩放要以指针下的页面内容点为锚，否则放大后内容会从指针下跑掉；指针先被容器
 *     矩形夹住、再换算成页面比例并夹到 [0,1]，所以返回的客户端坐标不一定等于原始指针位置；
 *  3. **双缓冲覆盖层**：提交新倍率前把当前画布位图复制成覆盖层，尺寸/层级/事件穿透不能错；它归属
 *     hook 实例而不是某个视口，换页换文档必须显式清除，否则只改尺寸、不会搬到新视口。
 *
 * ui 包没有浏览器环境，用最小 DOM 替身驱动真实代码路径：只实现被测代码真正调用的
 * createElement / querySelector / appendChild / getContext / setAttribute / remove，
 * 替身记录的正是模块「索要」的东西。滚动容器的矩形按真实语义随 scrollLeft / scrollTop 变化，
 * 否则根本观察不到 restorePdfZoomAnchor 写回滚动量的效果。
 *
 * hook 本身用 react-dom/server 渲染一次即可拿到真实的 ref 与回调（项目里没有 React 渲染器 /
 * jsdom）。SSR 不执行 effect，因此卸载时的清理分支不在覆盖范围内。
 */

type FakeStyle = Record<string, string | undefined>;

interface FakeCanvas {
  attributes: Record<string, string>;
  className: string;
  drawImageCalls: unknown[][];
  getContext: (contextId: string) => { drawImage: (...args: unknown[]) => void } | null;
  height: number;
  offsetHeight: number;
  offsetWidth: number;
  parent: FakeViewport | null;
  remove: () => void;
  removedCount: number;
  setAttribute: (name: string, value: string) => void;
  style: FakeStyle;
  width: number;
}

interface FakeViewport {
  children: FakeCanvas[];
  appendChild: (child: FakeCanvas) => void;
  querySelector: (selector: string) => FakeCanvas | null;
}

interface FakeDocumentRecorder {
  contextAvailable: boolean;
  createdTags: string[];
}

const fakeDocument: FakeDocumentRecorder = { contextAvailable: true, createdTags: [] };

function createFakeCanvas(className = ""): FakeCanvas {
  const canvas: FakeCanvas = {
    attributes: {},
    className,
    drawImageCalls: [],
    getContext: (contextId) => {
      assert.equal(contextId, "2d", "覆盖层只用 2d 上下文复制位图");
      if (!fakeDocument.contextAvailable) {
        return null;
      }
      return {
        drawImage: (...args) => {
          canvas.drawImageCalls.push(args);
        },
      };
    },
    height: 0,
    offsetHeight: 0,
    offsetWidth: 0,
    parent: null,
    remove: () => {
      canvas.removedCount += 1;
      if (canvas.parent) {
        canvas.parent.children = canvas.parent.children.filter((child) => child !== canvas);
        canvas.parent = null;
      }
    },
    removedCount: 0,
    setAttribute: (name, value) => {
      canvas.attributes[name] = value;
    },
    style: {},
    width: 0,
  };
  return canvas;
}

function createFakeViewport(): FakeViewport {
  const viewport: FakeViewport = {
    appendChild: (child) => {
      child.parent = viewport;
      viewport.children.push(child);
    },
    children: [],
    // 与真实 DOM 一致：按 class 匹配子元素，覆盖层没有这个 class 所以永远不会被自己匹配到。
    querySelector: (selector) => {
      const className = selector.replace(/^\./, "");
      return (
        viewport.children.find((child) => child.className.split(" ").includes(className)) ?? null
      );
    },
  };
  return viewport;
}

interface SourceCanvasOptions {
  height: number;
  offsetHeight?: number;
  offsetWidth?: number;
  visibility?: string;
  width: number;
}

function addPdfCanvas(viewport: FakeViewport, options: SourceCanvasOptions): FakeCanvas {
  const canvas = createFakeCanvas("react-pdf__Page__canvas");
  canvas.width = options.width;
  canvas.height = options.height;
  canvas.offsetWidth = options.offsetWidth ?? options.width;
  canvas.offsetHeight = options.offsetHeight ?? options.height;
  if (options.visibility !== undefined) {
    canvas.style.visibility = options.visibility;
  }
  viewport.appendChild(canvas);
  return canvas;
}

(globalThis as unknown as { document: unknown }).document = {
  createElement: (tagName: string) => {
    fakeDocument.createdTags.push(tagName);
    return createFakeCanvas();
  },
};

function renderPdfZoomHook(): ReturnType<typeof usePdfZoomOverlay> {
  const captured: { value: ReturnType<typeof usePdfZoomOverlay> | null } = { value: null };
  function Probe() {
    captured.value = usePdfZoomOverlay();
    return null;
  }
  renderToStaticMarkup(createElement(Probe));
  assert.ok(captured.value, "必须能拿到 hook 返回值");
  return captured.value;
}

function attachViewport(hook: ReturnType<typeof usePdfZoomOverlay>, viewport: FakeViewport): void {
  hook.pageViewportRef.current = viewport as unknown as HTMLDivElement;
}

interface Box {
  height: number;
  left: number;
  top: number;
  width: number;
}

interface ScrollableBox {
  getBoundingClientRect: () => DOMRect;
  scrollLeft: number;
  scrollTop: number;
}

function toRect(box: Box): DOMRect {
  return {
    bottom: box.top + box.height,
    height: box.height,
    left: box.left,
    right: box.left + box.width,
    top: box.top,
    width: box.width,
    x: box.left,
    y: box.top,
  } as DOMRect;
}

function createScrollContainer(box: Box, scrollLeft = 0, scrollTop = 0): ScrollableBox {
  return { getBoundingClientRect: () => toRect(box), scrollLeft, scrollTop };
}

/**
 * 页面视口在滚动容器内，屏幕坐标 = 内容坐标 - 容器滚动量。盒子按「滚动到 origin 时量到的
 * left/top」给出，之后滚动量变化会真实反映到矩形上。
 */
function createPageViewport(
  container: ScrollableBox,
  box: Box,
  origin: { left: number; top: number },
): ScrollableBox {
  return {
    getBoundingClientRect: () =>
      toRect({
        height: box.height,
        left: box.left - (container.scrollLeft - origin.left),
        top: box.top - (container.scrollTop - origin.top),
        width: box.width,
      }),
    scrollLeft: 0,
    scrollTop: 0,
  };
}

const CONTAINER_BOX: Box = { height: 200, left: 0, top: 0, width: 300 };
const PAGE_BOX: Box = { height: 400, left: 100, top: 0, width: 200 };
const ZOOMED_PAGE_BOX: Box = { height: 800, left: 0, top: 0, width: 400 };
const POINTER = { clientX: 200, clientY: 120 };

function asDiv(box: ScrollableBox): HTMLDivElement {
  return box as unknown as HTMLDivElement;
}

test("导出的缩放参数：步进 25%、区间 25%–400%、停顿 200ms 后提交", () => {
  assert.equal(ZOOM_STEP, 0.25);
  assert.equal(MIN_SCALE, 0.25);
  assert.equal(MAX_SCALE, 4);
  assert.equal(DEFAULT_SCALE, 1);
  assert.equal(WHEEL_ZOOM_SENSITIVITY, 0.002);
  assert.equal(ZOOM_COMMIT_DELAY_MS, 200);
  // 默认倍率必须落在区间内部，否则首屏就是越界状态。
  assert.ok(DEFAULT_SCALE > MIN_SCALE && DEFAULT_SCALE < MAX_SCALE);
  // 按钮加减一步不会越过上下限（步进是区间内的整数倍推进）。
  assert.equal(clampScale(DEFAULT_SCALE + ZOOM_STEP), DEFAULT_SCALE + ZOOM_STEP);
  assert.equal(clampScale(DEFAULT_SCALE - ZOOM_STEP), DEFAULT_SCALE - ZOOM_STEP);
});

test("倍率夹取：区间内原样保留，越界贴到上下限且可重复夹取", () => {
  assert.equal(clampScale(1.37), 1.37);
  assert.equal(clampScale(0), MIN_SCALE);
  assert.equal(clampScale(-5), MIN_SCALE);
  assert.equal(clampScale(10), MAX_SCALE);
  assert.equal(clampScale(Number.POSITIVE_INFINITY), MAX_SCALE);
  // 临界值本身是合法值，缩到最小 / 放到最大后不能再被推回去。
  assert.equal(clampScale(MIN_SCALE), MIN_SCALE);
  assert.equal(clampScale(MAX_SCALE), MAX_SCALE);
  // 幂等：滚轮连续缩放每一帧都夹一次，结果不能来回抖。
  assert.equal(clampScale(clampScale(99)), MAX_SCALE);
  assert.equal(clampScale(clampScale(0.0001)), MIN_SCALE);
});

test("非数倍率不会被兜底成默认值，而是原样穿出（调用方需自行保证输入是有限数）", () => {
  assert.ok(Number.isNaN(clampScale(Number.NaN)));
  // 现实入口是算术结果：解析失败或未定义参与的运算都会得到 NaN，不能被悄悄纠正成 1。
  assert.ok(Number.isNaN(clampScale(Number.parseFloat(""))));
  assert.ok(Number.isNaN(clampScale(Number.NaN * 1.5)));
});

test("页面固有尺寸：尺寸没变必须复用同一对象，避免 setState 反复触发渲染", () => {
  const current: PdfPageSize = { height: 841.89, width: 595.28 };
  assert.equal(resolvePdfPageSize(current, 595.28, 841.89), current);

  const resized = resolvePdfPageSize(current, 600, 841.89);
  assert.notEqual(resized, current);
  assert.deepEqual(resized, { height: 841.89, width: 600 });
  assert.notEqual(resolvePdfPageSize(current, 595.28, 900), current);

  // 首次渲染还没有固有尺寸。
  assert.deepEqual(resolvePdfPageSize(null, 595.28, 841.89), { height: 841.89, width: 595.28 });

  // 退化尺寸不做特判：0×0 与自身相等时同样复用，判断依据是相等而不是真值。
  const zero: PdfPageSize = { height: 0, width: 0 };
  assert.equal(resolvePdfPageSize(zero, 0, 0), zero);
});

test("页面显示尺寸：没有固有尺寸时不产出样式，已知尺寸时向下取整", () => {
  assert.equal(getPdfPageDisplaySize(null, 1), undefined);
  assert.equal(getPdfPageDisplaySize(null, 2), undefined);

  assert.deepEqual(getPdfPageDisplaySize({ height: 200, width: 100 }, 0.5), {
    height: 100,
    width: 50,
  });

  // A4 的 pt 尺寸不是整数，取整方向决定布局盒只会略小于目标倍率，不会撑出容器。
  const atOne = getPdfPageDisplaySize({ height: 841.89, width: 595.28 }, 1);
  assert.deepEqual(atOne, { height: 841, width: 595 });
  assert.ok((atOne?.width ?? 0) < 595.28 && (atOne?.height ?? 0) < 841.89);

  const atOneAndHalf = getPdfPageDisplaySize({ height: 841.89, width: 595.28 }, 1.5);
  assert.deepEqual(atOneAndHalf, { height: 1262, width: 892 });
  assert.ok(
    (atOneAndHalf?.width ?? 0) < 595.28 * 1.5 && (atOneAndHalf?.height ?? 0) < 841.89 * 1.5,
  );
});

test("预览样式：无稳定布局盒且倍率为 1 时不产出样式，否则给出定位或缩放", () => {
  // 没有稳定盒、倍率也没变：完全不需要改样式。
  assert.equal(getPdfPagePreviewStyle(false, 1), undefined);

  // 有稳定盒：脱离普通文档流，由目标布局盒决定滚动范围。
  const stable = getPdfPagePreviewStyle(true, 1);
  assert.equal(stable?.position, "absolute");
  assert.equal(stable?.inset, 0);
  assert.equal(stable?.transform, undefined);

  // 只有倍率变化：留在文档流里，只做 CSS transform 预览。
  const previewOnly = getPdfPagePreviewStyle(false, 2);
  assert.equal(previewOnly?.position, undefined);
  assert.equal(previewOnly?.inset, undefined);
  assert.equal(previewOnly?.transform, "scale(2)");

  // 缩放原点固定在左上角，否则预览会朝中心收缩、和提交后的位置对不上。
  assert.equal(previewOnly?.transformOrigin, "top left");

  const both = getPdfPagePreviewStyle(true, 0.6);
  assert.equal(both?.position, "absolute");
  assert.equal(both?.inset, 0);
  assert.equal(both?.transform, "scale(0.6)");
  assert.equal(both?.transformOrigin, "top left");
});

test("捕获缩放锚点：指针在页面上时原样取回，比例与客户端坐标自洽", () => {
  const container = createScrollContainer(CONTAINER_BOX, 40, 10);
  const page = createPageViewport(container, PAGE_BOX, { left: 40, top: 10 });
  const pageRect = page.getBoundingClientRect();

  const anchor = capturePdfZoomAnchor(asDiv(container), asDiv(page), POINTER);
  assert.ok(anchor);
  assert.deepEqual(anchor, { clientX: 200, clientY: 120, pageXRatio: 0.5, pageYRatio: 0.3 });

  // 不变量：返回的客户端坐标一定落在页面矩形上，且与比例互为换算。
  assert.equal(anchor.clientX, pageRect.left + pageRect.width * anchor.pageXRatio);
  assert.equal(anchor.clientY, pageRect.top + pageRect.height * anchor.pageYRatio);
});

test("捕获缩放锚点：不传指针时取容器中心，指针在容器外时贴到容器边界", () => {
  const container = createScrollContainer(CONTAINER_BOX);
  const page = createPageViewport(container, PAGE_BOX, { left: 0, top: 0 });

  // 容器 0..300 × 0..200 的中心是 (150,100)；页面从 x=100 开始、宽 200。
  assert.deepEqual(capturePdfZoomAnchor(asDiv(container), asDiv(page)), {
    clientX: 150,
    clientY: 100,
    pageXRatio: 0.25,
    pageYRatio: 0.25,
  });

  // 指针在容器右下方之外：先夹进容器（300,200），再换算比例并夹到 [0,1]。
  assert.deepEqual(
    capturePdfZoomAnchor(asDiv(container), asDiv(page), { clientX: 999, clientY: 999 }),
    { clientX: 300, clientY: 200, pageXRatio: 1, pageYRatio: 0.5 },
  );

  // 页面整体在容器左侧：x 比例被夹成 1（贴页面右缘），返回的 clientX 远在容器之外。
  const offscreenPage = createPageViewport(
    createScrollContainer(CONTAINER_BOX),
    { height: 400, left: -500, top: 0, width: 100 },
    { left: 0, top: 0 },
  );
  const offscreenAnchor = capturePdfZoomAnchor(asDiv(container), asDiv(offscreenPage), POINTER);
  assert.deepEqual(offscreenAnchor, {
    clientX: -400,
    clientY: 120,
    pageXRatio: 1,
    pageYRatio: 0.3,
  });
});

test("页面矩形还没布局（宽或高为 0）时拒绝捕获，返回 null 而不是 NaN 锚点", () => {
  const container = createScrollContainer(CONTAINER_BOX);
  // 合法基准：同一结构换成非零尺寸就能捕获，证明 null 来自尺寸判断而不是别的分支。
  const laidOut = createPageViewport(container, PAGE_BOX, { left: 0, top: 0 });
  assert.ok(capturePdfZoomAnchor(asDiv(container), asDiv(laidOut), POINTER));

  const noWidth = createPageViewport(
    createScrollContainer(CONTAINER_BOX),
    { height: 400, left: 100, top: 0, width: 0 },
    { left: 0, top: 0 },
  );
  assert.equal(capturePdfZoomAnchor(asDiv(container), asDiv(noWidth), POINTER), null);

  const noHeight = createPageViewport(
    createScrollContainer(CONTAINER_BOX),
    { height: 0, left: 100, top: 0, width: 200 },
    { left: 0, top: 0 },
  );
  assert.equal(capturePdfZoomAnchor(asDiv(container), asDiv(noHeight), POINTER), null);
});

test("恢复缩放锚点：缩放提交后锚点下的页面内容点回到指针的客户端坐标", () => {
  const container = createScrollContainer(CONTAINER_BOX, 40, 10);
  const anchor = capturePdfZoomAnchor(
    asDiv(container),
    asDiv(createPageViewport(container, PAGE_BOX, { left: 40, top: 10 })),
    POINTER,
  );
  assert.ok(anchor);

  // 放大两倍后页面变宽变高，并且不再需要横向滚动（left 回到内容起点）。
  const zoomed = createPageViewport(container, ZOOMED_PAGE_BOX, { left: 40, top: 10 });
  restorePdfZoomAnchor(asDiv(container), asDiv(zoomed), anchor);
  assert.equal(container.scrollLeft, 40);
  assert.equal(container.scrollTop, 130);

  // 不变量：滚动量改写后，同一比例点恰好回到指针的客户端坐标。
  const rect = zoomed.getBoundingClientRect();
  assert.equal(rect.left + rect.width * anchor.pageXRatio, POINTER.clientX);
  assert.equal(rect.top + rect.height * anchor.pageYRatio, POINTER.clientY);
});

test("布局没变时恢复是恒等操作：反复缩放不累积滚动漂移", () => {
  const container = createScrollContainer(CONTAINER_BOX, 25, 7);
  const anchor = capturePdfZoomAnchor(
    asDiv(container),
    asDiv(createPageViewport(container, PAGE_BOX, { left: 25, top: 7 })),
    POINTER,
  );
  assert.ok(anchor);

  restorePdfZoomAnchor(
    asDiv(container),
    asDiv(createPageViewport(container, PAGE_BOX, { left: 25, top: 7 })),
    anchor,
  );
  assert.equal(container.scrollLeft, 25);
  assert.equal(container.scrollTop, 7);

  // 比例被夹到边缘的锚点同样不产生位移。
  const edgeAnchor = capturePdfZoomAnchor(
    asDiv(container),
    asDiv(createPageViewport(container, PAGE_BOX, { left: 25, top: 7 })),
    { clientX: 9999, clientY: -9999 },
  );
  assert.ok(edgeAnchor);
  restorePdfZoomAnchor(
    asDiv(container),
    asDiv(createPageViewport(container, PAGE_BOX, { left: 25, top: 7 })),
    edgeAnchor,
  );
  assert.equal(container.scrollLeft, 25);
  assert.equal(container.scrollTop, 7);
});

test("暂存覆盖层：复制源画布位图并按目标尺寸摆放，重复暂存只换尺寸不叠加", () => {
  const viewport = createFakeViewport();
  const source = addPdfCanvas(viewport, { height: 1600, width: 1200 });
  const hook = renderPdfZoomHook();
  attachViewport(hook, viewport);

  const createdBefore = fakeDocument.createdTags.length;
  hook.stageZoomOverlay(480, 640);

  // 只创建 canvas：没有 div 包装、没有别的元素。
  assert.deepEqual(fakeDocument.createdTags.slice(createdBefore), ["canvas"]);
  assert.equal(viewport.children.length, 2, "源画布之外只多一个覆盖层");

  const overlay = viewport.children[1];
  assert.ok(overlay);
  assert.notEqual(overlay, source);
  // 位图分辨率跟源画布一致，目标尺寸只作用于 CSS 尺寸（否则覆盖层会被拉伸模糊）。
  assert.equal(overlay.width, 1200);
  assert.equal(overlay.height, 1600);
  assert.equal(overlay.drawImageCalls.length, 1);
  const drawCall = overlay.drawImageCalls[0];
  assert.ok(drawCall);
  assert.equal(drawCall.length, 3);
  assert.equal(drawCall[0], source);
  assert.deepEqual(drawCall.slice(1), [0, 0]);

  assert.equal(overlay.style.position, "absolute");
  assert.equal(overlay.style.inset, "0");
  assert.equal(overlay.style.zIndex, "1");
  assert.equal(overlay.style.display, "block");
  // 覆盖层压在旧位图上，必须让滚轮和点击穿透到真正的页面。
  assert.equal(overlay.style.pointerEvents, "none");
  assert.equal(overlay.style.userSelect, "none");
  assert.equal(overlay.attributes["aria-hidden"], "true");
  assert.equal(overlay.style.width, "480px");
  assert.equal(overlay.style.height, "640px");

  hook.stageZoomOverlay(600, 800);
  assert.equal(viewport.children.length, 2);
  assert.equal(viewport.children[1], overlay);
  assert.equal(overlay.drawImageCalls.length, 1);
  assert.equal(overlay.style.width, "600px");
  assert.equal(overlay.style.height, "800px");
});

test("视口里还没有画布时不暂存，同一视口出现画布后立刻可用", () => {
  const viewport = createFakeViewport();
  const hook = renderPdfZoomHook();
  attachViewport(hook, viewport);

  // 负例：连查询目标都不存在，连元素都不该创建。
  const createdBefore = fakeDocument.createdTags.length;
  hook.stageZoomOverlay(100, 100);
  assert.equal(viewport.children.length, 0);
  assert.equal(fakeDocument.createdTags.length, createdBefore);

  // 合法基准：同一视口补上画布就能暂存。
  addPdfCanvas(viewport, { height: 800, width: 600 });
  hook.stageZoomOverlay(100, 100);
  assert.equal(viewport.children.length, 2);
});

test("源画布被隐藏时不复制位图，可见时同一结构可以复制", () => {
  // 合法基准：可见画布能正常产出覆盖层。
  const visibleViewport = createFakeViewport();
  const visibleHook = renderPdfZoomHook();
  addPdfCanvas(visibleViewport, { height: 800, width: 600 });
  attachViewport(visibleHook, visibleViewport);
  visibleHook.stageZoomOverlay(300, 400);
  assert.equal(visibleViewport.children.length, 2);

  // 负例：react-pdf 在旧画布卸载、新画布还没绘完时会藏起画布，此时复制出来的是空白。
  const hiddenViewport = createFakeViewport();
  const hiddenHook = renderPdfZoomHook();
  addPdfCanvas(hiddenViewport, { height: 800, width: 600, visibility: "hidden" });
  attachViewport(hiddenHook, hiddenViewport);
  hiddenHook.stageZoomOverlay(300, 400);
  assert.equal(hiddenViewport.children.length, 1);
});

test("源画布尺寸为 0 时不暂存：显示尺寸或位图宽高任一为 0 都算还没画好", () => {
  const cases: SourceCanvasOptions[] = [
    { height: 1600, offsetWidth: 0, width: 1200 },
    { height: 1600, offsetHeight: 0, width: 1200 },
    { height: 1600, width: 0 },
    { height: 0, width: 1200 },
  ];

  for (const options of cases) {
    const viewport = createFakeViewport();
    const hook = renderPdfZoomHook();
    addPdfCanvas(viewport, options);
    attachViewport(hook, viewport);
    hook.stageZoomOverlay(300, 400);
    assert.equal(viewport.children.length, 1, `尺寸 ${JSON.stringify(options)} 不该产出覆盖层`);
  }

  // 合法基准：同样结构把尺寸补齐就能暂存。
  const baselineViewport = createFakeViewport();
  const baselineHook = renderPdfZoomHook();
  addPdfCanvas(baselineViewport, {
    height: 1600,
    offsetHeight: 1600,
    offsetWidth: 1200,
    width: 1200,
  });
  attachViewport(baselineHook, baselineViewport);
  baselineHook.stageZoomOverlay(300, 400);
  assert.equal(baselineViewport.children.length, 2);
});

test("页面视口还没挂载时暂存是空操作，不创建任何元素", () => {
  const hook = renderPdfZoomHook();
  const createdBefore = fakeDocument.createdTags.length;

  hook.stageZoomOverlay(480, 640);

  assert.equal(fakeDocument.createdTags.length, createdBefore);
});

test("取不到 2d 上下文时不挂载画布，也不会把它记成覆盖层：下次调用重建", () => {
  const viewport = createFakeViewport();
  const hook = renderPdfZoomHook();
  addPdfCanvas(viewport, { height: 1600, width: 1200 });
  attachViewport(hook, viewport);

  fakeDocument.contextAvailable = false;
  const createdBefore = fakeDocument.createdTags.length;
  hook.stageZoomOverlay(480, 640);
  assert.equal(viewport.children.length, 1, "没画上位的画布不能挂进视口");
  assert.equal(fakeDocument.createdTags.length, createdBefore + 1);

  // 恢复上下文后必须重新造一个覆盖层，而不是去改那张从未挂载的画布。
  fakeDocument.contextAvailable = true;
  hook.stageZoomOverlay(480, 640);
  assert.equal(viewport.children.length, 2);
  assert.equal(fakeDocument.createdTags.length, createdBefore + 2);
  assert.equal(viewport.children[1]?.style.width, "480px");
});

test("清除覆盖层：移除已挂载画布并清空记录，可重复调用，再次暂存会重建", () => {
  const viewport = createFakeViewport();
  const hook = renderPdfZoomHook();
  addPdfCanvas(viewport, { height: 1600, width: 1200 });
  attachViewport(hook, viewport);
  hook.stageZoomOverlay(480, 640);

  const overlay = viewport.children[1];
  assert.ok(overlay);
  hook.clearZoomOverlay();
  assert.equal(overlay.removedCount, 1);
  assert.equal(viewport.children.length, 1);

  // 幂等：没有覆盖层时再清一次不能再碰到旧画布。
  hook.clearZoomOverlay();
  assert.equal(overlay.removedCount, 1);

  // 清掉之后是全新画布，不是把旧的那张塞回去。
  hook.stageZoomOverlay(480, 640);
  assert.equal(viewport.children.length, 2);
  assert.notEqual(viewport.children[1], overlay);
});

test("覆盖层归属 hook 实例而不是视口：换视口后只改尺寸，必须显式清除才会重建", () => {
  const firstViewport = createFakeViewport();
  const hook = renderPdfZoomHook();
  addPdfCanvas(firstViewport, { height: 1600, width: 1200 });
  attachViewport(hook, firstViewport);
  hook.stageZoomOverlay(480, 640);

  const overlay = firstViewport.children[1];
  assert.ok(overlay);

  // 换页 / 换文档后视口变了，但覆盖层不会自己跟过去。
  const secondViewport = createFakeViewport();
  addPdfCanvas(secondViewport, { height: 900, width: 700 });
  attachViewport(hook, secondViewport);
  hook.stageZoomOverlay(700, 900);

  assert.equal(secondViewport.children.length, 1, "覆盖层没有搬进新视口");
  assert.equal(firstViewport.children.length, 2, "旧视口里仍留着同一个覆盖层");
  assert.equal(firstViewport.children[1], overlay);
  assert.equal(overlay.style.width, "700px");
  assert.equal(overlay.style.height, "900px");

  // 显式清除之后才会在新视口重建。
  hook.clearZoomOverlay();
  hook.stageZoomOverlay(700, 900);
  assert.equal(firstViewport.children.length, 1);
  assert.equal(secondViewport.children.length, 2);
  assert.notEqual(secondViewport.children[1], overlay);
  assert.equal(secondViewport.children[1]?.width, 700);
  assert.equal(secondViewport.children[1]?.height, 900);
});
