import { describe, expect, it } from "vitest";
import { cleanAiAnswer, knownFitments } from "@/lib/fitment-suggest";

const fitment = {
  make: "Dacia",
  model: "Logan",
  yearFrom: 2018,
  yearTo: 2022,
  engines: ["1.5 dCi 75"],
};
const vehicle = {
  make: "dacia",
  model: "logan",
  year_from: 1998,
  year_to: 2030,
  engines: ["1.5 DCI 75", "V8"],
};

describe("fitment suggestions", () => {
  it("matches a confirmed reference whatever its punctuation, without repeats", () => {
    const rows = [
      { oem: "41060-8481R", fitment },
      { oem: "410608481r", fitment },
    ];
    expect(knownFitments(rows, "4106 08481R", "car")).toEqual([{ ...fitment, source: "seller" }]);
  });
  it("ignores references too short to identify a part", () =>
    expect(knownFitments([{ oem: "123", fitment }], "123", "car")).toEqual([]));
  it("keeps only listed vehicles, engines and years", () => {
    const result = cleanAiAnswer(
      {
        part_type: "brake_discs",
        position: "top",
        vehicles: [vehicle, { ...vehicle, model: "Unknown" }],
      },
      "brakes",
      "car",
    );
    expect(result).toEqual({
      partType: "brake_discs",
      position: "",
      vehicles: [
        {
          make: "Dacia",
          model: "Logan",
          yearFrom: 2004,
          yearTo: 2026,
          engines: ["1.5 dCi 75"],
          source: "ai",
        },
      ],
    });
  });
});
