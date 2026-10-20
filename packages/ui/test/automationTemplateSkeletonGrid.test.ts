// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { AutomationTemplateSkeletonGrid } from "@/settings/AutomationTemplateSkeletonGrid.js";

describe("AutomationTemplateSkeletonGrid", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders four template-card skeletons as two desktop rows by default", () => {
    const view = render(
      createElement(AutomationTemplateSkeletonGrid, {
        label: "Loading templates",
      }),
    );
    const grid = view.getByRole("status");
    const cards = grid.querySelectorAll<HTMLElement>("[data-automation-template-skeleton-card]");

    expect(grid.textContent).toContain("Loading templates");
    expect(grid.classList.contains("grid-cols-1")).toBe(true);
    expect(grid.classList.contains("sm:grid-cols-2")).toBe(true);
    expect(cards).toHaveLength(4);
    for (const card of cards) {
      expect(card.classList.contains("min-h-[114px]")).toBe(true);
      expect(card.classList.contains("motion-safe:animate-pulse")).toBe(true);
    }
  });

  it("renders six compact skeletons in three columns for the scheduled template wall", () => {
    const view = render(
      createElement(AutomationTemplateSkeletonGrid, {
        label: "Loading templates",
        columns: 3,
        compact: true,
      }),
    );
    const grid = view.getByRole("status");
    const cards = grid.querySelectorAll<HTMLElement>("[data-automation-template-skeleton-card]");

    expect(grid.classList.contains("lg:grid-cols-3")).toBe(true);
    expect(cards).toHaveLength(6);
    for (const card of cards) {
      expect(card.classList.contains("min-h-[72px]")).toBe(true);
      expect(card.classList.contains("bg-card")).toBe(true);
    }
  });
});
