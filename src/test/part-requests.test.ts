import { describe, expect, it } from "vitest";
import { validPhone } from "@/lib/part-requests";
import { normalizeSettings } from "@/lib/platform-settings";
import { PART_TYPES, SECTIONS, findPartType, sectionOfType, sectionParts } from "@/lib/part-tree";

describe("parts tree", () => {
  const all = SECTIONS.flatMap((s) => s.parts);
  it("has unique ids and keeps the ids already stored in the database", () => {
    expect(new Set(all.map((p) => p.id)).size).toBe(all.length);
    for (const id of ["oil_filter", "air_filter", "timing_kit", "water_pump", "injector", "gearbox", "clutch", "brake_pads", "brake_discs", "caliper", "abs", "battery", "alternator", "starter", "spark_plug", "lighting", "sensor", "shock", "spring", "arm", "bearing", "tyre", "body", "interior", "mirror", "moto_chain", "moto_brakes", "moto_light"])
      expect(findPartType(id), id).toBeDefined();
  });
  it("separates car and motorcycle part types", () => {
    const moto = SECTIONS.flatMap((s) => sectionParts(s, "moto")).map((p) => p.id);
    expect(moto).toContain("moto_chain");
    expect(moto).not.toContain("timing_kit");
    expect(PART_TYPES["moto"]!.map((p) => p.id)).toEqual(moto);
    expect(sectionOfType("radiator")?.id).toBe("cooling");
  });
});

describe("part requests and rentals", () => {
  it("accepts Moroccan numbers only", () => {
    expect(validPhone("06 12 34 56 78")).toBe(true);
    expect(validPhone("+212712345678")).toBe(true);
    expect(validPhone("12345")).toBe(false);
  });
  it("cleans rental adverts and keeps them when settings are saved again", () => {
    const once = normalizeSettings({ rentals: [{ id: "a", name: "Test", pricePerDay: "250", url: "javascript:alert(1)", whatsapp: "06-12" }] });
    expect(once.rentals[0]).toMatchObject({ pricePerDay: 250, url: "", whatsapp: "0612", active: true });
    expect(normalizeSettings(once).rentals).toEqual(once.rentals);
    expect(normalizeSettings({}).rentals).toEqual([]);
  });
});
