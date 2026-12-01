import { safeButtonHref } from "../../extensions/ButtonBlock";

/** Defaults the ButtonBlock node inserts with. A button still on them has no real link yet. */
export const DEFAULT_BUTTON_LABEL = "Click here";
export const DEFAULT_BUTTON_HREF = "https://";

export interface ButtonPreset {
  id: string;
  name: string;
  bg: string;
  text: string;
}

/** Colour pairs that pass 4.5:1 contrast for the button label. */
export const BUTTON_PRESETS: ButtonPreset[] = [
  { id: "brand", name: "Brand", bg: "#00838F", text: "#FFFFFF" },
  { id: "dark", name: "Dark", bg: "#1A2535", text: "#FFFFFF" },
  { id: "blue", name: "Blue", bg: "#1D4ED8", text: "#FFFFFF" },
  { id: "green", name: "Green", bg: "#15803D", text: "#FFFFFF" },
  { id: "red", name: "Red", bg: "#B91C1C", text: "#FFFFFF" },
  { id: "soft", name: "Soft", bg: "#E6F4F5", text: "#00646D" },
];

/**
 * Result of checking a link. One shape (not a union) so it narrows the same
 * under strict and non-strict compiler settings: `href` is "" when invalid,
 * `error` is "" when valid.
 */
export interface UrlCheck {
  ok: boolean;
  href: string;
  error: string;
}

const pass = (href: string): UrlCheck => ({ ok: true, href, error: "" });
const fail = (error: string): UrlCheck => ({ ok: false, href: "", error });

const BARE_DOMAIN = /^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?([/?#].*)?$/i;

/**
 * Validate what a person typed as a button link. Bare domains get https://,
 * mailto:/tel: and site-relative paths pass, anything else must be a full
 * http(s) URL with a real host.
 */
export function validateButtonUrl(raw: string): UrlCheck {
  const value = (raw || "").trim();
  if (!value || value === DEFAULT_BUTTON_HREF || value === "http://") {
    return fail("Add the page this button opens.");
  }
  if (/\s/.test(value)) return fail("Links can't contain spaces.");
  if (/^mailto:/i.test(value)) {
    return /^mailto:[^@\s]+@[^@\s]+\.[^@\s]+/i.test(value)
      ? pass(value)
      : fail("Enter an email address after mailto:");
  }
  if (/^tel:/i.test(value)) {
    return /^tel:\+?[\d\s().-]{5,}$/i.test(value) ? pass(value) : fail("Enter a phone number after tel:");
  }
  if (value.startsWith("/") && !value.startsWith("//")) return pass(value);

  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : BARE_DOMAIN.test(value) ? `https://${value}` : null;
  if (!candidate) return fail("Enter a full link, like https://example.com");
  try {
    const url = new URL(candidate);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return fail("Use a link that starts with https://");
    }
    if (!url.hostname.includes(".") && url.hostname !== "localhost") {
      return fail("That link is missing its domain (.com, .ng ...).");
    }
  } catch {
    return fail("Enter a full link, like https://example.com");
  }
  return safeButtonHref(candidate) === "#" ? fail("That link isn't allowed.") : pass(candidate);
}

/** True when the button would send readers nowhere useful. */
export function hasMissingLink(href: unknown): boolean {
  if (typeof href !== "string") return true;
  return !validateButtonUrl(href).ok;
}

function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const full = m[1].length === 3 ? m[1].split("").map((c) => c + c).join("") : m[1];
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number];
}

function luminance([r, g, b]: [number, number, number]): number {
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG contrast ratio of two hex colours, or null when either isn't a hex value. */
export function contrastRatio(a: string, b: string): number | null {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  if (!ca || !cb) return null;
  const [hi, lo] = [luminance(ca), luminance(cb)].sort((x, y) => y - x);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

/** Preset matching the current colours, if any. */
export function matchPreset(bg: string, text: string): ButtonPreset | undefined {
  return BUTTON_PRESETS.find((p) => p.bg.toLowerCase() === (bg || "").toLowerCase() && p.text.toLowerCase() === (text || "").toLowerCase());
}
