# Quin Work 桌面宠物 · Codex v2 图集重构设计规格

- 日期：2026-11-03
- 状态：已实现（2026-11-04），细节见 §实现状态
- 上游契约：Codex V2 Pet Contract（`spriteVersionNumber: 2`）
- 素材来源：由用户使用图像模型产出，本仓库提供交付规范、校验脚本与接入代码
- 取代关系：本规格取代 `2026-10-18-desktop-pet-design.md` 中「素材基准、渲染、热区」部分；窗口、气泡、任务链路、设置项等架构沿用该文档
- 平台：Windows / macOS / Linux

## 实现状态

截至 2026-11-04，本规格描述的能力已全部落地（P0–P4 完成）。本节以代码为准，汇总完成度、与初版设计的偏离和已知缺口；后文各节已按实际实现修订。

### 完成度汇总

| 模块 | 状态 | 落地位置 |
| --- | --- | --- |
| 图集与素材 | 完成 | 主图集 PNG `1536×2496`（8×12），源图 `assets/desktop-pet/source/kimi/atlas-source.png`；产物 `packages/desktop/src/renderer/public/desktop-pet/atlas/` |
| Codex 派生包 | 已构建、未安装 | `atlas/codex/`（`spritesheet.png` 1536×2288 + `pet.json`，`spriteVersionNumber: 2`）；尚未安装到 `~/.codex/pets/` |
| 构建工具链 | 完成 | `scripts/pet_atlas_spec.py`、`placeholder_pet_atlas.py`、`verify_pet_atlas.py`、`build_pet_atlas.py`；输出 `spritesheet.png` / `pet.json` / `quin-pet.json` / `atlas-hitboxes.json` / `contact-sheet.png` |
| 渲染 | 完成 | `PetAtlasPlayer.tsx` + `petAtlas.ts`：CSS `background-position` 切帧、`requestAnimationFrame` 帧调度，无 canvas / `ImageDecoder` |
| 状态映射 | 完成 | `packages/shared/src/desktop-pet-atlas.ts` 契约 + `usePetStateMachine.ts` 序列状态机 |
| 视线 | 完成（仅 `idle`） | 16ms 轮询、30/800 源像素阈值、行 9/10 共 16 档 |
| 几何与热区 | 完成 | `desktopPetGeometry.ts` / `desktopPetHitTest.ts`：16ms 轮询、6px 外扩、按行热区并集 `setShape` |
| 右键菜单 | 完成 | 6 项三组；常驻可见窗口 + `setOpacity` / `setIgnoreMouseEvents` 显隐 |
| 任务气泡 | 完成 | 拖拽 40ms 跟随、`tail: left/right/none`、1.5s 完成态、5s 多任务轮播、主题变量 |
| 生命周期 | 完成（长周期未长期实测） | 系统级空闲 16ms 判定；10 分钟走动（真实平移）、60 分钟睡眠（row 11 + DOM zzz） |
| 置顶与主题 | 完成 | 三窗口 `setAlwaysOnTop(true, "screen-saver")` + `moveTop()` + 3s 重申；`theme-tokens.css` 的 `@theme static` |
| 测试 | 单测完成 | Python 图集构建/校验、shared 契约、主进程桌宠几何/热区/空闲/视线/菜单相关纯函数均有单测；未新增桌宠 e2e |

### 与初版设计的偏离

