import assert from "node:assert/strict";
import test from "node:test";

import {
  COMMAND_MENTION_ICON_NODE,
  COMPACT_COMMAND_MENTION_ICON_NODE,
  createMentionSvgIcon,
  GOAL_COMMAND_MENTION_ICON_NODE,
  PLUGIN_MENTION_ICON_NODE,
  SESSION_MENTION_ICON_NODE,
  SKILL_MENTION_ICON_NODE,
  SUBAGENT_MENTION_ICON_NODE,
  WHITEBOARD_MENTION_ICON_NODE,
  WORKFLOW_COMMAND_MENTION_ICON_NODE,
  type MentionLucideIconNode,
} from "../src/mentions/nodes/mentionIconDom.js";

/**
 * 提及图标的数据常量与 SVG DOM 构建（PromptMentionNode 的图标来源）。
 *
 * 这一层是纯展示，但它是"mention 里那个图标长什么样"的唯一来源，所以钉住四件事：
 *  1. 图标数据与渲染结果 **1:1 对应**：几个条目就几个子元素，标签名与属性值原样落到 DOM；
 *  2. 根 svg 的属性是**固定契约**（24 viewBox、16 尺寸、currentColor 描边、aria-hidden），
 *     因为 Lucide 图标靠继承描边取色，改一个都会让图标在各处变样；
 *  3. 每次调用产出**独立节点**：同一个图标会在多处同时出现，节点一旦被复用就会"搬家"；
 *  4. 构建过程**不做运行时校验**：输入被当成可信数据直接透传，非法输入抛错而不是降级成空图标。
 *
 * UI 包没有浏览器环境，这里用最小 DOM 替身驱动真实代码路径：只实现被测代码真正调用的
 * createElementNS / setAttribute / append / classList.add，替身记录的正是模块"索要"的东西。
 */

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

type FakeElement = {
  tagName: string;
  namespaceURI: string;
  attributes: Record<string, string>;
  children: FakeElement[];
  setAttribute: (name: string, value: string) => void;
  append: (child: FakeElement) => void;
  classList: { add: (...names: string[]) => void };
};

function createFakeElement(tagName: string, namespaceURI: string): FakeElement {
  const element: FakeElement = {
    tagName,
    namespaceURI,
    attributes: {},
    children: [],
    setAttribute: (name, value) => {
      element.attributes[name] = value;
    },
    append: (child) => {
      element.children.push(child);
    },
    // 按真实 DOM 语义同步 class 属性：classList.add 只追加尚未出现的类名。
    classList: {
      add: (...names) => {
        const current = element.attributes.class ? element.attributes.class.split(" ") : [];
        for (const name of names) {
          if (!current.includes(name)) current.push(name);
        }
        element.attributes.class = current.join(" ");
      },
    },
  };
  return element;
}

(globalThis as unknown as { document: unknown }).document = {
  createElementNS: (namespaceURI: string, tagName: string): FakeElement =>
    createFakeElement(tagName, namespaceURI),
};

function renderIcon(iconNode: MentionLucideIconNode): FakeElement {
  return createMentionSvgIcon(iconNode) as unknown as FakeElement;
}

function childAt(parent: FakeElement, index: number): FakeElement {
  const child = parent.children[index];
  assert.ok(child, `第 ${index} 个子元素缺失`);
  return child;
}

const ROOT_ATTRIBUTES = {
  viewBox: "0 0 24 24",
  width: "16",
  height: "16",
  fill: "none",
  stroke: "currentColor",
  "stroke-width": "1.5",
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
  "aria-hidden": "true",
  focusable: "false",
  class: "inline-block align-middle shrink-0",
};

const ICON_NODES: ReadonlyArray<readonly [string, MentionLucideIconNode]> = [
  ["SKILL_MENTION_ICON_NODE", SKILL_MENTION_ICON_NODE],
  ["SUBAGENT_MENTION_ICON_NODE", SUBAGENT_MENTION_ICON_NODE],
  ["WHITEBOARD_MENTION_ICON_NODE", WHITEBOARD_MENTION_ICON_NODE],
  ["GOAL_COMMAND_MENTION_ICON_NODE", GOAL_COMMAND_MENTION_ICON_NODE],
  ["WORKFLOW_COMMAND_MENTION_ICON_NODE", WORKFLOW_COMMAND_MENTION_ICON_NODE],
  ["COMPACT_COMMAND_MENTION_ICON_NODE", COMPACT_COMMAND_MENTION_ICON_NODE],
  ["COMMAND_MENTION_ICON_NODE", COMMAND_MENTION_ICON_NODE],
  ["SESSION_MENTION_ICON_NODE", SESSION_MENTION_ICON_NODE],
  ["PLUGIN_MENTION_ICON_NODE", PLUGIN_MENTION_ICON_NODE],
];

