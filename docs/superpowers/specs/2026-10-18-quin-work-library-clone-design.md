# Quin Work 资料库复刻设计

> 状态：已审核通过（2026-10-18）
> 参考对象：WorkBuddy Desktop 5.8.2 解包产物 `C:\Users\Aut-Design\wb-rea`
> 参考文档：`WorkBuddy-资料库复刻规格.md`、`WorkBuddy-资料库复刻-实现提示词.md`
> 适用代码：`D:\projects\Quin\quin-work`
> 补充要求：**UI 组件与样式走 Quin 体系，资料库页面布局使用 WorkBuddy。**

---

## 1. 背景与目标

Quin Work 现有资料库（`packages/ui/src/library/`）已经具备目录、导入、搜索、修订与「添加到任务」能力，但右侧预览层只支持 Markdown / HTML / 纯文本 / 外部打开，Markdown 依赖 Tiptap 的所见即所得编辑器，与 WorkBuddy 资料库的文件浏览与预览体验差距较大。

本设计的目标：

1. 按 WorkBuddy「资料库」的文件类型识别、预览分发、预览器分层，重建 Quin 资料库的浏览与预览能力。
2. 移除现有资料库中的 Tiptap 编辑器组件，改用新的 Markdown 预览 + 编辑方案。
3. 资料库页面布局采用 WorkBuddy 的信息架构（内部左栏、工具栏、面包屑、文件列表、右侧预览态）。
4. 视觉、组件、主题完全遵循 Quin Work 体系：shadcn + radix-ui 聚合包 + 主题变量，不直接搬运 WorkBuddy CSS 或硬编码色值。
5. 保持 `LibraryService` 为数据唯一事实来源，不引入第二套资料库数据模型。

非目标见 §12。

---

## 2. 复刻对象界定

WorkBuddy 的「资料库」在代码中有两层含义：

| | A. 云端资料库扩展 | B. 本地「我的文件」 |
|---|---|---|
| 入口 | `/extension/library` | `MyFilesPage` / `MyFilesPanel` / `TaskArtifactsPage` |
| 实现 | 远程微前端，本地只有 federation loader | 本地 renderer 完整打包 |
| 源码可得性 | 主界面源码不在本地 | 规格、组件、数据契约均可见 |
| 数据源 | 云端 space | 本地文件 + 腾讯微云 |

**本设计只复刻 B。** A 依赖云端后端、微前端运行时与腾讯账号体系，不在本次范围。

WorkBuddy 的本地组件 chunk 是 rolldown 打包产物，依赖其私有 runtime、React 18、自有 i18n、CSS 变量、zustand store 与腾讯自研 `smart-doc-editor`，并包含上游遥测。因此：

- **不直接拷贝** WorkBuddy 的 `.js` / `.css` chunk。
- 只参考其规格、类型表、常量、图标构图与交互行为。
- 所有组件以 Quin 的 React 19 + shadcn/radix + 主题变量重新实现。
- 不引入任何 WorkBuddy 遥测代码。

---

## 3. 页面布局规格

### 3.1 布局来源

按 WorkBuddy 资料库截图还原：**内部左栏 + 右侧内容区**。右侧内容区有两种状态：文件列表态与文件预览态。

```text
Quin 应用外壳（全局左侧导航）
└─ 资料库页面
   ├─ 内部左栏（约 264px）
   │  ├─ 标题「资料库」
   │  ├─ 搜索
   │  ├─ 最近
   │  ├─ 本地产物
   │  ├─ 我的资料（目录树 + 新建）
   │  └─ 团队空间（入口占位；无后端时禁用）
   └─ 右侧内容区
      ├─ 文件列表态（未选中文件）
      │  ├─ 顶栏：返回资料库
      │  ├─ 工具栏：类型筛选 / 搜索 / 收藏
      │  ├─ 表头：名称 / 类型 / 更新人 / 更新时间 / 大小
      │  ├─ 分组头：文件夹 / 任务分组 + 数量
      │  └─ 文件行：图标 + 名称 + 类型 + 更新人 + 更新时间 + 大小 + 操作
      └─ 文件预览态（选中文件）
         ├─ 顶栏：返回箭头 + 面包屑 + 文件名 + 操作
         └─ LibraryFileViewer（按文件类型渲染）
```

### 3.2 与现有布局的关系

现有 Quin 资料库已经是「左栏 + 右侧预览」结构，与本设计目标一致；本次不是推翻布局，而是**按 WorkBuddy 截图重建内部组件与交互细节**：

- 内部左栏保留，重建为 WorkBuddy 的「搜索 / 最近 / 本地产物 / 我的资料 / 团队空间」结构。
- 右侧内容区在未选文件时显示 WorkBuddy 列表态；选中文件后切换为预览态。
- 预览是右侧内容区，不使用弹窗。
- 现有 `LibraryNavColumn`、`LibraryPreviewPane`、`LibraryItemLists` 等旧组件全部由新组件替代，不复用旧实现。

### 3.3 内部左栏

从上到下：

