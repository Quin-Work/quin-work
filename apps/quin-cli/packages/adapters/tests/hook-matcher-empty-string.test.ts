import { expect, it } from "vitest";
import { hookMatcherSchema, hooksSchema } from "../src/config/schema.js";

/**
 * 旧配置用空串表示“无筛选”。修复前 `z.string().min(1)` 会让整份用户配置失效——
 * 一条历史遗留的 `"matcher": ""` 就把同文件的模型、权限、MCP 一起拖没。
 */
it("normalizes an empty matcher to absent", () => {
  const parsed = hookMatcherSchema.parse({
    matcher: "",
    hooks: [{ type: "command", command: "echo hi" }],
  });
  expect(parsed.matcher).toBeUndefined();
});

it("keeps a non-empty matcher as written", () => {
  const parsed = hookMatcherSchema.parse({
    matcher: "Bash",
    hooks: [{ type: "command", command: "echo hi" }],
  });
  expect(parsed.matcher).toBe("Bash");
});

it("accepts an empty matcher inside a full hooks block", () => {
  const parsed = hooksSchema.parse({
    events: { PreToolUse: [{ matcher: "", hooks: [{ type: "command", command: "echo hi" }] }] },
  });
  expect(parsed.events?.PreToolUse?.[0]?.matcher).toBeUndefined();
});
