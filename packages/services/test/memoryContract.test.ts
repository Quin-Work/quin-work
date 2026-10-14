import assert from "node:assert/strict";
import test from "node:test";
import { ServiceChannels } from "@luan/shared";
import {
  IMemoryService,
  PROJECT_MEMORY_FILE_CHANGED_ERROR_CODE,
  PROJECT_MEMORY_INDEX_PROTECTED_ERROR_CODE,
  PROJECT_MEMORY_PREVIEW_LIMIT_EXCEEDED_ERROR_CODE,
  PROJECT_MEMORY_TYPES,
  PROJECT_MEMORY_WRITE_FAILED_ERROR_CODE,
} from "../src/memory/memory.js";
import { readProjectMemoryMetadata } from "../src/memory/memoryFrontmatter.js";

/**
 * Project Memory 的**契约面**（`src/memory/memory.ts`，PRD-Luan-Work.md FR-18.M3/M4）。
 *
 * 这个文件里没有函数：类型在运行时被擦除，能被观察到的只有三样东西 ——
 * 服务描述符的频道名、四条错误码字符串、记忆类型的取值白名单。
 * 所以断言都冲着「**改了这个值会不会悄悄弄坏别的包**」去：
 *
 * 1. 频道名必须落在共享通道表里，否则宿主按名字订阅不到这个服务；
 * 2. 三个错误码在 `packages/ui/src/settings/memoryEditing.ts:52-62` 是**按字面量比对**的：
 *    改值不会让 services 编译失败，只会让界面不再认识这个失败（冲突提示退化成通用报错）；
 * 3. 白名单是 frontmatter `type` 的唯一取值域（消费点 `memoryFrontmatter.ts:191`），
 *    且与 core 侧 `MEMORY_RECALL_TYPES` 约定同集合——两处各写一份，只能靠这里钉住。
 *
 * 服务本身的行为（写盘、乐观并发、索引保护）由 `memoryServiceWrite.test.ts` 覆盖，
 * 这里不复述；白名单的接受/拒绝用真实消费点当观察窗口，避免把过滤逻辑在测试里再写一遍。
 */

/** 与 core / services 写出的记忆文件同形，只换 `metadata.type` 一行。 */
function memoryFileWithMetadataType(raw: string): string {
  return [
    "---",
    "name: release-checklist",
    "metadata:",
    `  type: ${raw}`,
    "---",
    "",
    "正文。",
    "",
  ].join("\n");
}

/** 同一形态，但类型写在顶层（`ProjectMemoryMetadata.type` 的兼容面）。 */
function memoryFileWithTopLevelType(raw: string): string {
  return ["---", "name: release-checklist", `type: ${raw}`, "---", "", "正文。", ""].join("\n");
}

test("主路径：记忆服务描述符挂在共享通道表声明的频道上", () => {
  assert.equal(ServiceChannels.Memory, "memory");
  assert.equal(IMemoryService.channelName, ServiceChannels.Memory);
});

test("不变量：描述符运行时只有 channelName，幻影类型不落地且可无损序列化", () => {
  assert.deepEqual(Object.keys(IMemoryService), ["channelName"]);
  assert.equal("_brand" in IMemoryService, false, "幻影字段只该活在类型里");
  assert.deepEqual(JSON.parse(JSON.stringify(IMemoryService)), { channelName: "memory" });
});

test("主路径：四条错误码的字符串与界面里的字面量一致（跨包契约）", () => {
  assert.equal(PROJECT_MEMORY_FILE_CHANGED_ERROR_CODE, "PROJECT_MEMORY_FILE_CHANGED");
  assert.equal(PROJECT_MEMORY_INDEX_PROTECTED_ERROR_CODE, "PROJECT_MEMORY_INDEX_PROTECTED");
  assert.equal(
    PROJECT_MEMORY_PREVIEW_LIMIT_EXCEEDED_ERROR_CODE,
    "PROJECT_MEMORY_PREVIEW_LIMIT_EXCEEDED",
  );
  assert.equal(PROJECT_MEMORY_WRITE_FAILED_ERROR_CODE, "PROJECT_MEMORY_WRITE_FAILED");
});

test("不变量：错误码两两不同且同属一个命名空间", () => {
  const codes = [
    PROJECT_MEMORY_PREVIEW_LIMIT_EXCEEDED_ERROR_CODE,
    PROJECT_MEMORY_FILE_CHANGED_ERROR_CODE,
    PROJECT_MEMORY_INDEX_PROTECTED_ERROR_CODE,
    PROJECT_MEMORY_WRITE_FAILED_ERROR_CODE,
  ];
  assert.equal(new Set(codes).size, codes.length, "界面按码分支，重复就会串味");
  for (const code of codes) {
    assert.match(code, /^PROJECT_MEMORY_[A-Z0-9_]+$/u);
  }
});

test("主路径：类型白名单与 core 侧检索类型同集合、顺序一致", () => {
  assert.deepEqual([...PROJECT_MEMORY_TYPES], ["user", "feedback", "project", "reference"]);
});

test("不变量：白名单无重复、元素都已规整，可直接当取值域用", () => {
  assert.equal(new Set(PROJECT_MEMORY_TYPES).size, PROJECT_MEMORY_TYPES.length);
  for (const type of PROJECT_MEMORY_TYPES) {
    assert.equal(typeof type, "string");
    assert.equal(type, type.trim());
    assert.equal(type.length > 0, true);
    assert.equal(type, type.toLowerCase(), "取值域是小写字面量，混合大小写查不中");
  }
});

test("合法基准：四个合法类型都能被 frontmatter 收下并原样带出", () => {
  for (const type of PROJECT_MEMORY_TYPES) {
    const metadata = readProjectMemoryMetadata(memoryFileWithMetadataType(type));
    assert.equal(metadata.type, type);
    assert.equal(Object.hasOwn(metadata, "type"), true);
  }
});

test("边界与负例：未知取值、大小写变体与非字符串都被丢弃（同形状的合法值见上一条）", () => {
  for (const raw of ["note", "Project", "PROJECT", "123", "null", ""]) {
    const metadata = readProjectMemoryMetadata(memoryFileWithMetadataType(raw));
    assert.equal(metadata.type, undefined, `metadata.type: ${raw} 不该被收下`);
    assert.equal(Object.hasOwn(metadata, "type"), false, "被拒的取值不能留下一个 undefined 键");
  }
  // 首尾空白、引号是 YAML 层的事，白名单拿到的是解析后的值——只做精确匹配，不做大小写或模糊匹配。
  assert.equal(readProjectMemoryMetadata(memoryFileWithMetadataType("project ")).type, "project");
  assert.equal(
    readProjectMemoryMetadata(memoryFileWithMetadataType("  feedback")).type,
    "feedback",
  );
  assert.equal(
    readProjectMemoryMetadata(memoryFileWithMetadataType('"reference"')).type,
    "reference",
  );
});

test("主路径：顶层 type 与 metadata.type 共用同一道白名单", () => {
  assert.equal(
    readProjectMemoryMetadata(memoryFileWithTopLevelType("reference")).type,
    "reference",
  );
  assert.equal(readProjectMemoryMetadata(memoryFileWithTopLevelType('"user"')).type, "user");
  assert.equal(readProjectMemoryMetadata(memoryFileWithTopLevelType("note")).type, undefined);
});
