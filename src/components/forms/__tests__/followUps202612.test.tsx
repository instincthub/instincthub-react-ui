/**
 * Follow-ups from docs/ui-audit-2026-12.md:
 * - F4 DateInputPicker: the hour/minute boxes ignored typing; new compact variant.
 * - F5 SearchObjectsFromDB: chips, counts, tick list, plain-array onChange.
 */
import React from "react";
import { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DateInputPicker from "../DateInputPicker";
import SearchObjectsFromDB from "../SearchObjectsFromDB";
import { dateProblem, joinValue, nextTwoDigit, quickPicks, splitValue } from "../dateInputUtils";
import { buildSearchUrl, displayTextFor, flattenSelectedArray, isSameItem, toggleSelection } from "../searchObjectsUtils";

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
const setValue = (input: HTMLInputElement, value: string) => {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  act(() => {
    setter.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
};

describe("date input helpers", () => {
  it("splits and joins stored values", () => {
    expect(splitValue("2026-12-01T14:30:00")).toEqual({ date: "2026-12-01", time: "14:30" });
    expect(splitValue("2026-12-01")).toEqual({ date: "2026-12-01", time: "" });
    expect(splitValue("nonsense")).toEqual({ date: "", time: "" });
    expect(joinValue("2026-12-01", "14:30", true)).toBe("2026-12-01T14:30:00");
    expect(joinValue("2026-12-01", "", true)).toBe("2026-12-01T09:00:00");
    expect(joinValue("2026-12-01", "14:30", false)).toBe("2026-12-01");
    expect(joinValue("", "14:30", true)).toBe("");
  });

  it("explains dates outside the limits", () => {
    const limits = { minDate: "2026-12-01", maxDate: "2026-12-31", disabledDates: ["2026-12-25"] };
    expect(dateProblem("2026-12-10", limits)).toBeNull();
    expect(dateProblem("2026-11-30", limits)).toMatch(/on or after 2026-12-01/);
    expect(dateProblem("2027-01-01", limits)).toMatch(/on or before/);
    expect(dateProblem("2026-12-25", limits)).toMatch(/isn't available/);
    expect(dateProblem("2026-13-45", limits)).toMatch(/valid date/);
  });

  it("offers quick picks relative to now, dropping ones outside the limits", () => {
    const now = new Date(2026, 11, 1, 10, 10); // Tuesday 1 Dec 2026, 10:10
    expect(quickPicks(now, true)).toEqual([
      { label: "In 1 hour", value: "2026-12-01T11:30:00" },
      { label: "Tomorrow 09:00", value: "2026-12-02T09:00:00" },
      { label: "Next Monday 09:00", value: "2026-12-07T09:00:00" },
    ]);
    expect(quickPicks(now, false).map((p) => p.value)).toEqual(["2026-12-01", "2026-12-02", "2026-12-07"]);
    expect(quickPicks(now, false, { maxDate: "2026-12-02" }).map((p) => p.label)).toEqual(["Today", "Tomorrow"]);
  });

  it("reads a digit typed into a full two-digit box", () => {
    expect(nextTwoDigit("001", 23)).toBe("01");
    expect(nextTwoDigit("015", 23)).toBe("15");
    expect(nextTwoDigit("159", 23)).toBe("9");
    expect(nextTwoDigit("", 23)).toBe("");
    expect(nextTwoDigit("ab", 23)).toBe("");
    expect(nextTwoDigit("599", 59)).toBe("9");
  });
});

describe("DateInputPicker", () => {
  it("segmented: the hour box accepts typing (it used to ignore every key)", () => {
    const onChange = vi.fn();
    render(<DateInputPicker label="Send at" includeTime value="2026-12-01T00:00:00" onChange={onChange} />);
    const hours = container.querySelector<HTMLInputElement>('[aria-label^="Hours"]')!;
    expect(hours.hasAttribute("maxlength")).toBe(false);
    setValue(hours, "001");
    setValue(hours, "014");
    expect(hours.value).toBe("14");
    expect(onChange).toHaveBeenLastCalledWith("2026-12-01T14:00:00");
  });

  it("compact: native date and time fields that emit the same format", () => {
    const onChange = vi.fn();
    render(<DateInputPicker variant="compact" label="Send at" includeTime value="" onChange={onChange} showQuickPicks={false} />);
    const date = container.querySelector<HTMLInputElement>('input[type="date"]')!;
    const time = container.querySelector<HTMLInputElement>('input[type="time"]')!;
    expect(container.querySelector(".ihub-date-input")).toBeNull();
    setValue(date, "2026-12-03");
    expect(onChange).toHaveBeenLastCalledWith("2026-12-03T09:00:00");
    setValue(time, "16:45");
    expect(onChange).toHaveBeenLastCalledWith("2026-12-03T16:45:00");
  });

  it("compact: quick picks fill the value; clear empties it", () => {
    const onChange = vi.fn();
    render(<DateInputPicker variant="compact" label="Due" value="" onChange={onChange} />);
    const picks = Array.from(container.querySelectorAll<HTMLButtonElement>(".ihub-cdate-pick")).map((b) => b.textContent);
    expect(picks).toEqual(["Today", "Tomorrow", "Next Monday"]);
    act(() => container.querySelector<HTMLButtonElement>(".ihub-cdate-pick")!.click());
    const today = onChange.mock.calls.at(-1)?.[0] as string;
    expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    act(() => container.querySelector<HTMLButtonElement>('[aria-label="Clear date"]')!.click());
    expect(onChange).toHaveBeenLastCalledWith("");
  });

  it("compact: refuses dates outside the limits and says why", () => {
    const onChange = vi.fn();
    render(<DateInputPicker variant="compact" label="Due" value="" minDate="2026-12-10" onChange={onChange} showQuickPicks={false} />);
    setValue(container.querySelector<HTMLInputElement>('input[type="date"]')!, "2026-12-01");
    expect(onChange).not.toHaveBeenCalled();
    expect(container.querySelector('[role="alert"]')?.textContent).toMatch(/on or after 2026-12-10/);
  });
});

describe("SearchObjectsFromDB helpers", () => {
  const a = { id: 1, title: "Ada" };
  const b = { id: 2, title: "Bayo" };

  it("toggles, replaces for single select and respects the limit, always returning a new array", () => {
    const start = [a];
    const added = toggleSelection(start, b);
    expect(added).toEqual([a, b]);
    expect(added).not.toBe(start);
    expect(toggleSelection([a, b], a)).toEqual([b]);
    expect(toggleSelection([a], b, 1)).toEqual([b]);
    expect(toggleSelection([a], b, 2)).toEqual([a, b]);
    expect(toggleSelection([a, b], { id: 3, title: "Chi" }, 2)).toEqual([a, b]);
    expect(toggleSelection([a, b], b, 0, true)).toEqual([a]);
  });

  it("flattens nested selections and matches by id or username", () => {
    expect(flattenSelectedArray([[a, b] as any, a])).toEqual([a, b]);
    expect(isSameItem({ id: 9, username: "ada" }, { id: 4, username: "ada" })).toBe(true);
    expect(isSameItem({ id: "ada" }, { username: "ada" })).toBe(true);
    expect(isSameItem(a, b)).toBe(false);
    expect(displayTextFor({ id: 1, full_name: "Ada L" }, "title")).toBe("Ada L");
  });

  it("encodes the search query", () => {
    expect(buildSearchUrl({ input: "a&b c", searchUrl: "https://x.test/items/", apiHost: "", handle: "h" })).toBe("https://x.test/items/?search=a%26b%20c");
    expect(buildSearchUrl({ input: "q", searchUrl: "https://x.test/items/?type=1", apiHost: "", handle: "h" })).toBe("https://x.test/items/?type=1&search=q");
  });
});

describe("SearchObjectsFromDB", () => {
  const options = [
    { id: 1, title: "Ada Lovelace" },
    { id: 2, title: "Bayo Adeyemi" },
    { id: 3, title: "Chioma Obi" },
  ];

  it("shows selected items as chips with a count, and a tick list", () => {
    render(<SearchObjectsFromDB label="Owners" token="t" handle="h" options={options} selected={[options[0]]} limitSelect={3} onChange={() => undefined} />);
    expect(container.querySelector(".ihub-sodb-count")?.textContent).toBe("1 of 3 selected");
    expect(Array.from(container.querySelectorAll(".ihub-sodb-chip-text")).map((c) => c.textContent)).toEqual(["Ada Lovelace"]);
    const rows = Array.from(container.querySelectorAll('[role="option"]'));
    expect(rows.map((r) => r.getAttribute("aria-selected"))).toEqual(["true", "false", "false"]);
    expect(container.textContent).not.toContain("Selected Options:");
  });

  it("calls onChange and setSelected with plain arrays (never updater functions)", () => {
    const onChange = vi.fn();
    const setSelected = vi.fn();
    render(<SearchObjectsFromDB label="Owners" token="t" handle="h" options={options} selected={[options[0]]} onChange={onChange} setSelected={setSelected} />);
    act(() => container.querySelectorAll<HTMLButtonElement>(".ihub-sodb-row")[1].click());
    expect(onChange).toHaveBeenLastCalledWith([options[0], options[1]]);
    expect(setSelected).toHaveBeenLastCalledWith([options[0], options[1]]);
    act(() => container.querySelector<HTMLButtonElement>('[aria-label="Remove Ada Lovelace"]')!.click());
    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(typeof setSelected.mock.calls.at(-1)?.[0]).toBe("object");
  });

  it("clicking a ticked row unticks it", () => {
    const onChange = vi.fn();
    render(<SearchObjectsFromDB label="Owners" token="t" handle="h" options={options} selected={[options[0]]} onChange={onChange} />);
    act(() => container.querySelector<HTMLButtonElement>(".ihub-sodb-row.is-selected")!.click());
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("blocks new picks at the limit and when disabled", () => {
    const onChange = vi.fn();
    render(<SearchObjectsFromDB label="Owners" token="t" handle="h" options={options} selected={[options[0], options[1]]} limitSelect={2} onChange={onChange} />);
    expect(container.textContent).toContain("Limit reached");
    expect(container.querySelectorAll<HTMLButtonElement>(".ihub-sodb-row")[2].disabled).toBe(true);
    render(<SearchObjectsFromDB label="Owners" token="t" handle="h" options={options} selected={[options[0]]} disabled onChange={onChange} />);
    expect(container.querySelector('[aria-label="Remove Ada Lovelace"]')).toBeNull();
    expect(container.querySelector<HTMLInputElement>('input[type="search"]')!.disabled).toBe(true);
  });

  it("no longer logs debug output on every render", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    render(<SearchObjectsFromDB label="Owners" token="t" handle="h" options={options} selected={[options[0]]} onChange={() => undefined} />);
    expect(log).not.toHaveBeenCalled();
  });
});
