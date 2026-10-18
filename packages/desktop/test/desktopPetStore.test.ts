import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createDesktopPetStore } from "../src/main/desktopPet/desktopPetStore.js";

test("缺失文件时返回默认值", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "quin-pet-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const store = createDesktopPetStore(join(dir, "desktop-pet.json"));
  assert.deepEqual(store.get(), { introCompleted: false });
});

test("patch 原子写入并可重新读取", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "quin-pet-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "desktop-pet.json");
  const store = createDesktopPetStore(file);
  store.patch({ introCompleted: true });
  const raw = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(raw.introCompleted, true);
  assert.equal(createDesktopPetStore(file).get().introCompleted, true);
});

test("损坏 JSON 回退默认值", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "quin-pet-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "desktop-pet.json");
  writeFileSync(file, "{oops");
  assert.deepEqual(createDesktopPetStore(file).get(), { introCompleted: false });
});

test("非法 bounds 被丢弃", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "quin-pet-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "desktop-pet.json");
  writeFileSync(file, '{"introCompleted":false,"bounds":{"displayId":"bad"}}');
  assert.deepEqual(createDesktopPetStore(file).get(), { introCompleted: false });
});

test("多次 patch 后 bounds 与 introCompleted 均持久化", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "quin-pet-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "desktop-pet.json");
  const store = createDesktopPetStore(file);
  const bounds = { displayId: 1, x: 10, y: 20, width: 240, height: 240 };
  store.patch({ bounds });
  store.patch({ introCompleted: true });

  const reloaded = createDesktopPetStore(file).get();
  assert.deepEqual(reloaded, { introCompleted: true, bounds });
});