1. **几何公式**：实际 `petScale = clamp((0.62 × 工作区高度 / 1240) × 倍率, 0.42 × 倍率, 1.2)`，`petSize = round(208 × petScale)`，窗口边长 `= round(petSize × 1.6)`。初版的 `displayW = round(192 × scale)`、`scale = clamp(0.9 × 屏幕高 / 1240, 0.6, 0.83)`、窗口 `= displayW / 0.625` 未采用；上界必须为 1.2，否则 1440p 下 4/3 倍会被截断。
2. **用户可调大小**：新增 `desktopPetScale`（2/3–4/3，默认 1）与设置页滑块（50%–100%，默认 75%，`倍率 = 百分比 / 75`）。初版为固定尺寸，无此设置项。
3. **轮询频率**：热区轮询由 50ms 改为 16ms，并复用同一轮询做系统级空闲判定与视线换算；键盘输入用 `powerMonitor.getSystemIdleTime() < 1` 兜底。
4. **视线判定**：死区由「角度偏移 < 15°」改为 **30 源像素半径**；新增 **800 源像素最大跟随距离**，死区与超距均回落 `idle`；屏幕偏移先除以 `petScale` 换算回源像素。
5. **窗口裁剪**：`setShape` 按**当前行所有帧热区的并集 + 6px 外扩**裁剪，只在行变化时更新；macOS 跳过 `setShape`，Wayland 直接停用桌宠。初版只写「按当前行热区包络」。
6. **菜单显隐**：菜单窗口常驻可见，用 `setOpacity(0/1)` + `setIgnoreMouseEvents` 控制显隐，**从不 hide/show**；打开时调用 `show()` 只为在 Windows 前台锁下获取焦点。Linux 不支持透明度时退化为屏幕外停靠。
7. **菜单关闭**：新增「左键点宠物」也关闭菜单（走 `DismissMenu` 通道），与菜单项点击、Esc、点击外部并列。
8. **气泡跟随节流**：拖拽时按 40ms 节流重定位（渲染层拖拽本身用 rAF），初版建议 30–60ms。
9. **空闲与走动**：系统级空闲由主进程 16ms 光标位移（>2px）判定，不再依赖宠物窗口内点击；走动为窗口真实平移（33ms ≈ 30fps，速度 `cellWidth × 0.9 /s`），按可见包络在工作区内钳制，触边反向并切换行走行。
10. **唤醒与引导**：唤醒 `waving` 后按 `waiting > failed > task > idle` 接续；引导 `jumping → waving` **整段播完**（约 1.54s）才落盘 `introCompleted`，中途退出下次仍完整重播。
11. **点击宠物**：不播放 `waving`（`waving` 只用于引导与睡眠唤醒）；点击仅上报系统活动、终止走动或触发睡眠唤醒。
12. **任务完成动画**：`jumping` 只播**一次**（初版写「×2」）；任务开始时播一轮 `review`，任务结束时再播一轮 `review` 收尾，然后才 `jumping`。
13. **状态映射定义**：`shared` 的 `resolvePetLifecycle` 只是契约定义与单测对象，运行时由渲染层 `createPetStateMachine` 的显式序列驱动；两者优先级不完全等价（如 shared 中 `running` 高于 `failed`，运行时流程中 `failed` 先于 `running` 接续）。
14. **素材路径与交付模式**：仓库实际交付为模式 A 整图，位于 `assets/desktop-pet/source/kimi/atlas-source.png`（同目录另有 `rows/`、`tools/` 等中间产物）；初版示例路径为 `assets/desktop-pet/source/atlas-source.png`。
15. **运行时元数据**：主进程只读取 `@quin/shared` 内置常量与 `atlas-hitboxes.json`；`pet.json` / `quin-pet.json` 是构建与分发产物，运行时**不解析**，缺失或非法都不影响动画。
16. **气泡与主窗口联动**：保留 500ms 轮询兜底（并非纯事件驱动），并在任务状态、菜单、显隐等事件处即时刷新。
17. **置顶与主题**：三窗口统一 `setAlwaysOnTop(true, "screen-saver")` + `moveTop()` + 每 3s 重申；主题变量来自 `packages/ui/src/theme-tokens.css` 的 `@theme static`，皮肤 class 挂在 `<html>`。初版未定义这两项。
18. **走动开关**：`desktopPetWalkEnabled` 默认 `true`，初版 §14 的开放问题已按建议落地。

### 已知缺口

1. **跨平台未验证**：macOS / Linux 均未真机跑过；代码保留了 `setShape` 跳过 macOS、Wayland 直接停用等平台分支。
2. **未提供 @2x 图集**：2x 屏上是插值放大。
3. **Codex 宠物包未安装**：`atlas/codex/` 可构建，但未安装到 `~/.codex/pets/`。
4. **菜单键盘可达性**：缺方向键导航 / roving focus；多主窗口时固定取 `[0]`。
5. **长周期行为未充分验证**：10 分钟走动、60 分钟睡眠只在临时缩短阈值的情况下验证过。
6. **真实审批与报错场景未人工验收**：`waiting` / `failed` 在真实审批与报错下的表现尚未人工验收。

## 1. 背景与目标

现有桌宠使用 11 个独立 240×240 WebP 逐帧动画 + 10 份手写逐帧热区 JSON，形象为珊瑚橙福袋「小囊」。本次重构：

1. 形象整体替换为**奶白毛绒机甲机器人**（详见 §4.4），不保留旧皮肤。
2. 动画资源改为**单张精灵图集（spritesheet）**，行序遵循 Codex v2 原生契约。
3. 除契约 11 行外，**扩展第 12 行 `sleeping`** 供 Quin 自用；对外仍可派生完全合规的 Codex 宠物包。
4. 右键菜单保留并补齐，任务气泡在跟随、指示、状态联动上优化。

### 1.1 目标

- 图集严格 8 列网格、单元格 192×208、锚点逐格对齐。
- 渲染层从「WebP 动图逐帧解码」改为「静态图集切帧」，删除对 WebCodecs 的依赖。
- 热区从手写 JSON 改为构建期自动生成。
- 主进程/渲染层状态映射收敛到 shared 契约（`resolvePetLifecycle` 等纯函数）与渲染层序列状态机，消除 `baseMode` 语义漂移。实际运行路径由 `createPetStateMachine` 驱动，shared 提供契约定义与单测基准（见 §6.3）。
- 新增 16 方向视线跟随（v2 能力）。

### 1.2 非目标

