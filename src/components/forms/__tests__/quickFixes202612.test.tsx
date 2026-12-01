/**
 * Quick fixes from the 2026-12 UI audit (docs/ui-audit-2026-12.md).
 *
 * - DateTimePicker: any non-empty `value` re-rendered forever. The value effect
 *   stored a fresh Date each run, which re-created formatDisplayValue (a dep of
 *   the same effect). Leadboard saw router.push swallowed by the loop.
 * - SearchableDropdown: showed a "Select" label when no label was given, and
 *   had no `disabled` prop.
 * - ToggleButton: `labelPosition` is inverted; `labelSide` is the honest prop.
 */
import React from "react";
import { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import DateTimePicker from "../DateTimePicker";
import SearchableDropdown from "../SearchableDropdown";
import ToggleButton from "../ToggleButton";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.restoreAllMocks();
});

const render = (ui: React.ReactElement) => act(() => root.render(ui));

describe("DateTimePicker", () => {
  it("settles after a non-empty value instead of re-rendering forever", () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
    let renders = 0;
    const Probe = () => {
      renders += 1;
      return <DateTimePicker label="Send at" value="2026-12-01T10:30:00" onChange={() => undefined} />;
    };
    render(<Probe />);
    const settled = renders;
    render(<Probe />);
    expect(renders).toBe(settled + 1);
    const loop = errors.mock.calls.some((args: unknown[]) => String(args[0]).includes("Maximum update depth"));
    expect(loop).toBe(false);
    const input = container.querySelector("input") as HTMLInputElement;
    expect(input.value).toContain("2026-12-01");
  });
});

describe("SearchableDropdown", () => {
  const base = { searchUrl: "https://example.test/items/", token: null, name: "item" };

  it("renders no label unless one is given", () => {
    render(<SearchableDropdown {...base} />);
    expect(container.querySelector(".searchable-dropdown__label")).toBeNull();
  });

  it("shows the label it is given", () => {
    render(<SearchableDropdown {...base} label="Owner" />);
    expect(container.querySelector(".searchable-dropdown__label")?.textContent).toBe("Owner");
  });

  it("does not open or clear when disabled", () => {
    const onChange = vi.fn();
    render(<SearchableDropdown {...base} disabled selectedValue="7" selectedLabel="Ada" onChange={onChange} />);
    const trigger = container.querySelector(".searchable-dropdown__trigger") as HTMLElement;
    expect(trigger.getAttribute("aria-disabled")).toBe("true");
    act(() => trigger.click());
    expect(container.querySelector(".searchable-dropdown__menu")).toBeNull();
    expect(container.querySelector(".searchable-dropdown__clear")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("ToggleButton label side", () => {
  const reversed = () => container.querySelector(".ihub-toggle-container")!.classList.contains("ihub-toggle-reverse");

  it("keeps the legacy labelPosition behaviour", () => {
    render(<ToggleButton label="Active" labelPosition="left" />);
    expect(reversed()).toBe(true);
    render(<ToggleButton label="Active" labelPosition="right" />);
    expect(reversed()).toBe(false);
  });

  it("labelSide puts the label where it says and wins over labelPosition", () => {
    render(<ToggleButton label="Active" labelSide="right" labelPosition="right" />);
    expect(reversed()).toBe(true);
    render(<ToggleButton label="Active" labelSide="left" labelPosition="left" />);
    expect(reversed()).toBe(false);
  });
});
