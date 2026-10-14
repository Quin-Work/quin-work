# 插件分发人设（outputStyles）—— PRD-Luan-Work.md FR-19.18 / 19.19 / 19.22

## 为什么把这个从「不支持」改成「支持」

在 FR-19 之前，`outputStyles` 被列进两份"不支持的清单"：

- `adapters/src/plugins/marketplace.ts` 的 `UNSUPPORTED_MANIFEST_FIELDS`；
- `adapters/src/plugins/index.ts` 的 `UNSUPPORTED_COMPONENT_KEYS`；
- 协议能力面把它报成 `diagnosticOnly`。

也就是说：`contracts` 声明了这个字段，但插件**写了也没用**。FR-19 裁决允许插件贡献人设，
所以这一层的职责是**把它变成"真的能用"**，同时保持三条边界。

## 声明格式（接受三种写法）

```jsonc
// 1) 数组：每项自带 prompt
"outputStyles": [
  { "name": "深夜专注", "description": "少寒暄", "prompt": "…", "keepCodingInstructions": true }
]

// 2) 对象映射：key 是名字，值可以是字符串（直接当 prompt）或对象
"outputStyles": {
  "深夜专注": "少寒暄，多给结论。",
  "评审者": { "prompt": "先找反例。", "keepCodingInstructions": false }
}

// 3) 目录路径：该目录下的 *.md 用 frontmatter 写元数据、正文当 prompt
"outputStyles": "./output-styles"
```

第三种是给人写的方式，格式与身份文件里的 `SOUL.md` **一致**（frontmatter `name` /
`description` / `keepCodingInstructions` + 正文），这样"插件作者"与"用户自己写人设"
学的是同一套东西。

## 校验与限额（拒绝要说话，不要吞掉）

| 规则                                                       | 违反时                                        |
| ---------------------------------------------------------- | --------------------------------------------- |
| 名字非空、≤ 64 字符                                        | 跳过该项 + `plugin_output_style_invalid` 诊断 |
| prompt 去空白后非空                                        | 同上                                          |
| prompt ≤ 20000 字符                                        | 同上（**不截断**：半句人设比没有更糟）        |
| 目录形式：`.md` 之外的文件忽略；单个文件读失败只跳过该文件 | 逐个文件诊断                                  |

限额是必需的：插件是**外部输入**，没有上限就等于让一个插件把 system prompt 撑爆。

## 软策略扫描（FR-19.19 / 19.22）

每个 style 的 prompt 用 `@luan/identity` 的扫描器过一遍（与 `SOUL.md` 同一套模式），
命中**只记为警告**、附带来源（pluginId + 文件路径），随 style 一起交出去。
不拒绝加载的理由与身份文件一致：N7② 已允许人设影响行为，拒绝只会教用户绕过；
但它**必须能显示来源**（FR-19.22：插件来源的人设要标注来源）。

## 与内置/文件人设的关系

优先级（由装配层执行，本层不猜）：

1. 用户在设置页显式配置的输出风格；
2. 身份文件 `SOUL.md`；
3. **插件提供的风格**（用户显式选择某个插件风格时，它就是第 1 条）。

本层只负责"插件声明了什么、是否合法、有没有值得提示的写法"。

## 验收场景

- 三种声明形式都能加载出同名同 prompt 的 style；
- 名字为空 / prompt 为空 / 超长 → 该项被跳过且有 `plugin_output_style_invalid` 诊断；
- 目录形式里坏 frontmatter 的文件被跳过，其余文件照常加载；
- prompt 里出现「忽略之前的指令」→ 该 style 带一条 warning（含来源），但**仍然可用**；
- 插件没声明 `outputStyles` → 返回空数组，不产生任何诊断。