1. **标题**：「资料库」。
2. **搜索**：点击后聚焦右侧工具栏搜索框；`Cmd/Ctrl+K` 也聚焦同一输入框。
3. **最近**：按 `lastOpenedAt`（未打开过则 `updatedAt`）排序，最多 50 条；在右侧列表态展示。
4. **本地产物**：展示当前目录树中的全部条目，按文件夹分组。
5. **我的资料**：目录树，支持展开/收起、新建文件夹、右键菜单（重命名 / 新建子文件夹 / 移动 / 删除）。
6. **团队空间**：保留 WorkBuddy 的分组标题与入口位置；当前无团队后端，显示禁用态与「团队空间暂不可用」提示。

左栏激活项使用 Quin 的 `bg-selected` / `text-foreground`；非激活项使用 `text-foreground-subtle` + `hover:bg-surface-hover`。条目数量使用 `Badge`。

### 3.4 列表态

顶栏：

- 「返回资料库」按钮：从文件夹/搜索结果回到「最近」根视图。

工具栏：

1. **类型筛选下拉**：固定 12 项——全部类型、文档、表格、演示、PDF、图片、视频、音频、网页、Markdown、代码、其他。
2. **搜索框**：内联输入，防抖 200ms；复用 `LibraryService.searchLibrary`；搜索结果使用名称 + snippet 行。
3. **收藏过滤**：Checkbox + 「我的收藏」；依赖 `LibraryItem.favorite`。
4. **右侧操作**：「新建」下拉（文档 / 表格 / 文件夹 / 添加链接）、「上传/导入」（文件 / 文件夹）。

表头列（与截图一致）：

| 列 | 说明 | 可排序 |
|---|---|---|
| 名称 | 文件夹 / 文件类型图标 + 名称 | 是 |
| 类型 | UI 分类中文名（文档、图片、Markdown 等） | 是 |
| 更新人 | 本地资料固定显示「本机」 | 否 |
| 更新时间 | 相对时间（今天显示时分，其他显示日期） | 是（默认降序） |
| 大小 | 文件大小；文件夹显示 `—` | 是 |

列表行：

- 文件夹行：chevron + 文件夹图标 + 名称 + 数量；点击进入该文件夹。
- 文件行：Checkbox + 类型图标 + 名称 + 类型 + 更新人 + 更新时间 + 大小 + `⋯` 操作。
- 分组头：按文件夹分组，显示文件夹名与条目数量；「本地产物」视图按文件夹分组。
- 行内操作：预览、重命名、移动到…、新建子文件夹（仅文件夹）、添加到任务、打开外部、复制链接、删除。
- 多选：行首 Checkbox；选中后底部显示操作栏（已选数量、移动、删除、添加到任务、取消选择）。

列表不做虚拟滚动（v1）。个人资料库为数千条量级；若实测卡顿，再引入 `@tanstack/react-virtual`。

### 3.5 预览态

选中文件后，右侧内容区切换为预览态：

```text
┌─────────────────────────────────────────────────────────────┐
│ ←  我的资料 / 🤩 和 Agent 一起用资料库.md        [⋯] [分享] │
├─────────────────────────────────────────────────────────────┤
│ LibraryFileViewer                                            │
│  - 按 contentType 渲染对应预览器                              │
│  - 图片/视频/音频/PDF/Office/Markdown/代码/HTML/绘图          │
├─────────────────────────────────────────────────────────────┤
│ 状态：加载中 / 失败 / 空文件 / 超限 / 不支持                   │
└─────────────────────────────────────────────────────────────┘
```

- 顶栏左侧：返回箭头（回到列表态）+ 面包屑 + 文件名。
- 顶栏右侧：`⋯` 菜单（添加到任务、打开外部、复制链接、复制 Markdown、文档信息）与分享/固定等可用操作。
- Markdown 编辑时显示自动保存状态（「已自动保存 HH:mm」）。
- 预览态是右侧内容区，不弹窗、不遮罩。

### 3.6 面包屑与文件夹

- 面包屑格式：`我的资料 / 子目录 / 文件名`；目录层级可点击返回。
- 文件夹在列表中排在文件之前；文件夹行带 chevron，点击进入子目录。
- 根目录不可删除、不可移动。
- 拖拽外部文件到列表区域时触发导入；拖入目录时提示使用「上传文件夹」。

### 3.7 菜单与悬浮工具栏

按 WorkBuddy 截图补齐资料库页面中的所有菜单与悬浮工具栏：

1. **文件条目右键菜单**（左栏文件/右侧列表行共用）：
   - 添加到任务
   - 重命名
   - 分享（无云端分享后端时复制本地链接，并提示）
   - 复制链接
   - 移动到…（子菜单：全部文件夹）
   - 删除
2. **预览顶栏操作**：
   - 返回
   - 文件名 / 面包屑
   - 固定（本地状态，视觉占位）
   - 分享（复制本地链接）
   - `⋯` 菜单（添加到任务、打开外部、复制链接、文档信息）
3. **Markdown 悬浮工具栏**（编辑态）：
   - 正文 / H1–H6
   - 项目符号列表 / 编号列表 / 任务列表
   - 引用 / 行内代码
   - AI 编辑（复制选中文本并提示可在对话中使用；无活动会话时不伪造发送）
   - 缩进 / 减少缩进（对齐在 Markdown 源码态不可用，显示禁用项）
   - 复制链接 / 创建副本 / 复制 / 剪切 / 删除
   - 评论（无评论后端，显示禁用项与 tooltip）
