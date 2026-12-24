import { PRODUCTS } from "./fixtures/demo";
import { describe, expect, it } from "vitest";
import { fitsVehicle, type Product, type Vehicle } from "@/lib/data";
import { mayFit, treeItems } from "@/lib/part-tree";

const logan: Vehicle = { year: 2020, make: "Dacia", model: "Logan", engine: "1.5 dCi 75" };
const part = (id: string, extra: Partial<Product> = {}): Product => ({
  ...PRODUCTS[0]!,
  id,
  fits: [],
  name: { fr: "Disque de frein", ar: "قرص فرامل" },
  ...extra,
});
const fitment = {
  make: "Dacia",
  model: "Logan",
  yearFrom: 2018,
  yearTo: 2022,
  engines: ["1.5 dCi 75"],
};
const build = (confirmed: Product[], others: Product[], linkedIds: string[] = []) =>
  treeItems({
    vehicle: logan,
    vehicleType: "car",
    confirmed,
    others,
    linkedIds,
    classes: { a: { type: "brake_discs", position: "front" } },
  });

describe("part tree", () => {
  it("classifies a confirmed part by type and position", () => {
    expect(build([part("a", { verifiedFitments: [fitment] })], [])).toMatchObject([
      { confirmed: true, cat: "brakes", type: "brake_discs", position: "front" },
    ]);
  });
  it("puts unclassified parts and unknown categories under other", () => {
    expect(build([], [part("b", { category: "Divers" })])).toMatchObject([
      { confirmed: false, cat: "other", type: "other", position: null },
    ]);
  });
  it("leaves out parts linked only to other vehicles", () =>
    expect(build([], [part("c")], ["c"])).toEqual([]));
  it("leaves out parts naming another make", () =>
    expect(mayFit(part("d", { name: { fr: "Pare-choc Kia Picanto", ar: "" } }), logan)).toBe(
      false,
    ));
  it("matches free text listings without confirming them", () => {
    const p = part("e", { fits: ["Dacia Logan 2012-2020"] });
    expect(mayFit(p, logan)).toBe(true);
    expect(fitsVehicle(p, logan)).toBeNull();
  });
  it("leaves out free text listings for another model", () =>
    expect(mayFit(part("f", { fits: ["Renault Clio 4"] }), logan)).toBe(false));
});