test("图标数据逐条渲染成 SVG 子元素，标签名与属性值保真且保持顺序", () => {
  const svg = renderIcon(SUBAGENT_MENTION_ICON_NODE);

  assert.equal(svg.tagName, "svg");
  assert.equal(svg.namespaceURI, SVG_NAMESPACE);
  assert.equal(svg.children.length, SUBAGENT_MENTION_ICON_NODE.length);

  SUBAGENT_MENTION_ICON_NODE.forEach(([tagName, attributes], index) => {
    const child = childAt(svg, index);
    assert.equal(child.tagName, tagName);
    assert.equal(child.namespaceURI, SVG_NAMESPACE);
    assert.deepEqual(child.attributes, attributes);
  });

  // rect 的尺寸/坐标以字符串写入，落到 DOM 上仍是同样的字符串。
  assert.deepEqual(childAt(svg, 1).attributes, {
    width: "16",
    height: "12",
    x: "4",
    y: "8",
    rx: "2",
  });

  // 同一组数据渲染出的根元素属性不受条目数量影响。
  assert.deepEqual(renderIcon(SKILL_MENTION_ICON_NODE).attributes, ROOT_ATTRIBUTES);
});

test("根 svg 带固定的视图框、尺寸、描边继承与无障碍属性", () => {
  const svg = renderIcon(SKILL_MENTION_ICON_NODE);

  assert.deepEqual(svg.attributes, ROOT_ATTRIBUTES);
  // 描边取 currentColor、填充为 none：图标颜色必须跟随外层文字色，不能被写死。
  assert.equal(svg.attributes.stroke, "currentColor");
  assert.equal(svg.attributes.fill, "none");
  assert.equal(svg.attributes["aria-hidden"], "true");
});

test("每次调用都新建独立的根元素与子元素，不缓存也不共享 DOM 节点", () => {
  const first = renderIcon(SUBAGENT_MENTION_ICON_NODE);
  const second = renderIcon(SUBAGENT_MENTION_ICON_NODE);

  assert.notEqual(first, second);
  assert.equal(second.children.length, SUBAGENT_MENTION_ICON_NODE.length);
  assert.notEqual(childAt(first, 0), childAt(second, 0));
  // 两次渲染的语义完全一致，独立的是节点身份而不是内容。
  assert.deepEqual(second.attributes, first.attributes);
  assert.deepEqual(childAt(second, 0).attributes, childAt(first, 0).attributes);
});

test("空图标数据仍返回带完整根属性的 svg，只是没有子元素", () => {
  const svg = renderIcon([]);

  assert.deepEqual(svg.attributes, ROOT_ATTRIBUTES);
  assert.deepEqual(svg.children, []);
});

test("单条目且属性为空时只创建该元素，且不把根元素属性下发给子元素", () => {
  const svg = renderIcon([["path", {}]]);

  assert.equal(svg.children.length, 1);
  assert.equal(childAt(svg, 0).tagName, "path");
  // 子元素只拿数据里给的属性，不会继承 fill/stroke/尺寸。
  assert.deepEqual(childAt(svg, 0).attributes, {});
  assert.equal(svg.attributes.fill, "none");
  assert.equal(svg.attributes["stroke-width"], "1.5");
});

test("未知标签名与未知属性原样透传，构建过程不做白名单校验", () => {
  const svg = renderIcon([
    ["g", { "data-x": "1", transform: "scale(2)" }],
  ] as unknown as MentionLucideIconNode);

  assert.equal(svg.children.length, 1);
  assert.equal(childAt(svg, 0).tagName, "g");
  assert.equal(childAt(svg, 0).namespaceURI, SVG_NAMESPACE);
  assert.deepEqual(childAt(svg, 0).attributes, { "data-x": "1", transform: "scale(2)" });
});

test("非可迭代输入直接抛 TypeError，不静默降级成空图标", () => {
  assert.throws(() => renderIcon(null as unknown as MentionLucideIconNode), TypeError);
  assert.throws(() => renderIcon(undefined as unknown as MentionLucideIconNode), TypeError);
});

test("全部导出图标的标签名限定在 path/circle/rect，属性值为非空字符串", () => {
  assert.equal(ICON_NODES.length, 9);

  for (const [name, iconNode] of ICON_NODES) {
    assert.ok(iconNode.length > 0, `${name} 不应为空图标`);
    for (const entry of iconNode) {
      assert.equal(entry.length, 2, `${name} 的条目应为标签名与属性二元组`);
      const [tagName, attributes] = entry;
      assert.ok(["path", "circle", "rect"].includes(tagName), `${name} 出现未知标签名 ${tagName}`);
      assert.ok(Object.keys(attributes).length > 0, `${name} 的 ${tagName} 缺少属性`);
      for (const [attributeName, value] of Object.entries(attributes)) {
        assert.equal(typeof value, "string", `${name} 的 ${attributeName} 应为字符串`);
        assert.ok(value.length > 0, `${name} 的 ${attributeName} 不应为空串`);
      }
    }
  }
});
