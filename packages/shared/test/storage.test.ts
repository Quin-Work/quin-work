import assert from "node:assert/strict";
import test from "node:test";

import type { StorageRootId, StorageRootUsage, StorageVolume } from "../src/storage.js";
import {
  STORAGE_CATEGORY_IDS,
  STORAGE_MORE_ENTRIES_PATH,
  groupStorageRootsByVolume,
} from "../src/storage.js";

/**
 * 资源管理器「存储」tab 的共享契约面 `storage.ts`。
 *
 * 这个文件里绝大多数名字是纯类型（快照、清理请求/结果、命令面），编译后不留值；
 * 能被执行的部分只有三样：两个常量与一个纯函数。它们各自都被下游按**字面量**消费：
 *
 * - `STORAGE_CATEGORY_IDS` 的顺序就是快照 `categories` 的顺序（服务层 `snapshot()` 直接 map 这个数组），
 *   顺序变了 UI 的类别列表就跟着重排；
 * - `STORAGE_MORE_ENTRIES_PATH` 会被当作折叠项的 `relativePath` 写进快照，因此必须是同一个字符，
 *   「省略号」到底是 U+2026 还是一个点/三个点，只有断言能钉住；
 * - `groupStorageRootsByVolume` 决定磁盘卡片的分组与排序，直接影响用户看到的「哪几个根合在一张卡上」。
 *
 * 夹具里的路径都是占位字符串（不触碰真实文件系统），断言只针对分组结果这一可观察输出。
 */

const DEFAULT_MOUNT_POINT = "/mnt/volume";

function volume(deviceId: string, mountPoint: string = DEFAULT_MOUNT_POINT): StorageVolume {
  return { deviceId, mountPoint, totalBytes: 1_000, freeBytes: 400 };
}

/** `deviceId: null` 表示 statfs 探测失败（volume 为 null）的根。 */
function root(
  path: string,
  bytes: number,
  options: { id?: StorageRootId; deviceId?: string | null; fileCount?: number } = {},
): StorageRootUsage {
  const deviceId = options.deviceId ?? null;
  return {
    id: options.id ?? "home",
    path,
    volume: deviceId === null ? null : volume(deviceId),
    bytes,
    fileCount: options.fileCount ?? 1,
    categories: [],
  };
}

test("类别清单：11 类按固定顺序排列且互不重复", () => {
  assert.deepEqual(
    [...STORAGE_CATEGORY_IDS],
    [
      "sessionStore",
      "subagentTranscripts",
      "toolOutputs",
      "modelTrajectory",
      "devTraces",
      "logs",
      "backups",
      "exports",
      "runtimes",
      "config",
      "other",
    ],
  );
  assert.equal(new Set(STORAGE_CATEGORY_IDS).size, STORAGE_CATEGORY_IDS.length);
  for (const id of STORAGE_CATEGORY_IDS) {
    assert.equal(id.trim(), id);
    assert.notEqual(id.length, 0);
  }
});

test("折叠占位路径是单个省略号字符 U+2026，不是三个点", () => {
  assert.equal(STORAGE_MORE_ENTRIES_PATH, "…");
  assert.deepEqual(
    [...STORAGE_MORE_ENTRIES_PATH].map((char) => char.codePointAt(0)),
    [0x2026],
  );
  assert.notEqual(STORAGE_MORE_ENTRIES_PATH, "...");
  assert.notEqual(STORAGE_MORE_ENTRIES_PATH, "\u2026\u2026");
});

test("同 deviceId 的根合并为一组：key 带 dev 前缀，bytes 求和，组内保持输入顺序", () => {
  const first = root("/home/u/.luan", 300, { id: "home", deviceId: "662", fileCount: 3 });
  const second = root("/data/.luan", 50, { id: "dataBaseDir", deviceId: "662", fileCount: 1 });

  const groups = groupStorageRootsByVolume([first, second]);

  assert.equal(groups.length, 1);
  assert.equal(groups[0]?.key, "dev:662");
  assert.equal(groups[0]?.bytes, 350);
  assert.deepEqual(
    groups[0]?.roots.map((item) => item.path),
    ["/home/u/.luan", "/data/.luan"],
  );
});

