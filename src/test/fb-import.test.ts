import { describe, it, expect } from "vitest";
import { extractPhones, extractTitle, extractPrice, parseFbPost } from "@/lib/fb-import";
describe("fb import", () => {
  it("finds local Moroccan phones", () => expect(extractPhones("tel 06 12 34 56 78")).toEqual(["0612345678"]));
  it("finds country-code phones", () => expect(extractPhones("whatsapp +212 6 61 22 33 44")).toEqual(["+212661223344"]));
  it("title is first two lines", () => expect(extractTitle("Phare Clio 4\nOriginal\nprix 800dh")).toBe("Phare Clio 4 — Original"));
  it("price with dh", () => expect(extractPrice("prix 1 200 dh")).toBe("1200"));
  it("full parse", () => expect(parseFbPost("Turbo 1.5 dci\nبحالة جيدة\n2500 درهم\n0700112233").phone).toBe("0700112233"));
});
