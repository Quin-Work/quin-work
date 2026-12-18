import { describe, expect, it } from "vitest";
import { defaultMeetingSettings, normalizeMeetingSettings } from "@quin/shared";
import {
  MeetingDetector,
  parseMeetingWindowLines,
  parseTasklistWindows,
  parseWindowsMicrophoneConsumers,
} from "../src/main/meeting/meetingDetection.js";

const WINDOWS_SAMPLE = [
  "HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\CapabilityAccessManager\\ConsentStore\\microphone",
  "    Value    REG_SZ    Allow",
  "HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\CapabilityAccessManager\\ConsentStore\\microphone\\NonPackaged",
  "HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\CapabilityAccessManager\\ConsentStore\\microphone\\NonPackaged\\C:#Program Files#Zoom#bin#Zoom.exe",
  "    LastUsedTimeStart    REG_QWORD    0x1dcd6500",
  "    LastUsedTimeStop     REG_QWORD    0x0",
  "HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\CapabilityAccessManager\\ConsentStore\\microphone\\NonPackaged\\C:#Program Files#Tencent#WeMeet#wemeetapp.exe",
  "    LastUsedTimeStop     REG_QWORD    0x1dcd6501",
  "HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\CapabilityAccessManager\\ConsentStore\\microphone\\NonPackaged\\C:#Windows#System32#notepad.exe",
  "    LastUsedTimeStop     REG_QWORD    0x0",
].join("\r\n");

describe("会议应用检测", () => {
  it("只把 LastUsedTimeStop=0 的应用算作正在使用麦克风", () => {
    expect(parseWindowsMicrophoneConsumers(WINDOWS_SAMPLE)).toEqual([
      "Zoom.exe",
      "notepad.exe",
    ]);
  });

  it("命中内置白名单时返回应用名", async () => {
    const detector = new MeetingDetector({
      readSettings: async () => defaultMeetingSettings(),
      listMicApps: async () => ["notepad.exe", "Zoom.exe"],
    });
    await expect(detector.detect()).resolves.toEqual({ appName: "Zoom.exe", signal: "mic" });
  });

  it("非白名单应用不触发提示", async () => {
    const detector = new MeetingDetector({
      readSettings: async () => defaultMeetingSettings(),
      listMicApps: async () => ["notepad.exe", "CalculatorApp.exe"],
    });
    await expect(detector.detect()).resolves.toBeNull();
  });

  it("用户追加的白名单同样生效", async () => {
    const detector = new MeetingDetector({
      readSettings: async () => ({ ...defaultMeetingSettings(), extraApps: ["MyMeeting.exe"] }),
      listMicApps: async () => ["MyMeeting.exe"],
    });
    await expect(detector.detect()).resolves.toEqual({ appName: "MyMeeting.exe", signal: "mic" });
  });

  it("关闭检测开关后不返回任何命中", async () => {
    const detector = new MeetingDetector({
      readSettings: async () => ({ ...defaultMeetingSettings(), detectEnabled: false }),
      listMicApps: async () => ["Zoom.exe"],
    });
    await expect(detector.detect()).resolves.toBeNull();
  });

  it("检测命令失败时按未检测到处理", async () => {
    const detector = new MeetingDetector({
      readSettings: async () => defaultMeetingSettings(),
      listMicApps: async () => {
        throw new Error("reg not found");
      },
    });
    await expect(detector.detect()).resolves.toBeNull();
  });

  it("按勾选的内置分组过滤（未勾选的应用不提示）", async () => {
    const detector = new MeetingDetector({
      readSettings: async () => ({ ...defaultMeetingSettings(), enabledApps: ["feishu"] }),
      listMicApps: async () => ["Zoom.exe"],
    });
    await expect(detector.detect()).resolves.toBeNull();
  });

  it("勾选的内置分组命中对应关键词", async () => {
    const detector = new MeetingDetector({
      readSettings: async () => ({ ...defaultMeetingSettings(), enabledApps: ["tencent-meeting"] }),
      listMicApps: async () => ["C:/Program Files/Tencent/WeMeet/wemeetapp.exe"],
    });
    await expect(detector.detect()).resolves.toEqual({
      appName: "C:/Program Files/Tencent/WeMeet/wemeetapp.exe",
      signal: "mic",
    });
  });

  it("规范化时丢弃未知的内置分组 id", () => {
    expect(
      normalizeMeetingSettings({ enabledApps: ["zoom", "not-a-real-app"] }).enabledApps,
    ).toEqual(["zoom"]);
    expect(normalizeMeetingSettings({}).enabledApps).toBeUndefined();
  });

  it("窗口标题含会议关键词时作为回退信号（飞书开会不更新麦克风状态）", async () => {
    const detector = new MeetingDetector({
      readSettings: async () => defaultMeetingSettings(),
      listMicApps: async () => [],
      listMeetingWindowApps: async () => ["Feishu.exe"],
    });
    await expect(detector.detect()).resolves.toEqual({
      appName: "Feishu.exe",
      signal: "window",
    });
  });

  it("解析 tasklist CSV：窗口标题带会议/通话的应用", () => {
    const csv = [
      '"Feishu.exe","22680","Console","1","226,548 K","Running","AUT/Aut-Design","0:00:03","飞书会议"',
      '"Feishu.exe","25596","Console","1","17,156 K","Running","AUT/Aut-Design","0:00:00","N/A"',
      '"chrome.exe","67202","Console","1","100,000 K","Running","AUT/Aut-Design","0:00:01","Google Meet - Chrome"',
      '"notepad.exe","67194","Console","1","5,000 K","Running","AUT/Aut-Design","0:00:00","无标题 - 记事本"',
    ].join("\n");
    expect(parseTasklistWindows(csv).sort()).toEqual(["Feishu.exe", "chrome.exe"]);
  });

  it("解析 PowerShell 窗口输出：标题含会议关键词（中文不再乱码）", () => {
    const output = [
      "Feishu|飞书会议",
      "Feishu|飞书",
      "chrome|Google Meet - Chrome",
      "notepad|无标题 - 记事本",
    ].join("\n");
    expect(parseMeetingWindowLines(output).sort()).toEqual(["Feishu", "chrome"]);
  });
});
