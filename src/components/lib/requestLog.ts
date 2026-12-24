/**
 * What is safe to print about a request while debugging: the method, the
 * names of its headers and whether it has a body. Header values and the body
 * are left out because they carry access tokens, secret keys and passwords,
 * and a development log ends up in terminals, screen shares and bug reports.
 */
export interface RequestDescription {
  method: string;
  headers: string[];
  body: "present" | "none";
}

const headerNames = (headers: RequestInit["headers"] | undefined): string[] => {
  if (!headers) return [];
  if (typeof Headers !== "undefined" && headers instanceof Headers) {
    const names: string[] = [];
    headers.forEach((_value, name) => names.push(name));
    return names;
  }
  if (Array.isArray(headers)) return headers.map(([name]) => name);
  return Object.keys(headers);
};

export const describeRequest = (
  options: RequestInit | null | undefined
): RequestDescription => ({
  method: options?.method || "GET",
  headers: headerNames(options?.headers),
  body: options?.body ? "present" : "none",
});