- 不改任务执行语义、不新增遥测。
- 不做养成、喂食、语音等扩展玩法。
- 不做在线皮肤市场；本次不保留旧形象皮肤。

## 2. 关键决策

| 决策项 | 结论 | 理由 |
| --- | --- | --- |
| 图集契约 | Codex v2（1536×2288、8×11、192×208） | 用户已确认；v1 在契约中明确「仅作中间产物」 |
| 动作行序 | Codex 原生行序 | 保证 `pet.json` 可被 codex-pet 真正加载 |
| 资源架构 | 方案 C：12 行主图集 + 派生 11 行合规包 | 睡眠需要独立动作；Codex 按固定网格拒收非 2288 高图，故派生 |
| 旧动画资源 | 全部下线 | 形象整体替换，双形象会造成跳变；开箱/睡眠改由编排实现 |
| 素材生产 | 用户出图，仓库出规范与工具 | 本环境无图像生成能力 |
| 渲染方式 | CSS `background-position` 切帧 | 单张静态图无 WebP 动图合成残影问题，代码量与 GPU 成本更低 |
| 热区 | 构建期从 alpha 自动生成矩形包络 | 现有 10 份手写 JSON 与动画帧数需人工同步，是已知痛点 |
| 高 DPI | 1x 图集 + 按工作区高度与用户倍率计算显示尺寸 | 契约单元格 192×208 物理像素；显示尺寸由 `resolvePetLayout` 按工作区高度和 `desktopPetScale` 计算，@2x 仍为开放项 |

## 3. 图集契约

### 3.1 主图集（Quin 自用）

- 尺寸：**1536 × 2496**
- 网格：**8 列 × 12 行**，单元格 **192 × 208**，无间距、无分隔线
- 格式：PNG-32，sRGB，整图 alpha 通道。契约允许 PNG 或 WebP；选 PNG 可复用 Python + Pillow 工具链（`scripts/pet_atlas_spec.py` / `build_pet_atlas.py`），不引入 WebP 编码依赖。
- 未使用单元格必须**完全透明**（alpha 全 0）

### 3.2 行定义（0-based，顺序不可变）

| 行 | 状态 | 帧数 | 单帧时长 | 末帧 | 循环 | 归属 |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | `idle` | 6 | 280 / 110 / 110 / 140 / 140 ms | 320 | 是 | 契约 |
| 1 | `running-right` | 8 | 120 ms | 220 | 是 | 契约 |
| 2 | `running-left` | 8 | 120 ms | 220 | 是 | 契约 |
| 3 | `waving` | 4 | 140 ms | 280 | 否 | 契约 |
| 4 | `jumping` | 5 | 140 ms | 280 | 否 | 契约 |
| 5 | `failed` | 8 | 140 ms | 240 | 否 | 契约 |
| 6 | `waiting` | 6 | 150 ms | 260 | 是 | 契约 |
| 7 | `running` | 6 | 120 ms | 220 | 是 | 契约 |
| 8 | `review` | 6 | 150 ms | 280 | 是 | 契约 |
| 9 | 视线 000°–157.5° | 8 | — | — | 静态 | 契约 |
| 10 | 视线 180°–337.5° | 8 | — | — | 静态 | 契约 |
| 11 | `sleeping` | 8 | 300 ms | 420 | 是 | **Quin 扩展** |

视线角度与列对应：行 9 依次为 000 / 022.5 / 045 / 067.5 / 090 / 112.5 / 135 / 157.5 度；行 10 依次为 180 / 202.5 / 225 / 247.5 / 270 / 292.5 / 315 / 337.5 度。**000° 为正上方（12 点方向）**，不是正前方。正前方属于死区，回落到 `idle`。

视线行不自动播放：没有帧计时，当前列完全由光标角度决定，切换角度时直接跳格。

### 3.3 Codex 合规派生包

契约校验要求尺寸严格为 1536×2288，12 行图会被拒收。因此构建脚本从主图集裁出前 11 行生成：

```text
pets/quin/
├── pet.json
└── spritesheet.png         # 1536×2288，从 1536×2496 裁剪
```

```json
{
  "id": "quin",
  "displayName": "Quin",
  "description": "A plush mecha companion for Quin Work.",
  "spriteVersionNumber": 2,
  "spritesheetPath": "spritesheet.png"
}
```

`pet.json` 不放 Quin 专有字段，保证与 Codex 完全互通；Quin 自用的帧时长、睡眠策略、热区由 `quin-pet.json`（可选）与内置常量提供。

实际产物位于 `packages/desktop/src/renderer/public/desktop-pet/atlas/codex/`（`pet.json` + 1536×2288 的 `spritesheet.png`），由 `build_pet_atlas.py` 生成。该目录目前只完成构建，尚未安装到 `~/.codex/pets/`（见 §实现状态「已知缺口」）。

## 4. 素材交付规范

> 本节是给图像模型/美术的生产契约，也是自动校验脚本的判定依据。

### 4.1 交付文件

