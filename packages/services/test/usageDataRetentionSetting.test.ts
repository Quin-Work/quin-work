import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

const originalHome = process.env.HOME;
const originalDesktopHome = process.env.QUIN_DESKTOP_HOME_DIR;
const tempHomes: string[] = [];

function makeTempHome(): string {
  const home = mkdtempSync(join(tmpdir(), "quin-usage-retention-home-"));
  tempHomes.push(home);
  return home;
}

function settingsFile(home: string): string {
  return join(home, ".quin", "v2", "setting.json");
}

async function createSettingServiceInHome(home: string) {
  process.env.HOME = home;
  delete process.env.QUIN_DESKTOP_HOME_DIR;
  vi.resetModules();
  const mod = await import("../src/setting/settingService.js");
  return mod.createSettingService();
}

afterEach(() => {
  process.env.HOME = originalHome;
  if (originalDesktopHome === undefined) {
    delete process.env.QUIN_DESKTOP_HOME_DIR;
  } else {
    process.env.QUIN_DESKTOP_HOME_DIR = originalDesktopHome;
  }
  while (tempHomes.length > 0) {
    const home = tempHomes.pop();
    if (home) rmSync(home, { recursive: true, force: true });
  }
});

describe("usageDataRetentionDays setting", () => {
  it("默认永久保留（null），旧设置缺键也按 null", async () => {
    const home = makeTempHome();
    const service = await createSettingServiceInHome(home);

    expect((await service.get()).usageDataRetentionDays).toBeNull();

    mkdirSync(join(home, ".quin", "v2"), { recursive: true });
    writeFileSync(settingsFile(home), JSON.stringify({ locale: "zh-CN" }));
    expect((await service.get()).usageDataRetentionDays).toBeNull();
  });

  it("持久化有限天数，并可在改回永久时写回 null", async () => {
    const home = makeTempHome();
    const service = await createSettingServiceInHome(home);

    await service.update({ usageDataRetentionDays: 30 });
    expect((await service.get()).usageDataRetentionDays).toBe(30);
    expect(JSON.parse(readFileSync(settingsFile(home), "utf-8")).usageDataRetentionDays).toBe(30);

    await service.update({ usageDataRetentionDays: null });
    expect((await service.get()).usageDataRetentionDays).toBeNull();
    expect(JSON.parse(readFileSync(settingsFile(home), "utf-8")).usageDataRetentionDays).toBeNull();
  });

  it("拒绝非正数/小数天数，保留永久语义只接受 null 或正整数", async () => {
    const home = makeTempHome();
    const service = await createSettingServiceInHome(home);

    await expect(service.update({ usageDataRetentionDays: 0 })).rejects.toThrow();
    await expect(service.update({ usageDataRetentionDays: 30.5 })).rejects.toThrow();
    expect((await service.get()).usageDataRetentionDays).toBeNull();
  });
});
