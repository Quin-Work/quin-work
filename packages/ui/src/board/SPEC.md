# 画板（Board）移植规格 — 基于 Quickdraw 的自研无限画布

> 需求：把 [quickdrawjs/quickdraw](https://github.com/quickdrawjs/quickdraw)（MIT）**按源码复刻重构**
> 为 Luan Work 自己的画板引擎（不引入它的 npm 包），并重做右侧面板里无限画布的布局。
> 本文档是移植的规格与进度账本；每完成一层在这里勾掉一项。

## 一、为什么是 Quickdraw、为什么是"移植源码"

- **许可**：MIT（见 `LICENSE-quickdraw.md`），无授权费、无水印义务——与"可自托管 + 可商用"的产品前提一致
  （对比：tldraw 非商用带水印/商用需 license key，已被排除；Excalidraw 是整应用而非引擎库）。
- **体积**：core 只有 8 个源文件 + 1 份 CSS，约 3.9k 行，零运行时依赖——**按源码移植并按本仓库纪律重构**
  是现实的（editor.js 1911 行必须按"单文件非注释行 ≤ 400"的仓库规则拆分，这正好就是"复刻重构"）。
- **架构匹配**：它的文档模型是 **diff 驱动的扁平记录表**（`{added, removed, updated}`），
  撤销/同步/审计全说这一种话——与协同（FR-5 的 CRDT）和 Host 画布文档存储天然对接。

## 二、目录与出处纪律

```
packages/ui/src/board/
  engine/            纯逻辑层（TS 化移植，无 DOM 依赖的放这里）
    store.ts         文档模型：记录表 + 事务 + diff + 撤销/重做 + 快照
    geometry.ts      包围盒/命中/多边形构造/种子抖动
    palette.ts       主题（light/dark）、12 命名色、线宽/字号/字体/背景风格
    freehand.ts      铅笔轮廓（压感/速度呼吸、两端出锋）
    shapes.ts        （待移植）各形状的绘制与命中
    editor.ts        （待移植，将拆分为 camera/pointer/tools/render/shortcuts 多个模块）
    index.ts         公开出口
  LICENSE-quickdraw.md   上游 MIT 许可全文（出处纪律）
  SPEC.md             本文件
```

- 每个移植文件头部标注"移植自 Quickdraw v0.2.0（MIT）+ 对应上游文件"；
- 算法与公开函数名保持一致（`Store / newId / invertDiff / composeDiff / strokeOutline …`），
  便于与上游对拍与跟随修复；
- 注释按本仓库惯例用中文重写，但"为什么"的部分忠实于上游注释。

## 三、移植进度

| 层 | 上游文件 | 状态 |
| -- | -------- | ---- |
| 文档模型 | `store.js`（247 行） | ✅ `engine/store.ts` + 13 条用例 |
| 几何 | `geometry.js`（256 行） | ✅ `engine/geometry.ts` + 17 条用例 |
| 调色板 | `palette.js`（117 行） | ✅ `engine/palette.ts` + 2 条用例 |
| 铅笔 | `freehand.js`（103 行） | ✅ `engine/freehand.ts` + 7 条用例 |
| 形状绘制/命中 | `shapes.js`（617 行） | ⬜ 拆为 `shapes/`（draw/geo/arrow/text/note/image） |
| 编辑器 | `editor.js`（1911 行） | ⬜ 拆为 `editor/`（camera/tools/pointer/gestures/render/shortcuts/text） |
| 工具条 | `ui.js`（598 行） | ⬜ **不移植原 DOM 工具条**：改为 Luan Work 的 React 工具条（见第五节） |
| 样式 | `quickdraw.css`（469 行） | ⬜ 按面板布局重做时裁剪移植 |
| 面板整合 | — | ✅ 画板宿主已是**默认引擎**（`boardEngineFlag`：没存过就是画板；`?board=0` / `luan:board-engine=0` 是回到旧画布的临时退路）；旧实现的删除见第六节 |

## 四、与 Luan Work 画布的整合设计（关键决策）

Luan 画布的本质是"**产物桌面**"：节点内容是会话/工具产物（图片、视频流、HTML 沙箱、文件卡片），
这些是 React 组件，**画不进 canvas 2D**。因此整合方案是 Quickdraw 的引擎做"板"，产物节点做"覆盖层"：

1. **板（canvas 2D）**：Quickdraw 引擎负责纸面、网格、自由手绘、形状、箭头、便签、文字、
   选择框、激光笔——一切"白板层"的东西照常落在 canvas 上；
2. **产物节点（DOM 覆盖层）**：画板记录新增一种 `typeName: "artifact"` 的记录
   （字段复用现有 Host 画布文档的节点模型：`docKind`、`path`、`uri`、`title`…）。
   渲染层按相机的 `pageToScreen` 变换把 React 产物卡片**绝对定位**在板上方；
   选中/拖动/缩放由板的选择态驱动（选中的 artifact 记录照常出现在 `selection` 里）；
3. **持久化**：板的快照就是 `{ document: { store: { id: record } } }`（扁平 JSON），
   与 Host 画布文档的落盘模型同构——`store.loadSnapshot / getSnapshot` 直接映射到
   `canvasService.read/write`，diff 流（`store.listen`）可接 FR-5 协同；
4. **导出**：`exportPng` 走引擎既有的画布导出（板内容 + artifact 卡片各画各的），
   "导出节点清单"沿用现有实现。

## 五、面板布局（用户点名的"布局全部进行处理"）

对齐 Quickdraw 的面板形态（也即用户在需求里贴的形态）：

- **浮动工具条**：屏幕底部居中的胶囊工具条（选择/手/画笔/荧光/橡皮/激光/箭头/连线/形状/文字/便签/图片），
  窄面板时按优先级收纳（现有 `@sm/composer` 同款思路）；
- **左上角**：画布切换（既有 CanvasDocumentPicker 收窄成一枚按钮 + 下拉）；
- **右上角**：撤销/重做、缩放指示、背景风格、主题切换（light/dark 跟随应用主题）；
- **空态**：保留现有"画布还是空的"引导卡（文案已有 i18n）；
- **现有能力的去留**：对齐/分布/整理/吸附/网格/导出/搜索/加入对话上下文**全部保留**——
  入口从顶部两行工具条改为"⋯ 更多"菜单与选中态浮动条，画布可视面积只增不减。

**进度（每完成一块在这里勾一笔）**：

- [x] 底部浮动工具条：胶囊 + 9 个工具（选择/抓手/画笔/荧光笔/橡皮/激光笔/箭头/直线/形状），`title` 与 `aria-label` 双写；
- [x] 左上角画布切换：复用 `CanvasDocumentPicker`（新增 `layout="inline"` 嵌进行内）；
- [x] 右上角：撤销/重做、缩放指示（点回 100%）、适应内容、背景（`GRID_IDS` 六种全给）、主题（跟随应用/浅/深）；
- [x] 主题与背景落 localStorage（`boardPreferences.ts`）；改外观走 `setTheme` / `setGrid` **不重建引擎**
      （重建会丢相机与正在画的那一笔），应用明暗读 `<html>` 上的 `dark` class（`useAppThemeMode`）；
- [x] 产物卡片在画板上**可选中、可成组拖动**（`useBoardArtifactDrag`：屏幕位移 ÷ 相机缩放 → 页面位移，
      整段拖动包成一次撤销步；卡片里的按钮 / 播放器 / 沙箱 iframe 不触发拖动）；
- [x] 旧画布能力迁移（第一批）：**对齐六向 / 分布两轴 / 整理**（`boardArrange.ts` 纯函数算位移，
      `useBoardArrange.ts` 写回；入口在顶栏"⋯ → 对齐与分布 / 整理"，文案复用既有键）；
- [x] 拖动**吸附与辅助线**（FR-20.20）：`engine/editor/snap.ts` 纯函数（三对线 + 网格兜底，语义与旧画布
      `canvasSnap.ts` 一致）；形状拖动与产物卡片拖动**共用同一套规则**，辅助线画在引擎画布上
      （`guideRender.ts`），顶栏一键开关且偏好落盘；
- [x] 画布内**搜索与定位**（FR-20.25）：`boardSearch.ts` 纯函数（产物看标题、形状看 text/label，
      结果按 id 排序；空查询不命中）+ 顶栏搜索框（回车/▾ 下一个，Esc 清空）+ `centeredCameraFor`
      居中**不改缩放**并选中命中项；
- [x] 导出（FR-20.26 第一项）：**导出节点清单**（`boardNodeList.ts` 纯函数 + `boardListNodes.ts` 归一 +
      `useBoardNodeListExport.ts` 保存；格式与旧画布一致，有选中导出选中）；
- [x] 导出（FR-20.26 第二项）：**导出图片（PNG）**——手绘与背景由引擎在同一套渲染里画进离屏画布
      （`engine/editor/exportRender.ts`），产物卡片画成带标题与种类的替身卡；区域"有选中取选中、
      否则整块内容"，最长边 4096 封顶、默认 2×；
- [x] 导出文件名用**画布名**（面板外壳传 `canvasName` 进来；老画布的名字可能是工作区路径，
      走同一条显示规则 `resolveCanvasDisplayName` 后再进文件名）；
- [x] **锁定位置**（FR-20.14）与**方向键微调**（FR-20.32）：`locked` 写在记录自己身上，拖动 / 微调 /
      对齐分布整理都跳过锁定项（排布里"**整个退出**"而不是"算基准但不动"——后者会让等距的数学
      给锁定项留槽位，结果是被移动的条目压在它身上）；`Ctrl+A` 同时修成"全选看得见的（含产物卡片）"；
- [x] **产物卡片视口裁剪**（FR-20.36 的画板版）：`boardCulling.ts` 只挂"视口 + 一屏边距"内的卡片
      （超过 `LARGE_BOARD_CARDS` 张边距收到 0.25 屏），卡片尺寸的兜底值收在 `artifactCardBounds` 一处
      （覆盖层与裁剪共用）；形状本来就在 canvas 上按视口裁剪。**不给提示条**：这是看不见的实现细节；
- [x] **并排对比**（FR-20.23 的「并排」半边）：`boardSideBySide.ts` 统一到最小高度（封顶 480）、
      等比缩宽、对齐顶边、等距排开；顺序按当前位置、只收 2–4 件；这一步同时改**位置与尺寸**，
      所以不走纯位移那套（直接在一个事务里写 x/y/w/h）；入口在顶栏"⋯ → 并排对比"；
- [x] **批量打标签**（FR-20.24）：多选时右侧给**批量面板**（`BoardBatchInspector`）——只做标签，
      名称与备注仍是单条的事（文案沿用既有键 `canvas.batch.title` / `canvas.batch.hint`）；
      标签片带"这一批里有几件带着它"的数字，`addTagPatch` / `removeTagPatch` **只返回真正变化的条目**
      （不产生"写了等于没写"的 diff），一次事务写完；注释面板因此在单选/多选间切换；
- [x] **按类型选择**（FR-20.17 / 20.25 后半）：`boardFilters.ts` 把产物按 `docKind`、形状按类型归类
      （带条数、只算看得见的）；顶栏"全部种类"菜单点一下**选中这一类**——与"把不匹配的藏起来"不同，
      选中之后就能接着打标签 / 编组 / 隐藏 / 加入对话上下文（藏起来的东西会突然消失，
      而用户并不知道是筛选干的）；
- [x] **按来源会话选择**（FR-20.17 的另一半）：`boardFilters.ts` 按 `sourceSessionId` 归类（标签只留 id 末尾几位——
      旧画布展示整串 id，在窄顶栏里放不下），与"按种类"同属顶栏那一个菜单（第二组）；
- [x] **对比视图弹窗**（FR-20.23 的「凑近看」半边）：`BoardCompareDialog` 把 2–4 件铺开、
      **同步缩放**（一个倍率管所有面板，否则"对比"成了两把尺子）、面板里仍是各自那份 `render()`；
      缩放改**盒子尺寸**而不是 CSS transform（transform 不参与布局，放大后没有滚动条也没法平移，
      用户会以为"内容被裁掉了"）；
- **延后项（明确记录，不算"没做"）**：对比视图里的**滑块对比**与**像素差异高亮**（要读 `<img>` 像素
  并逐像素比对，旧画布为此养了 `canvasCompare.ts` + `imageDiff.ts` 两个模块）。当前版本先把
  "并排 + 同步缩放"做扎实——它是绝大多数对比场景；这两项等真有需求时再单独做；
- ✅ **第五节迁移清单至此全部勾完**（含上面这条明确记录的延后项）；剩下的是"翻默认 + 删旧引擎"。
- [x] **隐藏 / 恢复**（FR-20.33 的"从画布移除"）：记录上打 `hidden` 标记（**不是删除**：还在文档里、能恢复），
      `engine/editor/visibility.ts` 是唯一判断处——渲染（含导出）、命中测试、框选共用
      `shapesSortedForRender` 因此一处生效；吸附候选、清单导出、导出区域、产物覆盖层也各自认它；
- [x] **编组 / 解组**（FR-20.22）：组只写在记录自己身上（`groupId`，不另存 groups 表）；
      `expandSelectionToGroups` 挂在 `Editor.setSelection` 这个**唯一选择入口**上，
      于是命中/框选/卡片点击全都"选中一个成员 = 选中整组"，整组拖动不需要额外开关；
      组框画在内容下面（`groupRender.ts`，虚线、按缩放折算成细线）；
- [x] **折叠 / 展开分组**（FR-20.22 的另一半）：折叠写在成员记录上（`groupCollapsed`），
      与"从画布移除"共用 `visibility.ts` 那一处判断（渲染/命中/框选/吸附/导出全一致）；
      折叠框画成"淡底 + 角上成员数"，展开走"展开全部分组"（折叠后成员既看不见也选不中，
      没有"先选中再展开"这条路）；记录级动作统一收进 `useBoardRecordActions`；
- [x] **重命名 / 标签 / 备注**（FR-20.14 第二批）：注释写在记录自己身上（`title` / `tags` / `note`），
      `boardAnnotations.ts` 统一清洗（长度、条数、`#` 前缀、重复）；面板**恰好选中一个**记录时贴右侧出现
      （不弹窗、输入即保存、标题是覆盖且有「用原名」）；注释**真的被用上**——
      搜索能搜到标签与备注、清单条目带出改过的名字与 `#标签`、`boardListNodes` 的备注优先用用户那条；
- [x] **加入对话上下文**（FR-20.27）：`boardContextItems.ts` 只把**有句柄**的产物卡片编成引用
      （工作区路径优先、其次产物 uri），复用旧画布同一条归一与派发管线（`lib/canvasContext.ts`）——
      两套引擎进 composer 的引用文本、附件形态与**工作区闸门**完全一致；入口在顶栏"⋯"菜单，
      选中里没有带句柄的产物时置灰；
- [x] 导出（FR-20.26 第三项）：**SVG**——`boardSvgExport.ts` 按模型重描述成矢量（手绘用同一个压感轮廓
      函数、几何用 polygon、带弯的连线用二次曲线、文字逐行 tspan、卡片走替身卡、文本过 XML 转义），
      与 PNG 共用"区域 / 比例 / 选中语义 / 替身卡"；图片形状画占位框（字节要另走资源读取）。
      **至此第五节的迁移清单全部勾完**；剩下的是"翻默认 + 删旧引擎"与验收清单本身。
      其中 `canvas/canvasNodeList.ts` 的**文件名规则是两套引擎共用的**，删旧引擎时要保留（或搬走）；
- [ ] 选中态浮动条（选中后出现的上下文工具条）；
- [ ] 文字与便签工具（等文本编辑覆盖层落地后再放出来，现在放出来只会造空形状）；
- [x] 引擎开关做成可见的两向切换：旧画布"更多"菜单 →"试试新画板（预览）"，画板顶栏"更多"菜单 →"回到旧画布"
      （内存真相在 `store/boardEngineStore.ts`，localStorage 只是持久化；`?board=1` 仍可一次性覆盖）。

## 六、验收（本移植整体完成的定义）

- [ ] 上游 store/geometry/palette/freehand/shapes/editor 的测试全部在 `packages/ui/test/board*.test.ts` 落地并通过；
- [ ] `ArtifactCanvasPane` 的自研画布实现被画板宿主替换，产物节点以覆盖层渲染，
      既有能力（FR-20 各条）在画板上全部可用；
- [ ] 面板布局为第五节形态，深浅主题都符合 `DESIGN.md` 的 surface 层级；
- [x] 旧画布引擎（`canvas/` 下的 42 个模块）已删除：`canvas/` 从 58 个文件剩 16 个（都是画板或
      画布以外的功能在用的：条目契约、多画布文档、切换器、文件名规则、产物清单、视频播放器）；
      `typecheck` 0 error / `lint` 68 warnings 0 errors / `architecture:check` 0 new / `brand:check` 无残留 ✅；
- [ ] 触屏：单指拖动、双指捏合、手掌拒识（Quickdraw 自带）在触摸设备上可用（FR-20.31）。