| 项 | 要求 |
| --- | --- |
| 文件名 | `atlas-source.png`（可选 `atlas-source@2x.png`，见 §4.6） |
| 放置路径 | 交付规范接受 `assets/desktop-pet/source/atlas-source.png`；本仓库实际采用 `assets/desktop-pet/source/kimi/atlas-source.png` |
| 格式 | PNG-32，非交错，sRGB，**不要**带背景层、辅助线、参考层 |
| 尺寸 | **严格 1536 × 2496 像素**（@2x 为 3072 × 4992） |
| 体积 | 单张 ≤ 40 MB |

不接受：JPG、带白底的 PNG、带蒙版的 PSD、被聊天软件压缩过的转发图。

#### 4.1.1 三种交付模式（脚本均支持）

图像模型一次性产出 96 格且完全一致很难，因此支持以下任意一种，`build_pet_atlas.py` 会统一拼装：

| 模式 | 交付物 | 适用 |
| --- | --- | --- |
| A 整图 | 单张 `atlas-source.png`（1536×2496） | 模型网格控制强 |
| B 逐行（推荐） | `rows/row-00.png` … `rows/row-11.png`，每张 **1536×208**，按 3.2 节帧数占用左侧 N 格，右侧留透明 | 一致性与构图最易控 |
| C 逐格 | `cells/row-00-col-00.png` …，每张 **192×208** | 需要逐帧微调 |

模式 B/C 由脚本按行列拼回整图后再做 §5 全部校验；拼装后若锚点不合格，报告会定位到具体 `row/col`。本仓库的最终交付为模式 A（单张 `atlas-source.png`）。

### 4.2 网格与单元格

- 8 列 × 12 行，单元格 192×208，从左上角 (0,0) 开始，**无间距、无描边、无投影分隔**。
- 每格背景 alpha 必须为 0；任何格内出现底色、渐变、光晕、接触阴影、地面投影都判不合格。
- 角色允许超出格子视觉重心，但**不得触碰单元格边界**：四边各留 ≥ 6 px 全透明。

### 4.3 锚点与安全区（最关键）

以单元格左上角为原点 (0,0)：

| 约束 | 数值 | 说明 |
| --- | --- | --- |
| 水平中心 | x = 96 | 角色质心，允许 ±2 px |
| 脚底基线 | y = 190 | 站立姿态双足最低点，允许 ±2 px |
| 站立主体高度 | 168 ± 5 px | 头顶约 y = 22 |
| 安全区 | x ∈ [16, 176]，y ∈ [8, 192] | 任何帧的角色像素必须落在其中 |
| 外框留白 | 四边 ≥ 6 px | 防止拉伸/描边裁切 |

所有 96 个单元格共用同一锚点。**不允许**让角色因动作幅度整体位移——挥手只动手臂，跳跃只动身体高度，头身中心不横向漂移。

### 4.4 角色设定（逐格复现）

- Q 版毛绒机甲机器人，chibi 矮胖比例，头部约占整体高度 45%。
- 圆润大头，正面是**弧形透明面罩**，面罩内一对亮晶晶的黑圆大眼睛（有高光点）。
- 表面覆盖细腻**奶白色短毛绒**；机甲骨架/关节走线为**雾灰蓝色**（低饱和）。
- 胸口居中一枚**珊瑚橙圆形能量指示灯**（品牌色）。
- 短小毛绒四肢，圆润手足，无机甲锐角。
- 材质：3D 毛绒潮玩渲染，C4D Octane 质感，柔和均匀影棚光，干净极简。
- 全身无文字、无商标、无吊牌。

### 4.5 逐行动作要求

| 行 | 画面要求 |
| --- | --- |
| 0 `idle` | 自然站立，轻微呼吸起伏，眼神看正前方；6 帧构成一个完整呼吸循环 |
| 1 `running-right` | 角色朝屏幕右侧迈步：腿部与手臂方向变化，**躯干、面罩与胸口灯始终正对镜头**（不得整体侧转） |
| 2 `running-left` | 行 1 的镜像步态；同样保持躯干、面罩与胸口灯正对镜头 |
| 3 `waving` | 一只前爪抬起挥动，另一只自然下垂；身体保持直立正对镜头，不侧倾（侧倾会让质心偏移，破坏 ±2px 锚点） |
| 4 `jumping` | 双脚离地，身体轻轻弹起，表情开心，能量灯高亮；5 帧覆盖起跳-最高点-落地 |
| 5 `failed` | 能量灯变暗，面罩内的眼睛下垂呈委屈状（角色无嘴，**不画嘴部**），身体微微垮下 |
| 6 `waiting` | 站立等待，头部微抬看向观众，能量灯缓慢呼吸闪烁，一只手抬到胸前——**表示在等你确认** |
| 7 `running` | 工作中：低头专注、双手在胸前做操作状（不出现键盘/屏幕等道具），能量灯稳定亮起 |
| 8 `review` | **双手捧一块小型平板查看**，头微低专注看屏幕，表情认真；平板尺寸约角色手掌宽，不遮脸、不落地 |
| 9–10 视线 | 身体、四肢、能量灯与行 0 第 1 帧**逐像素一致**；仅瞳孔与高光位置随角度移动 |
| 11 `sleeping` | 闭眼（面罩内眼睛变为两条弧线），身体微蜷、头微低，能量灯极暗、呈呼吸式明暗；8 帧一个缓慢呼吸循环 |

