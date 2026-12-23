import { describe, expect, it } from "vitest";
import { fitmentError, toFitment } from "@/lib/part-fitment";

const ok = { make: "Dacia", model: "Logan", yearFrom: 2018, yearTo: 2022, engines: ["1.5 dCi 75"] };

describe("seller fitment rows", () => {
  it("accepts a complete row", () => expect(fitmentError(ok)).toBeNull());
  it("requires a model", () => expect(fitmentError({ ...ok, model: "" })).toBe("vehicle"));
  it("rejects a reversed year range", () =>
    expect(fitmentError({ ...ok, yearFrom: 2023 })).toBe("years"));
  it("requires an engine", () => expect(fitmentError({ ...ok, engines: [] })).toBe("engines"));
  it("maps database columns", () =>
    expect(
      toFitment({
        make: "Dacia",
        model: "Logan",
        year_from: 2018,
        year_to: 2022,
        engines: ["1.5 dCi 75"],
      }),
    ).toEqual(ok));
});
