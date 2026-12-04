import { describe, it, expect, vi } from "vitest";
import { confirmExport } from "../utils/tableExport";

const info = { format: "csv" as const, rows: 42, fileName: "deals" };

describe("confirmExport", () => {
  it("goes ahead when there is no hook", async () => {
    await expect(confirmExport(undefined, info)).resolves.toBe(true);
    await expect(confirmExport({ csv: true }, info)).resolves.toBe(true);
  });

  it("tells the hook the format, rows and file name", async () => {
    const onBeforeExport = vi.fn(() => undefined);
    await expect(confirmExport({ onBeforeExport }, info)).resolves.toBe(true);
    expect(onBeforeExport).toHaveBeenCalledWith(info);
  });

  it("stops when the hook says false, sync or async", async () => {
    await expect(confirmExport({ onBeforeExport: () => false }, info)).resolves.toBe(false);
    await expect(confirmExport({ onBeforeExport: async () => false }, info)).resolves.toBe(false);
    await expect(confirmExport({ onBeforeExport: async () => true }, info)).resolves.toBe(true);
  });

  it("stops when the hook throws", async () => {
    const onBeforeExport = async (): Promise<boolean> => {
      throw new Error("network down");
    };
    await expect(confirmExport({ onBeforeExport }, info)).resolves.toBe(false);
  });
});