`review` 与 `thinking` 共用行 8：思考语义由「捧平板查看」表达，不额外增加行；`success` 由行 4 `jumping` + 能量灯高亮表达；`fail` 即行 5。

### 4.6 一致性与高 DPI

- 96 格的角色大小、造型、材质、配色必须一致：主体包围盒高度偏差 ≤ 3%，材质 RGB 均值偏差 ΔE ≤ 2。
- 视线行（9/10）与 `idle` 首帧的身体区域像素差必须为 0，仅允许头部面罩内瞳孔区域变化——校验脚本会逐像素比对。
- 默认交付 1x 图集。运行时显示尺寸由工作区高度与用户倍率计算（无固定 160 CSS px 上限），2x 屏采用双线性插值。
- 若验收时认为高 DPI 下偏糊，可追加 `atlas-source@2x.png`（3072×4992，同网格同锚点），脚本降采样出 1x 契约图，Quin 优先加载 @2x。当前仓库**未提供** @2x 交付物，2x 屏仍为插值放大。

### 4.7 禁止项（判定为不合格）

角色错位、脸部崩坏、肢体畸形、多手多脚、画风突变、角色大小不一致、裁切不全、跨格溢出、单元格阴影/接触阴影、背景渐变或纯色底、文字、水印、编号、辅助线、平板过大遮挡脸部、单手拿平板、`review` 无平板、视线行身体变形。

## 5. 工具链

新增 `scripts/` 下的 Python 工具（依赖 Pillow）：

| 脚本 | 作用 | 失败即退出非 0 |
| --- | --- | --- |
| `pet_atlas_spec.py` | 契约常量（单元格、行列、每行帧数与时长），所有脚本共用 | — |
| `placeholder_pet_atlas.py` | 生成占位图集，供图集未就绪时开发渲染层 | 是 |
| `verify_pet_atlas.py` | 尺寸/网格/透明/安全区/锚点/一致性/边缘毛边校验，输出 JSON 报告 | 是 |
| `build_pet_atlas.py` | 通过校验后：拼装 B/C 模式、裁剪 1536×2288 派生包、生成 `pet.json`、`quin-pet.json`、`atlas-hitboxes.json`、contact sheet | 是 |

热区产物格式（实际 `atlas-hitboxes.json`，键为 `行-列`）：

```json
{
  "cellWidth": 192,
  "cellHeight": 208,
  "cells": {
    "0-0": [35, 25, 157, 189],
    "0-1": [35, 26, 156, 189]
  }
}
```

坐标为单元格内像素（`[左, 上, 右, 下]`）；主进程按当前行与帧号查该单元格矩形，并按行取并集做窗口裁剪。

## 6. 渲染架构

### 6.1 文件组织

```text
packages/shared/src/desktop-pet-atlas.ts       行定义、帧数、时长、视线角度、状态契约
packages/shared/src/desktopPetScale.ts         用户倍率与设置页百分比映射
packages/desktop/src/renderer/public/desktop-pet/atlas/
  spritesheet.png                               1536×2496（Quin）
  pet.json                                      Codex 契约
  quin-pet.json                                 Quin 扩展：行定义、帧时长、睡眠策略（构建产物）
  atlas-hitboxes.json                           构建期生成
  contact-sheet.png                             构建期生成
  codex/                                        Codex 派生包（1536×2288，未安装）
packages/desktop/src/renderer/src/desktop-pet/
  PetAtlasPlayer.tsx                            切帧播放器
  PetStage.tsx                                  舞台：状态机、拖拽、视线、zzz 提示接线
  petAtlas.ts                                   查表、帧计时与背景定位
  usePetStateMachine.ts                         intro / 任务 / 走动 / 睡眠序列状态机（含 reducer）
  useLookDirection.ts                           16 方向视线订阅
  usePetDrag.ts                                 拖拽与右键
  petAnimations.ts                              已删除
packages/desktop/src/main/desktopPet/           几何、热区、空闲、平移、菜单、气泡等主进程模块
```

### 6.2 PetAtlasPlayer

- 单 `<div>` + `background-image`；`background-size` 与 `background-position` 按 `displayWidth / 192` 的比例以像素计算（图集整体等比缩放），不使用百分比写法。
- 帧推进使用 `requestAnimationFrame`，按逐帧时长表累加求当前帧（`frameIndexAt`），循环行取模、非循环行停在末帧、静态视线行不自动播放；`prefers-reduced-motion` 下固定停在每行首帧。
- 组件挂载时用 `Image()` 预加载一次图集，失败立即调用现有 `assetError()`，本次会话停用（沿用现有降级）。
- 切换行时在 effect 内重置计时与帧索引，避免沿用上一行的 phase 造成跳帧；单张静态图无异步解码，不存在旧的 `playToken` 加载竞态。
- 帧/列变化通过 `onFrameChange` 上报主进程，用于按「行+列」查热区。

