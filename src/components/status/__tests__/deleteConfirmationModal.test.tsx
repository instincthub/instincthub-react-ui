/**
 * DeleteConfirmationModal: wording, the typed-name gate, the redux flow and
 * the button styles.
 *
 * The dialog is shared by every app, so its text must be true for any record.
 * The style tests load the real modal.css. Leadboard loads Tailwind's reset
 * after it, which stripped the buttons and left an enabled Delete looking
 * disabled. jsdom ignores specificity, so that cascade can't be computed here;
 * the last test checks the rules outrank the reset instead.
 */
import { readFileSync } from "fs";
import path from "path";
import React, { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import DeleteConfirmationModal from "../DeleteConfirmationModal";
import { confirmDelete } from "../../lib/redux";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const URL = "https://api.example.com/deals/7/";
const TITLE = "Acme renewal";

const MODAL_CSS = readFileSync(
  path.resolve(__dirname, "../../../assets/css/modals/modal.css"),
  "utf8"
);
const makeStore = () =>
  configureStore({ reducer: { confirmDelete: confirmDelete.reducer } });

let container: HTMLDivElement;
let root: Root;
let store: ReturnType<typeof makeStore>;

const open = (
  payload: object = {},
  props: Partial<React.ComponentProps<typeof DeleteConfirmationModal>> = {}
) => {
  act(() => {
    store.dispatch(
      confirmDelete.actions.set({ url: URL, title: TITLE, ...payload })
    );
    root.render(
      <Provider store={store as any}>
        <DeleteConfirmationModal token="token" {...props} />
      </Provider>
    );
  });
};

const text = () => container.textContent ?? "";
const buttonByText = (label: string) =>
  Array.from(container.querySelectorAll("button")).find(
    (b) => b.textContent === label
  ) as HTMLButtonElement;

const typeName = (value: string) => {
  const input = container.querySelector("input") as HTMLInputElement;
  const setValue = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value"
  )!.set!;
  act(() => {
    setValue.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
};

const submit = async () => {
  await act(async () => {
    container
      .querySelector("form")!
      .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
};

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  store = makeStore();
});

afterEach(() => {
  act(() => {
    root.unmount();
  });
  container.remove();
  document.head.querySelectorAll("style").forEach((s) => s.remove());
  vi.unstubAllGlobals();
});

describe("wording", () => {
  it("uses text that is true for any record", () => {
    open();
    expect(text()).toContain(`This will delete ${TITLE}.`);
    expect(text()).not.toMatch(/repository|feedbacks|schedules|team assoc/i);
  });

  it("still names itemTitle in the default text", () => {
    open({}, { itemTitle: "this deal" });
    expect(text()).toContain("This will delete this deal.");
    expect(text()).toContain(`Please type ${TITLE} to confirm`);
  });

  it("shows the description prop instead of the default", () => {
    open({}, { description: "Its notes are deleted too." });
    expect(text()).toContain("Its notes are deleted too.");
    expect(text()).not.toContain("This will delete");
  });

  it("prefers the description sent with the delete request, as plain text", () => {
    open(
      { description: "Invoices <b>stay</b>." },
      { description: "From the prop." }
    );
    expect(text()).toContain("Invoices <b>stay</b>.");
    expect(text()).not.toContain("From the prop.");
  });

  it("labels the copy control 'Copy name'", () => {
    open();
    expect(container.querySelector(".copy-to-clipboard")!.textContent).toBe(
      "Copy name"
    );
  });
});

describe("typed-name gate", () => {
  it("enables Delete only for the exact name", () => {
    open();
    expect(buttonByText("Delete").disabled).toBe(true);
    typeName("acme renewal");
    expect(buttonByText("Delete").disabled).toBe(true);
    typeName(TITLE);
    expect(buttonByText("Delete").disabled).toBe(false);
    typeName(`${TITLE} `);
    expect(buttonByText("Delete").disabled).toBe(true);
  });

  it("sends nothing when the form is submitted without the name", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    open();
    await submit();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("redux flow", () => {
  it("replaces the value with deleteStatus 204 and the title on success", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ status: 204 });
    vi.stubGlobal("fetch", fetchMock);
    open({ description: "Anything." });
    typeName(TITLE);
    await submit();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(URL);
    expect(store.getState().confirmDelete.value).toEqual({
      deleteStatus: 204,
      title: TITLE,
    });
  });

  it("clears the value on Cancel", () => {
    open();
    act(() => buttonByText("Cancel").click());
    expect(store.getState().confirmDelete.value).toEqual({});
  });
});

describe("button styles", () => {
  beforeEach(() => {
    [
      ":root { --Danger: rgb(234, 95, 94); --Gray: rgb(240, 240, 240); }",
      MODAL_CSS,
    ].forEach((css) => {
      const style = document.createElement("style");
      style.textContent = css;
      document.head.appendChild(style);
    });
  });

  it("keeps padding on both buttons", () => {
    open();
    ["Delete", "Cancel"].forEach((label) => {
      expect(getComputedStyle(buttonByText(label)).padding).toBe("12px 35px");
    });
  });

  it("looks different once the right name is typed", () => {
    open();
    const disabled = getComputedStyle(buttonByText("Delete")).backgroundColor;
    typeName(TITLE);
    const enabled = getComputedStyle(buttonByText("Delete")).backgroundColor;
    expect(enabled).toMatch(/--Danger|234, 95, 94/);
    expect(disabled).toMatch(/--Gray|240, 240, 240/);
  });

  it("sets padding and background with two classes, above any app reset", () => {
    open();
    typeName(TITLE);
    const rules = Array.from(document.styleSheets)
      .flatMap((sheet) => Array.from(sheet.cssRules))
      .filter((rule): rule is CSSStyleRule => "selectorText" in rule);
    ["Delete", "Cancel"].forEach((label) => {
      ["padding", "background-color"].forEach((property) => {
        const selectors = rules
          .filter((rule) => rule.style.getPropertyValue(property))
          .flatMap((rule) => rule.selectorText.split(","))
          .filter((selector) => buttonByText(label).matches(selector));
        const strongest = Math.max(
          0,
          ...selectors.map((s) => (s.match(/\.[\w-]+/g) ?? []).length)
        );
        expect(strongest, `${label} ${property}`).toBeGreaterThanOrEqual(2);
      });
    });
  });
});
