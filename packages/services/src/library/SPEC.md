# 资料库（Library）领域规格

把任务产物与常用材料沉淀为**可搜索、可预览、可再次交给模型**的本地知识空间。
对齐 WorkBuddy「资料库」体验：目录、最近使用、全文搜索、保留原始文件、稳定文本、
固定修订加入对话、条目操作（重命名 / 移动 / 删除 / 添加到任务）。

## 产品规则

1. **空间**：v1 只有个人空间「我的资料」（`~/.quin` 数据根内）。团队共享空间
   依赖尚未落地的团队后端，本 spec 不覆盖；目录结构为它预留 `space` 字段但不实现 UI。
2. **条目（item）**：一个原始文件。导入时**复制**原始文件入库（保留原件），
   并生成「稳定文本」（见下）。支持扩展名：md / txt / html / pdf / docx / pptx
   及纯文本类（json / csv / log）。
3. **目录（folder）**：无限层级树，根目录「我的资料」。条目与目录都可
   重命名 / 移动 / 删除；删除目录递归删除其内容（UI 需确认）。
4. **稳定文本**：检索与模型上下文只使用稳定文本，不读原始文件——保证同一条目
   多次使用时内容一致。生成规则：
   - md / txt / 纯文本类：原文（超上限截断）；
   - html：去 script/style 与标签后留文本；
   - pdf：pdfjs `getTextContent` 逐页拼接（Node 端动态加载，失败降级为空文本，
     预览不受影响）；
   - docx：OOXML `word/document.xml` 的 `<w:t>` 按段落拼接；
   - pptx：OOXML `ppt/slides/slideN.xml` 的 `<a:t>` 按页拼接。
   单条目稳定文本上限 2 MB，超出截断并标记。
5. **固定修订（revision）**：「添加到任务」时先把当前稳定文本快照为不可变修订
   （内容 sha256 命名），对话使用修订内容；之后对条目的编辑/删除**不影响已发送内容**。
6. **最近使用**：条目元数据记录 `lastOpenedAt`（预览或添加到任务时更新）。
7. **搜索**：名称前缀/包含匹配 + 稳定文本全文包含匹配，返回命中片段（snippet）。
   个人量级（数千条）用「索引常驻 + 文本懒加载」即可，不建倒排索引。

## 状态所有者

`LibraryService`（packages/services/src/library）是**唯一**写入方：目录树、条目
元数据、稳定文本、修订、自动收录映射全部归它。UI 只通过服务契约读取与发起命令，不缓存第二份
事实（组件内的树状态仅为渲染投影，刷新即以服务为准）。落盘布局：

```
<dataRoot>/library/            # QUIN_LIBRARY_DIR 可覆盖
  index.json                   # { version, folders, items, autoImports } 原子写
  items/<itemId>/original.<ext># 原始文件（导入时复制）
  items/<itemId>/text.txt      # 最新稳定文本
  revisions/<itemId>/<revId>.txt  # 不可变修订（revId 含内容哈希）
```

## 自动收录任务产物（Quin Work 生成文件，index v3）

Quin Work 任务在 workspace 里生成的文件（文档、表格、演示、PDF、图片、音视频、
Markdown/纯文本/网页等）自动进入资料库「本地产物」，无需手动上传。

- **范围**：只收录用户可消费的产物扩展名白名单（`LIBRARY_AUTO_IMPORT_EXTENSIONS`），
  不收录源码/配置/构建产物；跳过隐藏文件与目录、`node_modules`、`.git`、`dist`、
  `build`、`coverage`、`__pycache__`、虚拟环境等噪声目录，跳过符号链接、空文件与
  超过 `LIBRARY_AUTO_IMPORT_MAX_FILE_BYTES` 的文件。
- **工具产物**：宿主装配了 `IToolArtifactsService` 时，同时收录该工作区会话在 CLI
  artifact store 里的图片 / 视频 / 音频 / PDF / Office 二进制产物（`generate_image`
  等不写工作区）；JSON 工具输出与 checkpoint 不收录。入库名用 `image|video|audio|<kind>-<id 后 8 位>.<ext>`。
- **触发**：资料库视图挂载时按工作区最近任务创建时间回看收录；运行中的任务进入终态
  （`creating` / `streaming` → 其他状态）时再次收录。调用方传 `sinceMs` 作为时间下界。
- **归属**：自动收录条目落在「我的资料」根目录（`rootFolderId`），用户可像普通条目
  一样重命名 / 移动 / 删除 / 收藏。
- **幂等与更新**：index v3 的 `autoImports` 用「工作区 key + 工作区相对路径」记录
  `{ itemId, mtimeMs, size }`。同一源文件未变化不重复导入；源文件被改写且
  `mtimeMs`/`size` 变化时原地刷新已导入条目的原件副本、稳定文本与元数据；用户
  手动删除自动收录条目后，源文件未变化不会被“复活”，源文件再次变化才会重新收录。
- **失败隔离**：单个文件导入失败记录在 `failures` 中，不影响本次其它文件；
  工作区不存在或不可读时返回空结果，不向 UI 抛错。
- **非目标**：不监听工作区常驻文件系统事件；只收敛任务触发 / 打开资料库的时机。
  远端工作区若本机无法读取路径则不收录。

## 接口（ILibraryService）

getTree / createFolder / importFromPaths / createTextItem / updateEntry /
recordOpened / deleteEntry / readItemText / writeItemText / snapshotRevision /
writeItemAsset / readItemAsset / exportItemBundle / searchLibrary /
syncWorkspaceArtifacts

## 验收场景

- 导入 md/pdf/docx/pptx 后 `getTree` 可见、`readItemText` 返回非空稳定文本（pdf 抽取
  失败时为空且不抛错）。
- 重命名/移动后树即时反映；删除目录连带其子树与落盘目录。
- `snapshotRevision` 两次产生不同 revId（内容变）或相同 revId（内容未变，幂等）。
- 修订读取与当前条目内容解耦：改条目后 `readRevision` 仍返回旧内容。
- 搜索命中名称与正文，snippet 含命中词上下文。
- 自动收录：workspace 新建的 md / 图片 / pptx 在 `syncWorkspaceArtifacts` 后可见、
  稳定文本非空；隐藏目录、源码与超过时间下界的旧文件被忽略；同一源文件重复同步不
  产生重复条目，源文件改写后同名条目内容与大小更新，用户删除后未改动的源文件不复活。

## 迁移边界

首版无历史数据；`index.json` 带 `version` 字段，后续结构变更只追加升级逻辑，
不覆写历史。