### 6.3 状态映射（契约与运行时序列）

| Quin 事实 | 状态行 | 行为 |
| --- | --- | --- |
| 无任务、无交互 | 0 `idle` | 可叠加视线 |
| `attentionCount > 0` | 6 `waiting` | 循环，气泡弹出；优先级最高 |
| `runningCount > 0` 且非刚起步 | 7 `running` | 循环 |
| 任务开始边沿（运行中 0→1） | 8 `review` | 播一轮（约 1.03 s）后转 `running` |
| 任务结束（运行中 →0） | 7 `running` → 8 `review` | 先等满当前 `running` 周期，再播一轮 `review` 收尾 |
| `completionToken` 递增 | 4 `jumping` | 播**一次**，回 `idle` |
| 错误边沿（`errorToken` 递增） | 5 `failed` | 播一次，再按 waiting / running / jumping / idle 接续 |
| 睡眠唤醒 | 3 `waving` | 播一轮后按 `waiting > failed > task > idle` 接续 |
| 引导（首次启用） | 4 `jumping` → 3 `waving` | 整段播完落盘 `introCompleted`，回 `idle` |
| 无任务空闲 10 分钟 | 1/2 `running-left/right` | 走动 10 秒（窗口真实平移） |
| 无操作 60 分钟 | 11 `sleeping` | 循环，任意交互唤醒 |
| 点击宠物 | — | 不播放 `waving`；仅上报活动、终止走动或触发睡眠唤醒 |

优先级（高 → 低）：`waiting` > `failed` > `running` > `review` > `waving` > `walking` > `sleeping` > `idle`。高优先级状态可打断低优先级；`sleeping` 仅在没有任务、没有交互时可达。

shared 的 `resolvePetLifecycle(facts)` 把上述契约收敛为一个纯函数，供单测固定优先级；运行时实际由渲染层 `createPetStateMachine` 的显式序列（intro / task / waiting / failed / sleep，含 generation 互斥）驱动，两者在边沿处理上保持一致，但 `resolvePetLifecycle` 本身不在运行路径中调用。

现有任务桥只能提供 `running / attention / error / completed` 四个状态（`useDesktopPetTaskBridge.ts`），拿不到模型推理阶段，因此 `review` 不用于表达「思考中」，而是在任务开始与结束各播放一轮，语义为「先读一遍需求 / 收尾再看一眼」。

### 6.4 视线跟随

- 主进程复用 16ms 热区轮询读取 `screen.getCursorScreenPoint()`，换算为宠物单元格中心到光标的偏移；屏幕偏移先除以 `petScale` 换算回源像素，再做阈值判断。
- 角度量化为 22.5° 一档，共 16 档；**死区为 30 源像素半径**，距离不大于 30 时回落 `idle`（返回 null）。另设 **800 源像素最大跟随距离**，超出后同样回落 `idle`，避免宠物长时间死盯屏幕另一头而失去 idle 呼吸感。
- 仅 `idle` 行启用视线：视线行（9/10）的身体与 `idle` 首帧逐像素一致，若在 `waiting` / `sleeping` 期间也启用，鼠标一动姿态就会从「等审批 / 睡眠」跳回 `idle` 站姿，与状态语义冲突。动作行播放期间同样锁定。
- 视线切换不重置当前行帧计时，只改变列索引；档位未变化时不重复下发 IPC。

### 6.5 窗口几何

- `petScale = clamp((0.62 × 工作区高度 / 1240) × 倍率, 0.42 × 倍率, 1.2)`；`倍率` 来自 `desktopPetScale`（2/3–4/3，默认 1）。上界必须是 1.2，否则 1440p 下 4/3 倍会被截断。
- 单元格显示尺寸：`petSize = round(208 × petScale)`（高度）、`cellWidth = round(192 × petScale)`；1080p（工作区约 1040）默认倍率下 `petSize ≈ 108`、`cellWidth ≈ 100`。
- 窗口为正方形，边长 `= round(petSize × 1.6)`（宠物占窗口 62.5%），四周透明留白用于拖拽与气泡锚定；单元格在正方形内水平居中（`cellOffsetX`）。
- 设置页滑块显示 50%–100%，默认 75%，线性映射 `倍率 = 百分比 / 75`（50% → 2/3，75% → 1.0，100% → 4/3）；拖动经防抖后写入 `desktopPetScale`，主进程再用尾随节流合并重排。
- `setShape` 按当前行所有帧热区的并集（含 6px 外扩）裁剪，只在行变化时更新；macOS 跳过 `setShape`，Wayland 直接停用桌宠。