test("同 deviceId 但 mountPoint 不同的根仍合并，组的 volume 取组内第一个根", () => {
  const first = root("/a", 10, { deviceId: "9" });
  first.volume = volume("9", "/mnt/first");
  const second = root("/b", 20, { deviceId: "9" });
  second.volume = volume("9", "/mnt/second");

  const groups = groupStorageRootsByVolume([first, second]);

  assert.equal(groups.length, 1);
  assert.equal(groups[0]?.bytes, 30);
  assert.equal(groups[0]?.volume?.deviceId, "9");
  assert.equal(groups[0]?.volume?.mountPoint, "/mnt/first");
});

test("探测失败的根各自成一组：key 带 path 前缀，volume 为 null", () => {
  const failedA = root("/vol-a/.luan", 900, { deviceId: null });
  const failedB = root("/vol-b/.luan", 30, { id: "dataBaseDir", deviceId: null });

  const groups = groupStorageRootsByVolume([failedA, failedB]);

  assert.equal(groups.length, 2);
  assert.deepEqual(groups.map((group) => group.key).sort(), [
    "path:/vol-a/.luan",
    "path:/vol-b/.luan",
  ]);
  for (const group of groups) {
    assert.equal(group.volume, null);
    assert.equal(group.roots.length, 1);
  }
});

test("组按 bytes 降序排列；bytes 相同时保持首次出现的顺序", () => {
  const small = root("/small", 5, { deviceId: "3" });
  const large = root("/large", 100, { deviceId: "4" });
  const largeFailed = root("/large-failed", 100, { deviceId: null });

  const groups = groupStorageRootsByVolume([small, large, largeFailed]);

  assert.deepEqual(
    groups.map((group) => group.key),
    ["dev:4", "path:/large-failed", "dev:3"],
  );
});

test("空输入得到空分组，不抛错也不补空组", () => {
  assert.deepEqual(groupStorageRootsByVolume([]), []);
});

test("分组不改动入参数组，也不改动入参对象", () => {
  const first = root("/home/u/.luan", 300, { deviceId: "1", fileCount: 3 });
  const second = root("/data/.luan", 50, { id: "dataBaseDir", deviceId: "1" });
  const failed = root("/vol/.luan", 900, { id: "dataBaseDir", deviceId: null });
  const roots = [first, second, failed];
  const snapshot = structuredClone(roots);

  groupStorageRootsByVolume(roots);

  assert.deepEqual(roots, snapshot);
  assert.deepEqual(
    roots.map((item) => item.path),
    ["/home/u/.luan", "/data/.luan", "/vol/.luan"],
  );
  assert.equal(first.bytes, 300);
  assert.equal(first.volume?.mountPoint, DEFAULT_MOUNT_POINT);
});

test("负例：path 前缀与 dev 前缀是两个命名空间，路径字符串撞上 deviceId 也不会并组", () => {
  const sameDeviceA = root("/x", 10, { deviceId: "x" });
  const sameDeviceB = root("/y", 20, { id: "dataBaseDir", deviceId: "x" });
  assert.equal(groupStorageRootsByVolume([sameDeviceA, sameDeviceB]).length, 1);

  const failedNoVolume = root("/x", 10, { deviceId: null });
  const withVolume = root("/y", 20, { id: "dataBaseDir", deviceId: "/x" });

  const groups = groupStorageRootsByVolume([failedNoVolume, withVolume]);

  assert.equal(groups.length, 2);
  assert.deepEqual(groups.map((group) => group.key).sort(), ["dev:/x", "path:/x"]);
  assert.equal(groups.find((group) => group.key === "path:/x")?.volume, null);
  assert.equal(groups.find((group) => group.key === "path:/x")?.bytes, 10);
  assert.equal(groups.find((group) => group.key === "dev:/x")?.bytes, 20);
});

test("负例：探测失败的根不会被计入任何同卷组，即使另一个根报告的是同一个 deviceId", () => {
  const healthy = root("/data/.luan", 700, { deviceId: "5" });
  const healthyPeer = root("/home/u/.luan", 300, { deviceId: "5" });
  assert.equal(groupStorageRootsByVolume([healthy, healthyPeer])[0]?.bytes, 1_000);

  const failed = root("/vol/.luan", 900, { id: "dataBaseDir", deviceId: null });

  const groups = groupStorageRootsByVolume([healthy, healthyPeer, failed]);

  assert.deepEqual(
    groups.map((group) => group.key),
    ["dev:5", "path:/vol/.luan"],
  );
  assert.equal(groups[0]?.bytes, 1_000);
  assert.equal(groups[1]?.roots.length, 1);
  assert.equal(groups[1]?.roots[0]?.path, "/vol/.luan");
});