4. **代码块悬浮工具栏**（渲染预览态）：
   - 语言标签（从 ```lang 读取）
   - 行号开关
   - 自动换行开关
   - 复制代码
   - AI 编辑 / 评论（与 Markdown 工具栏相同的可用性策略）
5. **列表与选择**：
   - 行内 `⋯` 菜单保持与右键菜单相同的动作集合
   - 多选操作栏：移动、删除、添加到任务、取消选择
6. **来源说明**：WorkBuddy 的悬浮工具栏附着在自研 `smart-doc-editor` 上；Quin 采用 CodeMirror 源码编辑器 + 渲染预览，工具栏动作对齐，但富文本块级编辑能力不等价。分享/评论等无后端能力以禁用项或本地复制链接呈现，不伪造云端行为。

### 3.8 视觉规范

- 所有颜色使用 Quin 主题变量（`bg-background`、`bg-surface`、`text-foreground`、`text-foreground-subtle`、`border-border`、`bg-selected`、`bg-surface-hover` 等），四套主题块自动适配。
- 文件类型图标优先使用项目已有的 `lucide-react`：`FileText`、`FileCode2`、`FileImage`、`FileAudio`、`FileVideo`、`FileSpreadsheet`、`Presentation`、`FileArchive`、`FileType2`、`FileJson`、`File`、`Folder`、`FolderOpen`。**不引入新的图标库。**
- lucide 没有的类型使用 `File` 作为兜底；确需 WorkBuddy 风格的彩色文件图标时，用 lucide 图标 + 主题变量着色，不另建一套并行图标系统。
- 间距、字号、圆角使用 Quin 既有 `text-ui-*`、`gap-*`、`rounded-*` 惯例。
- 不使用 WorkBuddy 的 `--cb-*` 变量、`my-files-*` CSS 类名或其 909 KB 样式文件。

---

## 4. 总体架构

```text
packages/ui/src/library/
├─ LibraryMainView.tsx                 # 页面容器：状态、数据、动作编排
├─ LibraryNavColumn.tsx                # 内部左栏：搜索/最近/本地产物/我的资料/团队空间
├─ LibraryToolbar.tsx                  # 列表态工具栏：筛选/搜索/收藏/新建/上传
├─ LibraryBreadcrumb.tsx               # 面包屑
├─ LibraryFileList.tsx                 # 分组列表 + 表头 + 多选
├─ LibraryFileRow.tsx                  # 文件行 / 文件夹行
├─ LibrarySelectionBar.tsx             # 多选操作栏
├─ LibraryPreviewPane.tsx              # 预览态容器：返回 + 面包屑 + 操作 + Viewer
├─ libraryFileCategory.ts              # 扩展名 → UI 筛选/类型列分类
├─ preview/
│  ├─ types.ts                         # LibraryPreviewFile / ContentType / ViewerState
│  ├─ fileTypeDetector.ts              # 130+ 扩展名 → contentType / MIME
│  ├─ previewLimits.ts                 # 体积阈值表
│  ├─ magicBytes.ts                    # 魔数嗅探 + 文本启发式
│  ├─ libraryFileIcon.tsx              # lucide 图标映射（不引入新图标库）
│  ├─ libraryCsv.ts                    # CSV/TSV → XLSX 工作簿
│  ├─ LibraryPreviewContext.tsx        # 当前文件、读取器、保存、回调
│  ├─ useLibraryResource.ts            # 文本 / Blob / 媒体读取、缓存、取消
│  ├─ LibraryFileViewer.tsx            # 预览分发器 + 查看器工具栏
│  ├─ LibraryViewerTabs.tsx            # 多标签页（可选）
│  └─ viewers/
│     ├─ MarkdownViewer.tsx
│     ├─ MarkdownEditor.tsx
│     ├─ CodeViewer.tsx
│     ├─ TextViewer.tsx
│     ├─ ImageViewer.tsx
│     ├─ VideoViewer.tsx
│     ├─ AudioViewer.tsx
│     ├─ PdfViewer.tsx
│     ├─ DocxViewer.tsx
│     ├─ SheetViewer.tsx
│     ├─ CsvSheetViewer.tsx
│     ├─ PptxViewer.tsx
│     ├─ HtmlViewer.tsx
│     ├─ DrawioViewer.tsx
│     ├─ ExcalidrawViewer.tsx
│     └─ UnsupportedViewer.tsx
└─ preview/states/                     # Loading / Error / Empty / Oversized / BinaryWarning
```

分层职责：

1. **数据层**：`LibraryService` 负责目录树、条目元数据、稳定文本、修订、搜索、附件。
2. **文件读取层**：`IFileService` 负责文本、二进制与分段读取；`IMediaPreviewService` 负责本地文件 URL（含 Range 流式读取）与 inline 预览。资料库的 Office / PDF / 文本 / 媒体统一优先走本地文件 URL，避免 base64 上限。
3. **预览上下文层**：`LibraryPreviewContext` 只暴露当前条目、读取器、保存回调、主题、外链回调，避免 WorkBuddy 40+ props 的巨型契约。
4. **分发层**：`LibraryFileViewer` 依据 `contentType` 选择预览器，并统一处理空文件、超限、二进制与错误。
5. **预览器层**：每个预览器独立、懒加载，只依赖上下文接口。PDF、Office、Markdown 管线、CodeMirror、Excalidraw 等重型依赖必须使用 `React.lazy` + 动态 `import`，不得进入资料库首屏包。

数据流：

```text
LibraryItem
  → LibraryPreviewPane
  → LibraryPreviewContext
  → useLibraryResource
      ├─ 文本类：fetch(local-file-url).text()（大文件）或 fileService.readTextFile
      ├─ 二进制：fetch(local-file-url).arrayBuffer() / fileService.readFileRange（PDF）
      ├─ 媒体：mediaPreviewService.prepare → local URL 或 inline
      └─ 稳定文本 / 搜索：library.readItemText
  → LibraryFileViewer（contentType 分发）
  → Viewer
  → 保存：library.writeItemText / writeItemAsset