## 7. 热区

- 数据源：`atlas-hitboxes.json`（构建期由 alpha 生成，键为 `行-列`），不再手写。
- 主进程以 **16ms（约 60fps）** 轮询，按「当前行 + 帧号」取该单元格矩形，并在 alpha 包络基础上**外扩 6px**；窗口裁剪与点击判定共用同一 `expandHitRect`，避免「看得到却点不到 / 点得到却被裁掉」。
- 窗口形状按**当前行所有帧热区的并集**计算，只在行变化时更新 `setShape`；同一行内换列不重复重排。macOS 跳过 `setShape`；Wayland 下透明窗口与逐像素穿透不可靠，直接停用桌宠。
- 热区缺失 / 该行无数据时回退到可见包络 `[16, 8, 176, 194]`，不影响可用性。
- 保持 `setIgnoreMouseEvents(true, { forward: true })` 的穿透语义；拖拽期间强制不穿透。
- 同一条 16ms 轮询还复用于系统级空闲判定与视线换算，避免多开定时器。

## 8. 右键菜单

保留现有三项并补齐，最终为**三组六项**：

| 项（实际文案） | 分组 | 行为 |
| --- | --- | --- |
| 打开 Quin Work 窗口 | 窗口操作 | 打开主窗口 |
| 隐藏宠物直到下次重启 Quin Work | 窗口操作 | 会话级隐藏，不写设置 |
| 回到默认位置 | 窗口操作 | 清除持久化 bounds，落到主屏工作区右下角 |
| 勿扰 1 小时 / 结束勿扰 | 勿扰与设置 | 切换勿扰 1 小时；勿扰期间不弹气泡、不走动、也不入睡，宠物保持 idle |
| 设置… | 勿扰与设置 | 打开设置页「桌面宠物」分区；调用方未提供时退化为打开主窗口 |
| 停用宠物 | 生命周期 | 持久化关闭并立即销毁窗口 |

- 菜单尺寸不再硬编码为固定内容高度：仅保留 324×308 的初始占位，真实内容尺寸由渲染层 `ResizeObserver` 上报，与气泡同一机制；锚点定位复用 `resolveAnchoredPanelPosition`（优先右侧，放不下改左侧）。
- 菜单窗口**常驻可见**：关闭只用 `setOpacity(0)` + `setIgnoreMouseEvents(true)`，打开用 `setBounds + opacity 1 + 忽略鼠标关闭`；**从不 hide/show**，这是消除打开闪烁的关键。Linux 不支持透明度时改为屏幕外停靠。
- 打开时调用 `show()` 激活窗口以获取键盘焦点（Windows 前台锁会忽略单独的 `focus()`，导致 Esc / 失焦关闭失效）。
- 关闭时机：菜单项点击、Esc、点击外部（失焦 150ms 后核对指针位置）、**左键点宠物**（走 `DismissMenu` 通道）。
- 配色改用 Quin 主题 token（`--color-card`、`--color-surface-hover`、`--color-border` 等），移除硬编码色值。

## 9. 任务气泡

| 现状问题 | 实际落地 |
| --- | --- |
| 气泡只在弹出时定位，拖动宠物不跟随 | 拖拽期间按 **40ms** 节流实时重定位；气泡带指向宠物的小尾巴（`tail: left / right / none` + 纵向 offset，与卡片同色） |
| 宠物与气泡无联动 | 气泡弹出时宠物切 `waiting`；视线不朝向气泡（视线仅在 `idle` 行启用，见 §6.4） |
| 任务完成气泡直接消失 | 保留 **1.5 s**「完成」态（`POPUP_COMPLETION_HOLD_MS = 1500`），新 attention 任务优先打断；与 `jumping` 配合 |
| 多任务 5 s 轮播 | 保留轮播；展开列表、填写/提交交互卡期间暂停，避免输入被切走 |
| 硬编码色值 | 统一到主题 token（`--color-card`、`--color-destructive`、`--color-success` 等） |
| 主窗口显隐靠 500 ms 轮询 | 在任务状态、菜单显隐等事件处即时刷新，同时**保留 500 ms 轮询兜底**（主窗口没有可靠的显隐事件） |

气泡尺寸仍由渲染层 `ResizeObserver` 上报后同步窗口；尾巴位置按宠物可见区域与气泡窗口的几何关系计算，两侧都放不下时退化为无尾巴。

保持现有安全边界：答案白名单校验、15 s 提交超时、requestId 回执去重、Esc/全部关闭语义不变。

## 10. 睡眠与引导编排

