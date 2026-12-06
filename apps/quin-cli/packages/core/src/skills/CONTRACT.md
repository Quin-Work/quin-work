# skill-live-catalog

完整规格见上游 `docs/skills-live-catalog.md`。本文件只钉 Quin 侧的实现边界。

意图：打开的会话跟随 skill 目录变化，模型可见的列表**只追加**，prompt 前缀保持字节稳定。

## 不变量

- 唯一事实是目录快照（`SkillLoadOutcome`）；列表公告与 Skill tool 读同一份，step 内不做 IO。
- 已公告集合**只从有效历史的 `skillsListingDelta` 回放**；没有它的旧记录不计入，升级后补一次完整列表。
- 新增或内容变化的行追加公告；**删除不通知**；已发送的列表不改写（冷恢复、rewind 也不改写）。
- 指纹是「整行」的 sha256 前 16 位，行由 `context/sections/skills.ts` 的 `formatSkillLine` 渲染——首屏整段与增量公告共用同一份渲染，字节才不会漂。
- 两行完全相同（同名同描述同路径）时只公告一次：恢复要求指纹唯一，重复会让记录被判非法并反复重发。
- 会话没有 `Skill` 工具时一律不公告：调不动的列表只会诱导无效调用。
- `skillsListingDelta` 是宽松字段，不新增顶层 source；解析失败只丢这一段。

## 与上游的差异

- 上游把本模块与 adapters 的实时目录一起落；Quin 这一步只落**增量逻辑**（纯函数 + 契约），
  目录侧仍是启动时装配的 `SkillPort`。接线（`SkillPort.currentCatalog`、请求前 flush、
  把列表从 context prefix 改为运行时公告）属于 3.5 的第二块。
