import { PRODUCTS } from "./fixtures/demo";
import { describe, expect, it } from "vitest";
import { fitsVehicle, isValidVehicle, type Product, type Vehicle } from "@/lib/data";
import { searchCatalog } from "@/lib/catalog-search";

const logan: Vehicle = { year: 2020, make: "Dacia", model: "Logan", engine: "1.5 dCi 75" };
function product(id: string): Product {
  const found = PRODUCTS.find((p) => p.id === id);
  if (!found) throw new Error(`Missing fixture ${id}`);
  return found;
}
const ids = (q: string) => searchCatalog(PRODUCTS, { q }, null).map((p) => p.id);

describe("OEM and text search", () => {
  it.each(PRODUCTS)("finds exact OEM for $id", (p) => expect(ids(p.oem)).toContain(p.id));
  it.each(["5PXW225400", "5px-w2254-00", "5PX W2254 00", "OEM: 5PX–W2254–00"])("normalizes reference %s", (q) => expect(ids(q)).toEqual(["p7"]));
  it("accepts Arabic digits", () => expect(ids("٤١٠٦٠٨٤٨١R")).toEqual(["p1"]));
  it("accepts Persian digits", () => expect(ids("۴۱۰۶۰۸۴۸۱R")).toEqual(["p1"]));
  it("normalizes slash-separated tyre references", () => expect(ids("195 65 R15")).toEqual(["p11"]));
  it("finds partial references", () => expect(ids("W2254")).toEqual(["p7"]));
  it("finds French text without accents and in any word order", () => expect(ids("huile filtre")).toEqual(["p4"]));
  it("finds Arabic text", () => expect(ids("فلتر الزيت")).toEqual(["p4"]));
  it("finds punctuated brands", () => expect(ids("Mann Filter")).toEqual(["p4"]));
  it("does not match punctuation-only queries", () => expect(ids("---")).toEqual([]));
  it("does not match an unknown OEM", () => expect(ids("999999999XYZ")).toEqual([]));
  it("keeps all results for whitespace-only input", () => expect(ids("   ")).toHaveLength(12));
  it("ranks exact OEM before partial matches", () => {
    const exact = product("p7");
    const partial = { ...exact, id: "partial", oem: `${exact.oem}-99` };
    expect(searchCatalog([partial, exact], { q: exact.oem }, logan).map((p) => p.id)).toEqual(["p7", "partial"]);
  });
  it("combines category, condition and reference filters", () => {
    expect(searchCatalog(PRODUCTS, { q: "5PXW225400", cat: "moto", cond: "adaptable" }, null).map((p) => p.id)).toEqual(["p7"]);
    expect(searchCatalog(PRODUCTS, { q: "5PXW225400", cat: "engine" }, null)).toEqual([]);
  });
});

describe("Conservative vehicle compatibility", () => {
  const verified: Product = { ...product("p1"), verifiedFitments: [{ make: "Dacia", model: "Logan", yearFrom: 2018, yearTo: 2022, engines: ["1.5 dCi 75"] }] };
  it("does not confirm a legacy model-only match", () => expect(fitsVehicle(product("p3"), logan)).toBeNull());
  it("does not call a tyre universal for cars or motorcycles", () => {
    expect(fitsVehicle(product("p11"), logan)).toBeNull();
    expect(fitsVehicle(product("p11"), { year: 2020, make: "Yamaha", model: "MT-07", engine: "689cc" })).toBeNull();
  });
  it("rejects unlisted models", () => expect(fitsVehicle(product("p7"), logan)).toBe(false));
  it("requires a selected vehicle", () => expect(fitsVehicle(verified, null)).toBeNull());
  it("confirms an explicit engine and year match", () => expect(fitsVehicle(verified, logan)).toBe(true));
  it.each([2018, 2022])("includes year boundary %s", (year) => expect(fitsVehicle(verified, { ...logan, year })).toBe(true));
  it.each([2017, 2023])("rejects out-of-range year %s", (year) => expect(fitsVehicle(verified, { ...logan, year })).toBe(false));
  it("rejects the wrong engine on the same model", () => expect(fitsVehicle(verified, { ...logan, engine: "1.6 MPI" })).toBe(false));
  it("treats malformed persisted vehicles as unknown", () => expect(fitsVehicle(verified, { ...logan, engine: "" })).toBeNull());
  it("fit-only never includes unknown or incompatible parts", () => expect(searchCatalog([product("p3"), product("p7"), verified], { fit: true }, logan).map((p) => p.id)).toEqual(["p1"]));
  it("fit-only without a vehicle has no results", () => expect(searchCatalog(PRODUCTS, { fit: true }, null)).toEqual([]));
  it("accepts 2026 and rejects incomplete selections", () => {
    expect(isValidVehicle({ ...logan, year: 2026 })).toBe(true);
    expect(isValidVehicle({ ...logan, year: 0 })).toBe(false);
    expect(isValidVehicle({ ...logan, make: "" })).toBe(false);
  });
});