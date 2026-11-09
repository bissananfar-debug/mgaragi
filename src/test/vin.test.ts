import { describe, expect, it } from "vitest";
import { decodeVin } from "@/lib/vin";

describe("decodeVin", () => {
  it("decodes a Dacia VIN with year code M as 2021", () => {
    expect(decodeVin("UU1 4SDAG4 MD123456")).toMatchObject({ ok: true, vin: "UU14SDAG4MD123456", make: "Dacia", year: 2021 });
  });
  it("decodes Renault WMI VF1 and year code T as 2026", () => {
    const r = decodeVin("vf1rjb00xt1234567");
    expect(r.ok && r.make).toBe("Renault");
    expect(r.ok && r.year).toBe(2026);
  });
  it("maps year code 5 to 2005", () => {
    const r = decodeVin("VF3XXXXXX51234567");
    expect(r.ok && r.year).toBe(2005);
  });
  it("rejects VINs that are not 17 characters", () => {
    expect(decodeVin("UU14SDAG4MD12")).toEqual({ ok: false, error: "length" });
  });
  it("rejects the forbidden letters I, O and Q", () => {
    expect(decodeVin("UU14SDAG4OD123456")).toEqual({ ok: false, error: "chars" });
  });
  it("returns null make for an unknown manufacturer", () => {
    const r = decodeVin("ZZZ4SDAG4MD123456");
    expect(r.ok && r.make).toBeNull();
  });
});
