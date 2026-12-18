// @vitest-environment jsdom
// 会议应用多选：摘要行（全部/已选 N 个/未选择）+ 展开后勾选、全选、清空。
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MeetingAppsMultiSelect } from "@/settings/MeetingAppsMultiSelect.js";

function label(id: string, values?: Record<string, string>): string {
  return values?.count ? `${id}:${values.count}` : id;
}

afterEach(cleanup);

describe("会议应用多选", () => {
  it("缺省显示「全部应用」，点开后出现勾选列表与全选/清空", () => {
    render(
      createElement(MeetingAppsMultiSelect, {
        enabledApps: undefined,
        onChange: vi.fn(),
        label,
      }),
    );
    const trigger = screen.getByTestId("meeting-apps-trigger");
    expect(trigger.textContent).toContain("settings.meeting.appsAll");
    expect(screen.queryByTestId("meeting-apps-panel")).toBeNull();

    fireEvent.click(trigger);
    expect(screen.getByTestId("meeting-apps-panel")).toBeTruthy();
    expect(screen.getByText("腾讯会议")).toBeTruthy();
    expect(screen.getByText("settings.meeting.appsClear")).toBeTruthy();
  });

  it("部分选择时摘要显示数量与 chips，清空传出空数组，全选回到 undefined", () => {
    const onChange = vi.fn();
    render(
      createElement(MeetingAppsMultiSelect, {
        enabledApps: ["zoom", "feishu"],
        onChange,
        label,
      }),
    );
    const trigger = screen.getByTestId("meeting-apps-trigger");
    expect(trigger.textContent).toContain("settings.meeting.appsSelected:2");
    expect(trigger.textContent).toContain("Zoom");

    fireEvent.click(trigger);
    fireEvent.click(screen.getByText("settings.meeting.appsClear"));
    expect(onChange).toHaveBeenCalledWith([]);
    fireEvent.click(screen.getByText("settings.meeting.appsSelectAll"));
    expect(onChange).toHaveBeenCalledWith(undefined);
  });

  it("空数组时摘要显示未选择", () => {
    render(
      createElement(MeetingAppsMultiSelect, {
        enabledApps: [],
        onChange: vi.fn(),
        label,
      }),
    );
    expect(screen.getByTestId("meeting-apps-trigger").textContent).toContain(
      "settings.meeting.appsNone",
    );
  });
});
