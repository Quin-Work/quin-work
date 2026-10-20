/**
 * 资料库代码预览的语言映射。
 *
 * 扩展名（小写）→ `@pierre/diffs` 接受的语言名；未知扩展名统一回落为 `text`。
 */
const LANGUAGE_BY_EXTENSION: Record<string, string> = {
  js: "javascript", mjs: "javascript", cjs: "javascript",
  ts: "typescript", jsx: "jsx", tsx: "tsx",
  vue: "vue", svelte: "svelte", astro: "astro",
  css: "css", scss: "scss", less: "less", sass: "sass", styl: "stylus",
  html: "html", htm: "html", xhtml: "html", mhtml: "html",
  py: "python", java: "java", go: "go", php: "php", rb: "ruby", rs: "rust",
  cs: "csharp", kt: "kotlin", swift: "swift", dart: "dart", lua: "lua", r: "r", m: "matlab",
  c: "c", cc: "cpp", cpp: "cpp", h: "c", hpp: "cpp", scala: "scala",
  ex: "elixir", exs: "elixir", erl: "erlang", pas: "pascal", vb: "vb", asm: "asm",
  diff: "diff", patch: "diff",
  json: "json", jsonl: "json", yaml: "yaml", yml: "yaml", xml: "xml",
  graphql: "graphql", gql: "graphql", proto: "proto",
  toml: "toml", ini: "ini", env: "dotenv",
  sh: "bash", bash: "bash", zsh: "bash", fish: "fish", bat: "bat", cmd: "bat", ps1: "powershell",
  sql: "sql", dockerfile: "dockerfile", log: "text",
};

/** 把文件扩展名解析为代码高亮语言名。 */
export function resolveLibraryCodeLanguage(extension: string): string {
  return LANGUAGE_BY_EXTENSION[extension.toLowerCase()] ?? "text";
}
