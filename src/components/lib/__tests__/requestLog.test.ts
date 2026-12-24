import { afterEach, describe, expect, it, vi } from "vitest";

const TOKEN = "tok_never_in_a_log_123";
const SECRET = "sk_never_in_a_log_456";

/** Everything a console call was given, as one searchable string. */
const printed = (spy: { mock: { calls: unknown[][] } }): string =>
  spy.mock.calls
    .map((call) =>
      call
        .map((part) =>
          part instanceof Error ? part.message : JSON.stringify(part)
        )
        .join(" ")
    )
    .join("\n");

const loadInDevelopment = async () => {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("NEXT_PUBLIC_INSTINCTHUB_SKH_KEY", "instincthub-sk-header");
  vi.stubEnv("NEXT_PUBLIC_INSTINCTHUB_SK_HEADER", SECRET);
  return import("../helpFunction");
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("request logging in development", () => {
  it("reqOptions does not print the token or the secret header", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const { reqOptions } = await loadInDevelopment();

    const options = reqOptions("GET", null, TOKEN);

    expect(options.headers).toMatchObject({
      Authorization: `Bearer ${TOKEN}`,
      "instincthub-sk-header": SECRET,
    });
    expect(printed(log)).not.toContain(TOKEN);
    expect(printed(log)).not.toContain(SECRET);
  });

  it("fetchAPI does not print them after an answer", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const { fetchAPI, reqOptions } = await loadInDevelopment();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200 }))
    );

    await fetchAPI(
      vi.fn(),
      "https://api.test/x/",
      reqOptions("POST", JSON.stringify({ password: "pw_never_in_a_log" }), TOKEN, "json"),
      true
    );

    expect(printed(log)).not.toContain(TOKEN);
    expect(printed(log)).not.toContain(SECRET);
    expect(printed(log)).not.toContain("pw_never_in_a_log");
    expect(printed(log)).toContain("POST");
  });

  it("fetchAPI does not print them after a network error", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const { fetchAPI, reqOptions } = await loadInDevelopment();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("offline");
      })
    );

    await fetchAPI(
      vi.fn(),
      "https://api.test/x/",
      reqOptions("GET", null, TOKEN),
      true
    );

    expect(printed(log)).toContain("offline");

    expect(printed(log)).not.toContain(TOKEN);
    expect(printed(log)).not.toContain(SECRET);
  });
});

describe("describeRequest", () => {
  it("keeps the method and header names, and hides every value", async () => {
    const { describeRequest } = await import("../requestLog");

    expect(
      describeRequest({
        method: "PATCH",
        headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify({ a: 1 }),
      })
    ).toEqual({
      method: "PATCH",
      headers: ["Authorization", "Content-Type"],
      body: "present",
    });
  });

  it("copes with no headers, a Headers object and no body", async () => {
    const { describeRequest } = await import("../requestLog");

    expect(describeRequest({ method: "GET", body: null })).toEqual({
      method: "GET",
      headers: [],
      body: "none",
    });
    expect(
      describeRequest({ headers: new Headers({ Authorization: "Bearer x" }) })
    ).toEqual({ method: "GET", headers: ["authorization"], body: "none" });
    expect(describeRequest(undefined)).toEqual({
      method: "GET",
      headers: [],
      body: "none",
    });
  });
});
