// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  entryPlanList: "coding_plan__personal_lite,start_plan__start",
  status: "ready" as "ready" | "loading" | "error",
  retry: vi.fn(),
  renderedTargets: [] as Array<
    | {
        providerId: string;
        initialAudience?: "personal" | "team";
      }
    | undefined
  >,
  onOpenResult: undefined as undefined | ((opened: boolean) => void),
}));

vi.mock("@/hooks/useCodingPlanEntryPlanList.js", () => ({
  useCodingPlanEntryPlanList: () => ({
    entryPlanList: h.entryPlanList,
    status: h.status,
    retry: h.retry,
  }),
}));

vi.mock("@/settings/CodingPlanUpgradeDialog.js", () => ({
  CodingPlanUpgradeDialog: ({
    target,
    onOpenResult,
  }: {
    onOpenResult?: (opened: boolean) => void;
    target?: {
      providerId: string;
      initialAudience?: "personal" | "team";
    };
  }) => {
    h.renderedTargets.push(target);
    h.onOpenResult = onOpenResult;
    return null;
  },
}));

import {
  CodingPlanUpgradeDialogProvider,
  useCodingPlanUpgradeDialog,
} from "@/settings/CodingPlanUpgradeDialogProvider.js";

const idleTimeTarget = {
  providerId: "zai-coding-plan",
  initialAudience: "personal",
} as const;

function Launcher({ loginVersion }: { loginVersion: number }) {
  const { openCodingPlanUpgrade } = useCodingPlanUpgradeDialog();
  return createElement(
    "button",
    {
      type: "button",
      "data-login-version": loginVersion,
      onClick: () => openCodingPlanUpgrade(idleTimeTarget),
    },
    "Upgrade",
  );
}

afterEach(() => {
  cleanup();
  h.status = "ready";
  h.renderedTargets.length = 0;
});

describe("CodingPlanUpgradeDialogProvider", () => {
  it.each([true, false])("observes opening result %s once", (opened) => {
    const result = vi.fn();
    function ObservedLauncher() {
      const { openCodingPlanUpgrade } = useCodingPlanUpgradeDialog();
      return createElement(
        "button",
        {
          onClick: () =>
            openCodingPlanUpgrade(
              { providerId: "builtin:bigmodel-coding-plan" },
              { signal: new AbortController().signal, onResult: result },
            ),
        },
        "Observed",
      );
    }
    render(createElement(CodingPlanUpgradeDialogProvider, null, createElement(ObservedLauncher)));
    fireEvent.click(screen.getByText("Observed"));
    expect(result).not.toHaveBeenCalled();
    h.onOpenResult?.(opened);
    h.onOpenResult?.(opened);
    expect(result).toHaveBeenCalledExactlyOnceWith(opened);
  });
  it("aborts an observed opening and ignores late ready", () => {
    const signal = new AbortController();
    const result = vi.fn();
    function ObservedLauncher() {
      const { openCodingPlanUpgrade } = useCodingPlanUpgradeDialog();
      return createElement(
        "button",
        {
          onClick: () =>
            openCodingPlanUpgrade(
              { providerId: "builtin:bigmodel-coding-plan" },
              { signal: signal.signal, onResult: result },
            ),
        },
        "Observed",
      );
    }
    render(createElement(CodingPlanUpgradeDialogProvider, null, createElement(ObservedLauncher)));
    fireEvent.click(screen.getByText("Observed"));
    signal.abort();
    h.onOpenResult?.(true);
    expect(result).toHaveBeenCalledExactlyOnceWith(false);
  });
  it.each(["loading", "error"] as const)("blocks direct calls while inventory is %s", (status) => {
    h.status = status;
    const view = render(
      createElement(
        CodingPlanUpgradeDialogProvider,
        null,
        createElement(Launcher, { loginVersion: 0 }),
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "Upgrade" }));
    expect(h.renderedTargets.at(-1)).toBeUndefined();
    h.status = "ready";
    view.rerender(
      createElement(
        CodingPlanUpgradeDialogProvider,
        null,
        createElement(Launcher, { loginVersion: 1 }),
      ),
    );
    expect(h.renderedTargets.at(-1)).toBeUndefined();
    fireEvent.click(screen.getByRole("button", { name: "Upgrade" }));
    expect(h.renderedTargets.at(-1)).toEqual(idleTimeTarget);
  });

  it("keeps the idle-time upgrade target when OAuth login rerenders the app", () => {
    const view = render(
      createElement(
        CodingPlanUpgradeDialogProvider,
        null,
        createElement(Launcher, { loginVersion: 0 }),
      ),
    );

    fireEvent.click(screen.getByRole("button", { name: "Upgrade" }));
    expect(h.renderedTargets.at(-1)).toEqual(idleTimeTarget);

    // OAuth callback 会刷新用户与购买凭据并触发 Root 重渲染，但不应重建 provider。
    view.rerender(
      createElement(
        CodingPlanUpgradeDialogProvider,
        null,
        createElement(Launcher, { loginVersion: 1 }),
      ),
    );

    expect(h.renderedTargets.at(-1)).toEqual(idleTimeTarget);
    expect(h.renderedTargets.at(-1)?.providerId).toBe("zai-coding-plan");
    fireEvent.click(screen.getByRole("button", { name: "Upgrade" }));
    expect(h.renderedTargets.at(-1)?.providerId).toBe("zai-coding-plan");
  });
});
