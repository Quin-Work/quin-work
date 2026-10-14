# 资料库（Library）领域规格

把任务产物与常用材料沉淀为**可搜索、可预览、可再次交给模型**的本地知识空间。
对齐 WorkBuddy「资料库」体验：目录、最近使用、全文搜索、保留原始文件、稳定文本、
固定修订加入对话、条目操作（重命名 / 移动 / 删除 / 添加到任务）。

## 产品规则

1. **空间**：v1 只有个人空间「我的资料」（`~/.luan` 数据根内）。团队共享空间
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
元数据、稳定文本、修订全部归它。UI 只通过服务契约读取与发起命令，不缓存第二份
事实（组件内的树状态仅为渲染投影，刷新即以服务为准）。落盘布局：

```
<dataRoot>/library/            # LUAN_LIBRARY_DIR 可覆盖
  index.json                   # { version, folders, items } 原子写
  items/<itemId>/original.<ext># 原始文件（导入时复制）
  items/<itemId>/text.txt      # 最新稳定文本
  revisions/<itemId>/<revId>.txt  # 不可变修订（revId 含内容哈希）
```

## 接口（ILibraryService，11 个公开方法）

getTree / createFolder / importFromPaths / renameEntry / moveEntry / deleteEntry /
readItemText / recordOpened / snapshotRevision / readRevision / searchLibrary

## 验收场景

- 导入 md/pdf/docx/pptx 后 `getTree` 可见、`readItemText` 返回非空稳定文本（pdf 抽取
  失败时为空且不抛错）。
- 重命名/移动后树即时反映；删除目录连带其子树与落盘目录。
- `snapshotRevision` 两次产生不同 revId（内容变）或相同 revId（内容未变，幂等）。
- 修订读取与当前条目内容解耦：改条目后 `readRevision` 仍返回旧内容。
- 搜索命中名称与正文，snippet 含命中词上下文。

## 迁移边界

首版无历史数据；`index.json` 带 `version` 字段，后续结构变更只追加升级逻辑，
不覆写历史。