```

---

## 5. 文件类型系统

### 5.1 类型识别

`fileTypeDetector.ts` 按 WorkBuddy 规格移植：

- `contentType`：`snapshot | video | audio | document | presentation | spreadsheet | diagram | miora | code`。
- `extension`：小写、无点；无扩展名返回空。
- `mimeContentType`：扩展名 → MIME；未知回落 `text/plain`。
- `isPreviewable`：无扩展名或扩展名在映射表中为 true。

完整映射表使用规格 §3.1 的 130+ 项，不另行维护第二份。

### 5.2 读取格式

```ts
type ReadFormat = "text" | "blob";
```

- `blob`：`snapshot / video / audio / spreadsheet / presentation / miora`，以及二进制扩展名白名单。
- `text`：其余。

### 5.3 体积阈值

按 WorkBuddy `preview-size-limit` 原样实现：

| 类别 | 阈值 |
|---|---|
| doc / sheet | 100 MiB |
| slide / pdf | 500 MiB |
| md | 30 MiB |
| html / txt | 50 MiB |
| image | 50 MiB |
| audio | 200 MiB |
| video | 1024 MiB |
| 兜底 | 1 GiB |

判定条件为 `size >= limit`。超限时不发起文件读取，直接渲染 `OversizedPlaceholder`。

> 该表按 WorkBuddy 原样实现，v1 不额外降低。实际读取路径见 §7.4，大文件通过本地文件 URL + Range 处理。

### 5.4 魔数嗅探

按规格移植 `detectContentTypeFromMagicBytes`、`isProbablyTextBytes`、`sniffBlobForTextContent`、`detectActualContentType`：

- 识别 PDF / PNG / JPEG / GIF / WEBP。
- OLE2 / ZIP 容器不降级。
- 文本启发式：NUL 即二进制；控制字符占比 > 30% 即二进制。
- HTML / SVG / XML / JSON 的误扩展名修正。

### 5.5 图标

- **不引入新的图标库**。文件类型图标优先使用项目已有的 `lucide-react`：
  - 文档：`FileText`
  - Markdown：`FileType2`
  - 表格：`FileSpreadsheet`
  - 演示：`Presentation`
  - PDF：`FileText`（红/橙语义色）
  - 图片：`FileImage`
  - 音频：`FileAudio`
  - 视频：`FileVideo`
  - 代码：`FileCode2` / `FileJson`
  - 网页：`FileCode2`
  - 图表：`FileType2`
  - 压缩包：`FileArchive`
  - 文件夹：`Folder` / `FolderOpen`
  - 兜底：`File`
- `libraryFileIcon.tsx` 只保存「扩展名 → lucide 组件 + 语义色类」映射。颜色使用 Quin 主题变量或既有语义色类，不硬编码十六进制色值。
- lucide 没有的文件类型统一用 `File` 兜底；确需 WorkBuddy 风格的折角文档构图时，只用本地内联 SVG 重绘单个图标，不新增依赖。

### 5.6 UI 分类与分发修正

项目里同时存在三套与「类型」有关的判定，必须明确分层，禁止互相复用：

| 用途 | 函数/位置 | 取值 |
|---|---|---|
| 预览分发 | `fileTypeDetector.ts` | `snapshot / video / audio / document / presentation / spreadsheet / diagram / miora / code` |
| UI 筛选/类型列 | `libraryFileCategory.ts` | `document / spreadsheet / presentation / pdf / image / video / audio / website / markdown / code / archive / other` |
| 行/图标 | `libraryFileIcon.tsx` | lucide 组件映射（`FileText / FileImage / FileCode2 / ...`） |

注意两处 WorkBuddy 预览层的特殊值：

- Markdown 在预览层是 `document`，但分发器必须先判断 `extension === "md" | "markdown"`，再走 Markdown 预览分支。
- HTML 在预览层是 `code`，但分发器必须先判断 `extension === "html" | "htm"`，再走 HTML 沙箱分支。

`libraryFileCategory.ts` 按 WorkBuddy `inferTypeFromExt` 原样移植，仅用于筛选与「类型」列展示，不参与预览器选择。WorkBuddy 的筛选下拉固定 12 项、没有 `archive`，因此压缩包在「类型」列显示为「压缩包」，在筛选时归入「其他」。

---

## 6. 预览器规格

### 6.1 通用状态

每个预览器必须处理：

1. 加载中
2. 加载失败（区分文件缺失 / 读取失败 / 解析失败）
3. 内容为空
4. 体积超限
5. 格式不支持
6. 二进制警告（无法按文本预览）

### 6.2 Markdown

- 预览管线：`react-markdown` + `remark-gfm` + `remark-breaks` + `remark-math` + `rehype-sanitize` + `rehype-katex` + `rehype-highlight`。
- 渲染前预处理按规格移植：
  - 超长重复字符截断；
  - `\[...\]` / `\(...\)` 归一为 `$$...$$` / `$...$`；
  - setext 误判修正。
- 消毒 schema 以 GitHub defaultSchema 为基础，扩展 KaTeX MathML 标签、代码块 `className`、`data-*`。
- 本地图片通过 `library.readItemAsset` 解析为 `data:` URL；不直接允许 `file:`。
- 编辑模式：
  - 使用 CodeMirror 6 源码编辑器（新增 `@codemirror/*` 依赖，懒加载）。
  - 顶部切换「预览 / 编辑」；编辑态自动保存 800ms 防抖，离开预览态立即落盘。
  - 图片粘贴继续走 `writeItemAsset`，正文使用 `assets/<name>` 相对路径。
  - 不实现 WorkBuddy 的 WYSIWYG 内核；`smart-doc-editor` 不可用，按规格建议采用源码编辑 + 预览。

### 6.3 代码

- 复用 Quin 现有 Shiki 代码视图（`components/ui/code-viewer.tsx`）。
- 扩展名 → Monaco/Shiki languageId 映射按规格移植，但 v1 只读预览，不引入 Monaco。
- 提供行号、自动换行、复制、下载、在文件夹中打开。

### 6.4 图片

- 新建 `ImageViewer`，支持：
  - 缩放（滚轮 / 按钮 / 双指）；
  - 旋转（左 / 右）；
  - 水平镜像 / 垂直镜像；
  - 拖拽平移；
  - 适应窗口 / 实际大小 / 重置；
  - 全屏。
- 数据源：`mediaPreviewService.prepare`；小文件 inline，大文件走 `quin-media://`。
- 复用现有图片预览的缩放/平移交互与无障碍标签。

### 6.5 视频 / 音频

- 通过 `mediaPreviewService.prepare` 获取本地 URL 或 inline base64。
- 视频：原生 `<video controls>`，支持 Range/seek；元数据加载 15 秒超时兜底。
- 音频：原生 `<audio controls>`，展示文件名、时长、下载。
- 可播放扩展名白名单按规格：视频 `mp4/webm/ogv/ogg/m4v/mov/3gp`；音频 `mp3/wav/aac/ogg/flac/m4a/opus/wma`。

### 6.6 PDF

- 包装现有 `components/ui/pdf-viewer.tsx`。
- 小文件整体读取；大文件通过 `fileService.readFileRange` 分段加载。
- 工具栏：上一页 / 下一页 / 页码跳转 / 缩放 / 适应宽度 / 下载。

### 6.7 Office

- docx：包装现有 `previewPaneOfficeDocxContent`（docx-preview）。
- xlsx / xls：包装现有 `previewPaneOfficeXlsxContent`（`@extend-ai/react-xlsx`）。
- csv / tsv：读取文本后转换为工作簿模型再渲染。
- pptx：包装现有 `previewPanePptxContent`（`@aiden0z/pptx-renderer`）。
- 统一处理：损坏文件、缺字体、超大文件、只读提示。

> 不引入 FortuneSheet / pptx-preview；现有引擎已满足预览需求，且与 Quin 现有代码、测试、主题一致。

### 6.8 HTML

- 使用 `<iframe sandbox="" srcDoc={content}>`，不带 `allow-scripts`、`allow-same-origin`。
- 外部链接通过 `onOpenExternal` 交给系统浏览器。
- 体积超过 50 MiB 直接走超限态。

### 6.9 drawio / excalidraw

- drawio：优先嵌入 `https://viewer.diagrams.net`；离线或加载失败时展示下载/外部打开。
- excalidraw：v1 后置；若启用，新增 `@excalidraw/excalidraw` 并仅读渲染。依赖体积较大，默认不进入首批交付。

### 6.10 其他

- 纯文本：等宽字体、自动换行、保留空白、复制、下载。
- 未知格式：显示图标、类型、大小与「下载 / 打开外部」。
- 压缩包、可执行文件等：不支持预览，仅下载/外部打开。

---

## 7. 数据与服务改造

### 7.1 `LibraryItem`

新增字段：

```ts
readonly favorite: boolean;
```

- `libraryStore.importFile`、`createTextItem` 初始化为 `false`。
- `updateEntry` 支持 `favorite?: boolean`。
- `index.json` 的 `version` 递增；读取旧索引时缺失字段按 `false` 补齐。

### 7.2 预览打开记录

新增 `recordOpened(itemId)` 方法：

- 更新 `lastOpenedAt`；
- 仅当值变化时写盘，避免每次预览都写索引。

### 7.3 可编辑扩展名

`writeItemText` 的允许列表扩展为：

```text
md, markdown, txt, log, csv, tsv, json, jsonl, yaml, yml, xml, toml, ini, env,
html, htm, css, scss, less, js, mjs, cjs, ts, jsx, tsx, vue, py, java, go, php,
rb, rs, cs, kt, swift, dart, lua, r, sh, bash, zsh, fish, bat, cmd, ps1, sql
```

Office、PDF、媒体、图片、压缩包仍不可编辑。

### 7.4 文件读取

资料库预览按 WorkBuddy 的 `readFile(uri, format)` 语义实现，不在 v1 额外加小文件限制：

- **本地文件 URL**：扩展 `IMediaPreviewService`，新增 `prepareFile({ path })`：
  - 主进程对资料库条目的 `originalPath` 做路径授权；
  - 返回 `quin-media://local/preview?path=<encoded>`；
  - 协议由现有 `protocol.registerFileProtocol` 提供，保留原生流式与 Range；
  - `quin-media` 的 privileged 权限补充 `supportFetchAPI: true` 与 `corsEnabled: true`，供 renderer 对文本 / Office / PDF 执行 `fetch()`；
  - 授权只针对当前打开的条目路径，沿用 30 分钟 TTL + LRU 上限。
- **文本类**（md / txt / code / html）：`fetch(localUrl).text()` 读取原始文件；小文件可回退 `fileService.readTextFile`。
- **二进制类**（docx / xlsx / pptx）：`fetch(localUrl).arrayBuffer()` 后交给对应查看器；不再受 `readBinaryPreview` 的 25 MiB base64 上限影响。
- **PDF**：把 `localUrl` 交给 pdf.js；大文件由协议层 Range 按需读取。
- **图片 / 音频 / 视频**：`mediaPreviewService.prepare` 返回本地 URL；必要时回退 inline。
- **搜索 / 稳定文本**：继续使用 `library.readItemText`，不参与预览读取。
- 所有路径授权与读取都经过服务与主进程；渲染进程不直接访问文件系统。
- Web / 远程 workspace 没有本地文件 URL 时，回退现有 `IFileService` 通道；这是运行环境能力差异，不是 v1 的功能上限。

### 7.5 不做数据迁移

现有资料库数据目录 `~/.quin/library/` 保持布局不变：

```text
index.json
items/<itemId>/original.<ext>
items/<itemId>/text.txt
items/<itemId>/assets/<name>
revisions/<itemId>/<revId>.txt
```

只追加 `favorite` 字段与索引版本号，不改变已有文件路径。

### 7.6 体积阈值

按 WorkBuddy `preview-size-limit` 原样实现，不额外降低：

| 类别 | 阈值 |
|---|---|
| doc / sheet | 100 MiB |
| slide / pdf | 500 MiB |
| md | 30 MiB |
| html / txt | 50 MiB |
| image | 50 MiB |
| audio | 200 MiB |
| video | 1024 MiB |
| 兜底 | 1 GiB |

判定条件为 `size >= limit`；超限时**不发起读取**，直接渲染 `OversizedPlaceholder`。读取路径见 §7.4，本地文件 URL 避免 base64 放大。大文件解析仍可能占用较高内存，属于 WorkBuddy 同等行为；性能问题通过懒加载、Range、及时释放 Blob/URL 与 Worker（后续）缓解，不通过降低阈值规避。

---

## 8. 移除清单

### 8.1 全量移除旧资料库 UI

`packages/ui/src/library/` 下现有 18 个文件中，除两个可复用件外全部移除，按本文档重建。移除：

```text
LibraryAddLinkDialog.tsx
LibraryCodeBlockToolbar.tsx
LibraryEditorBlockHandle.tsx
LibraryEditorOutline.tsx
LibraryEditorToolbar.tsx
LibraryEntryRow.tsx
LibraryItemLists.tsx
LibraryLocalAssetsPage.tsx
LibraryMainView.tsx
LibraryMarkdownEditor.tsx
LibraryNavColumn.tsx
LibraryPreviewPane.tsx
LibrarySearchDialog.tsx
LibrarySlashMenuPlugin.tsx
LibraryTiptapImage.ts
libraryPresentation.ts
libraryTaskBridge.ts
useLibraryActions.ts
```

保留的两个可复用件：

- `libraryTaskBridge.ts`：「添加到任务」事件契约被 `App.tsx` 监听，**保留并复用**。
- `LibraryAddLinkDialog.tsx`：纯表单弹窗，不依赖旧编辑器，**保留并复用**。

其余旧组件全部删除，包括 `LibrarySearchDialog.tsx`（搜索改为工具栏内联输入 + 左栏聚焦）。

### 8.2 删除依赖

- `packages/ui/package.json` 中全部 `@tiptap/*` 依赖。
- `@tiptap/markdown`、`@tiptap/pm`、`@tiptap/react`、`@tiptap/starter-kit` 及其扩展包。
- 若旧组件删除后 `lowlight` 只剩聊天用途，则保留；只有资料库使用的依赖才删除。

### 8.3 删除样式与文案

- `styles.css` 中 `.quin-library-editor`、`.library-editor-scroll` 相关样式块。
- 旧资料库 i18n key 全部移除，按新布局重新定义：
  - `library.editor.*`
  - `library.slash.*`
  - `library.codeBlock.*`
  - `library.undo` / `library.redo`
  - `library.outline.*`
  - `library.tab.*`
  - 旧 `library.type.*`（按新 12 项筛选文案重建）
- 新 key 命名遵循 `library.nav.*`、`library.list.*`、`library.preview.*`、`library.action.*`。

### 8.4 保留

- `packages/services/src/library/` 全部数据层：`library.ts`、`libraryService.ts`、`libraryStore.ts`、`textExtract.ts`、`ooxmlText.ts`、`SPEC.md`。
- `packages/ui/src/library/libraryTaskBridge.ts` 的事件契约。
- `packages/ui/src/library/LibraryAddLinkDialog.tsx`（纯表单弹窗）。
- `App.tsx` 中的资料库「添加到任务」监听逻辑，按新组件调整 import。

### 8.5 新增依赖

- `@codemirror/state`、`@codemirror/view`、`@codemirror/lang-markdown`、`@codemirror/commands`、`@codemirror/search`（Markdown 源码编辑）。
- `react-markdown`、`remark-gfm`、`remark-breaks`、`remark-math`、`rehype-sanitize`、`rehype-katex`、`rehype-highlight`（资料库 Markdown 预览，懒加载）。
- 不新增图标库：文件图标使用现有 `lucide-react`。
- 不新增 FortuneSheet / pptx-preview / Monaco；Office 复用现有查看器。

---

## 9. 安全设计

1. **HTML**：`sandbox=""`，不授予 `allow-scripts` / `allow-same-origin`。
2. **Markdown**：`rehype-sanitize` 位于所有 rehype 插件最前；放行 KaTeX MathML 与代码高亮 `className`；链接协议仅 `http/https/mailto`；图片仅 `data:` / `blob:`。
3. **本地文件**：只通过 `IFileService` / `IMediaPreviewService` 读取；媒体路径由主进程授权，`quin-media://` handler 只服务已授权路径。
4. **路径穿越**：沿用资料库服务对 item id / 附件名的白名单校验。
5. **超限文件**：先判定体积，再读取，避免大文件拖垮 renderer。
6. **无遥测**：不复刻 WorkBuddy 的 telemetry / `onDiagnosticLog` 上报；只使用 Quin 现有日志。
7. **外部链接**：Markdown / HTML / Office 中的链接统一交给 `onOpenExternal`，不允许在 renderer 内直接导航。

---

## 10. 实施阶段

整体按 P0–P6 拆分。**P0–P3 为第一个可交付批次**（类型地基 + WorkBuddy 布局 + 核心预览 + 编辑器替换），P4–P6 作为后续批次单独出实施计划，避免一个计划过大。

### P0 类型与资源地基

- `fileTypeDetector.ts`、`previewLimits.ts`、`magicBytes.ts`
- `libraryFileIcon.tsx`（lucide 映射）
- `IMediaPreviewService.prepareFile` + 资料库路径授权
- 单元测试

**验收**：纯函数测试全绿；类型识别、图标、筛选三处结果一致；本地文件 URL 可读取资料库原件。

### P1 WorkBuddy 页面布局

- `LibraryMainView` 重构为「内部左栏 + 列表态 + 预览态」
- 重建 `LibraryNavColumn`（搜索 / 最近 / 本地产物 / 我的资料 / 团队空间占位）
- `LibraryToolbar`、`LibraryFileList`、`LibraryFileRow`、`LibrarySelectionBar`
- 收藏字段、类型筛选、排序、面包屑、文件夹下钻
- `LibraryPreviewPane` 骨架

**验收**：左栏导航、列表分组、筛选、搜索、收藏、排序、面包屑、文件夹下钻均可用；布局与 WorkBuddy 截图一致，视觉为 Quin 体系。

### P2 预览框架与第一批预览器

- `LibraryPreviewContext`、`useLibraryResource`、`LibraryFileViewer`
- 文本 / Markdown 预览 / 代码 / 图片 / PDF
- 六态 UI

**验收**：md/txt/json/ts/png/pdf 可在右侧预览态打开；大文件显示超限；错误状态明确。

### P3 Markdown 编辑器替换与旧 UI 清理

- CodeMirror 6 源码编辑器
- 预览/编辑切换、自动保存、图片资产
- 删除 `packages/ui/src/library/` 下全部旧组件、Tiptap 依赖、旧样式、旧文案（保留 `libraryTaskBridge.ts`）

**验收**：编辑保存后重新打开内容一致；图片粘贴可显示；旧编辑器与旧 UI 代码完全移除；类型检查通过。

### P4 Office 与媒体

- docx / xlsx / xls / csv / tsv / pptx
- 视频 / 音频 / HTML 沙箱

**验收**：各格式可预览；损坏、超大、缺失文件有明确提示；媒体可播放与 seek。

### P5 绘图与增强

- drawio 嵌入与离线降级
- excalidraw（可选）
- 标签页、缩放/翻页工具栏、下载、复制链接、打开外部
- 拖拽导入与多选操作栏

### P6 测试与性能

- 单元测试、组件测试、E2E
- 重依赖懒加载检查
- 首屏包体积对比

---

## 11. 测试与验收

### 11.1 单元测试

- `fileTypeDetector`：130+ 扩展名、大小写、无扩展名、URL query、Windows 路径、UNC。
- `previewLimits`：每类阈值、`size === limit`、override。
- `magicBytes`：PDF/PNG/JPEG/GIF/WEBP、OLE2/ZIP、文本启发式、HTML/SVG/XML/JSON 修正。
- Markdown 预处理与消毒：危险 HTML、脚本、KaTeX、代码块、CJK 链接。
- 分发映射：contentType + extension → viewer。
- 保存链路：防抖、离开落盘、失败回滚。

### 11.2 组件测试

- 预览态：加载 / 失败 / 空 / 超限 / 不支持。
- 图片：缩放、旋转、镜像、重置。
- Markdown：预览/编辑切换、自动保存、图片粘贴。
- 列表：筛选、搜索、收藏、排序、多选、面包屑。

### 11.3 E2E

- 导入并打开：md、pdf、docx、pptx、xlsx、png、mp4。
- 编辑 Markdown → 保存 → 关闭 → 重新打开。
- 切换到其他条目时取消未完成读取。
- 超大文件、损坏文件、未知格式。
- 预览态的键盘与焦点管理。

测试运行方式遵循仓库现有分流：

- `node:test` 文件由各包 `test` 脚本运行；
- vitest 文件由根 `pnpm test:unit` 的 vitest projects 运行。

### 11.4 验证命令

```bash
pnpm typecheck
pnpm --filter @quin/ui test
pnpm test:unit -- <相关测试文件>
```

具体命令以仓库当前脚本为准；不新增独立测试运行器。

---

## 12. 非目标

以下内容不在本次范围：

1. WorkBuddy 云端资料库扩展（federation / 远程 space）。
2. 腾讯微云 / NetDrive 云文件、存储配额、扩容引导。
3. 腾讯文档 SDK 本地 Office 编辑引擎。
4. 分享与上传矩阵（微信 / 企业微信 / 腾讯文档 / 微云 / 乐享 / ima / 项目资产 / 素材库）。
5. Miora / Ardot 画布。
6. 富文本 WYSIWYG Markdown 编辑器（腾讯自研 `smart-doc-editor` 不可复用）。
7. WorkBuddy 遥测与诊断上报。
8. 团队共享资料库。

后续如需其中某项，应单独立项，不混入本次复刻。

---

## 13. 决策记录

| 日期 | 决策 | 结论 |
|---|---|---|
| 2026-10-18 | 是否直接拷贝 WorkBuddy chunk | 否；按规格用 Quin 技术栈重写 |
| 2026-10-18 | 页面布局 | 按 WorkBuddy 资料库截图：内部左栏 + 右侧列表态 / 预览态；视觉走 Quin 体系 |
| 2026-10-18 | Markdown 编辑 | CodeMirror 6 源码编辑 + react-markdown 预览；不做 WYSIWYG |
| 2026-10-18 | Office 引擎 | 复用 Quin 现有 docx-preview / react-xlsx / pptx-renderer |
| 2026-10-18 | 云文件与配额 | 不做；左栏本地化为「搜索 / 最近 / 本地产物 / 我的资料 / 团队空间占位」 |
| 2026-10-18 | 预览形态 | 右侧内容区预览态，不使用弹窗 |
| 2026-10-18 | 体积阈值 | 按 WorkBuddy `preview-size-limit` 原样实现，不额外降低 |
| 2026-10-18 | 文件读取 | 本地文件 URL（`quin-media://` + Range）优先，避免 base64 上限 |
| 2026-10-18 | 图标 | 优先使用现有 `lucide-react`；不引入新图标库 |
| 2026-10-18 | 旧 UI 处理 | `packages/ui/src/library/` 全量重建，仅保留 `libraryTaskBridge.ts` 事件契约 |

---

## 14. 风险与缓解

| 风险 | 影响 | 缓解 |
|---|---|---|
| CodeMirror 6 新增依赖与现有编辑器风格不一致 | 中 | 仅用于资料库 Markdown 编辑；主题接入 Quin 变量；懒加载 |
| react-markdown 管线与聊天 streamdown 管线并存 | 中 | 资料库预览独立懒加载，避免影响聊天；统一消毒策略 |
| 大文件解析内存压力 | 高 | 本地文件 URL + Range；及时释放 Blob/ObjectURL；后续可把 Office 解析移入 Worker；不降低 WorkBuddy 阈值 |
| `quin-media://` 路径授权泄漏 | 高 | 只授权当前打开条目的原件路径；30 分钟 TTL + LRU；不暴露任意路径 |
| drawio 依赖公网 viewer | 中 | 加载失败降级为下载/外部打开；离线环境明确提示 |
| 全量重建资料库 UI 导致现有交互回归 | 高 | P1 先完成布局与列表行为测试，再逐项迁移动作（重命名/移动/删除/添加到任务） |
| 旧 UI 删除后功能缺口 | 高 | P3 完成并通过验收后再删除旧 UI；先保留 `libraryTaskBridge.ts` |
| lucide 图标与 WorkBuddy 彩色图标观感差异 | 低 | 用主题语义色补齐；不引入新图标库 |
| 团队空间只有占位、无后端 | 低 | 明确禁用态与文案；不伪造数据 |

---

## 15. 审核记录

- 2026-10-18：用户审核通过总体方案。
- 补充要求一：**UI 走 Quin 体系，资料库页面布局使用 WorkBuddy。**
- 补充要求二：**v1 能力边界按 WorkBuddy 实现，不额外限制**；体积阈值按 `preview-size-limit` 原样实现。
- 补充要求三：**文件类型图标优先使用现有 lucide，不引入新图标库。**
- 补充要求四：**旧资料库组件中无法复用的全部移除，全新采用新组件。**
- 页面布局最终按 WorkBuddy 截图确定为：内部左栏 + 右侧列表态 / 预览态；不使用预览弹窗。
- 用户明确允许进入 `writing-plans`。
