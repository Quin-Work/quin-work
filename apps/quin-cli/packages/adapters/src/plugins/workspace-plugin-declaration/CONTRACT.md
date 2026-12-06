# workspace-plugin-declaration

项目 `plugins.dirs` 目录插件的声明摘要与发现准入（规格：文档「项目目录插件信任」）。

不变量：

- 摘要只由插件根键与 manifest、`hooks/hooks.json`、`.mcp.json`、manifest 以路径引用的 Hook/MCP 文件原文决定；
  发现与信任写入都调用本模块，两处对同一插件得到同一摘要。
- 未命中信任记录的项目插件返回 `pending`，调用方必须强制停用，不解析任何组件。
- 本模块只读文件，不执行插件代码，不读写信任记录；信任记录归 `workspace-plugin-trust` 模块。
- 摘要由 bootstrap 在会话启动时预读（Quin 的发现是同步链路），发现侧只做三元比对。