- **引导**（首次启用）：`jumping` → `waving` → `idle`，整段播完（约 1.54 s）才落盘 `introCompleted`；中途退出（关窗 / 崩溃 / reduced-motion 切换）下次启动仍完整重播。reduced-motion 下直接跳过并落盘。不再播放 262 帧开箱动画。
- **系统级空闲判定**：主进程复用 16ms 热区轮询比对光标位移（累计超过 2px 视为活动），并用 `powerMonitor.getSystemIdleTime() < 1` 覆盖键盘输入；窗口聚焦与宠物页点击也记为活动。不是「只在宠物窗口内点击才算」。
- **睡眠**：60 分钟无操作进入行 11；`sleeping` 循环期间在头顶与窗口可见上沿之间的窄带渲染三枚上浮的 `z`（纯 DOM + CSS，非素材），reduced-motion 下显示静态 z。
- **唤醒**：睡眠中任意指针交互 → 挂起唤醒，收尾时播 `waving` → 按 `waiting > failed > task > idle` 接续；若正在执行任务则回到 `running`。
- **走动**：10 分钟无任务触发，行 1/2 播放 10 秒；窗口沿当前显示器工作区**真实平移**（33ms ≈ 30fps，速度 `cellWidth × 0.9 /s`，随尺寸自适应），按可见包络钳制、触边反向并切换对应行走行。受 `desktopPetWalkEnabled`（默认 `true`）与勿扰双重门控。
- **勿扰**：生效期间不弹气泡、不走动、不入睡，宠物只保持 idle；再次点击菜单项或满 1 小时后恢复，恢复时视为一次新活动重新计时。

## 11. 错误处理与降级

| 场景 | 处理 |
| --- | --- |
| 图集 404/解码失败 | 播放器预加载失败即调用 `assetError()`，本次会话停用，不污染用户偏好 |
| `pet.json` / `quin-pet.json` 缺失或非法 | 运行时**不解析**这两个文件，动画依赖 shared 内置常量，完全不受影响 |
| 热区文件缺失 / 该行无数据 | 回退可见包络 `[16, 8, 176, 194]` |
| 视线计算异常 | 非有限坐标或无效 `petScale` 回落到 `idle` 正面，不阻塞动画 |
| `setShape` 不可用（macOS） | 跳过窗口裁剪，保留透明窗口与热区穿透 |
| `setOpacity` 不可用（部分 Linux） | 菜单/宠物改用屏幕外停靠，不抛异常 |
| Wayland 透明窗口/穿透不可靠 | 平台能力探测失败时本次会话停用桌宠 |

## 12. 测试与验收

自动（已实现）：

- Python 图集契约：`scripts/verify_pet_atlas.py` 校验尺寸、网格、透明、锚点、视线行像素一致性；对应 `petAtlasVerify.test.ts` / `petAtlasContract.test.ts` / `petAtlasBuild.test.ts` / `petAtlasTiming.test.ts`。
- shared 状态映射纯函数单测：`desktop-pet-atlas.test.ts` 覆盖全部状态迁移、优先级、视线角度→(行,列)、337.5°→000° 环绕、死区与最大跟随距离；`desktopPetScale.test.ts` 覆盖百分比↔倍率。
- 主进程桌宠单测：`desktopPet*.test.ts` 覆盖几何、热区、空闲判定、视线、走动、勿扰、置顶、气泡尾巴/跟随/完成态、菜单状态机、持久化、任务桥、命中与拖拽。
- 未新增桌宠 e2e 用例（见 §实现状态「已知缺口」）。

人工验收（部分完成）：

- 9 个标准行逐行播放无误，锚点不抖动。
- 16 方向视线平滑，死区不闪烁。
- 任务开始/等待审批/完成/失败与宠物动作、气泡严格同步。
- 跨显示器、混合 DPI 下热区准确。
- `prefers-reduced-motion` 下全部静止首帧。

其中「跨平台」「真实审批与报错场景」尚未人工验收，详见 §实现状态「已知缺口」。

## 13. 分期

| 阶段 | 内容 | 依赖 | 状态 |
| --- | --- | --- | --- |
| P0 | 本规格、提示词包、`verify_pet_atlas.py` / `build_pet_atlas.py` 骨架 | — | 完成 |
| P1 | 用户出图 → 校验 → 生成图集/`pet.json`/热区 | P0 | 完成（模式 A 整图） |
| P2 | shared 契约 + PetAtlasPlayer + 状态映射 + 视线 | P1 | 完成 |
| P3 | 菜单扩展、气泡跟随与联动、主题 token 化 | P2 | 完成 |
| P4 | 睡眠/走动/引导编排、reduced-motion、测试、删除旧 WebP | P3 | 完成 |

P2 起可在图集未就绪时使用占位图集（`placeholder_pet_atlas.py`，纯色块）先行开发，P1 完成后替换即可；当前已替换为正式图集，旧 WebP 与逐帧热区 JSON 已下线。

## 14. 开放问题

1. ~~走动时窗口真实平移是否默认开启~~ **已落地**：`desktopPetWalkEnabled` 默认 `true`，设置页提供「允许宠物四处走动」开关，勿扰期间也会暂停走动。
2. ~~是否追加 @2x 源图~~ **暂未追加**：当前交付 1x 图集，2x 屏采用插值放大；是否补充取决于高 DPI 实测效果，仍为可选后续项。
