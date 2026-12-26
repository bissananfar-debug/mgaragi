// Kept apart from ai-responses.server so the Gemini path never loads the Lovable gateway module.
export const PHOTO_ANALYSIS_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    name_fr: { type: ["string", "null"] },
    name_ar: { type: ["string", "null"] },
    brand: { type: ["string", "null"] },
    oem: { type: ["string", "null"] },
    category: { type: ["string", "null"], enum: ["engine", "brakes", "electric", "suspension", "accessories", "moto", null] },
    condition: { type: ["string", "null"], enum: ["oem", "adaptable", "used", null] },
    vehicle_type: { type: ["string", "null"], enum: ["car", "moto", null] },
    description: { type: ["string", "null"] },
    fits: { type: ["string", "null"] },
    notes: { type: "string" },
    oem_suggestions: {
      type: "array", maxItems: 3,
      items: { type: "object", additionalProperties: false, properties: { oem: { type: "string" }, confidence: { type: "string", enum: ["low", "medium", "high"] }, basis: { type: "string" } }, required: ["oem", "confidence", "basis"] },
    },
    price_estimate: {
      type: ["object", "null"], additionalProperties: false,
      properties: { low: { type: "number" }, high: { type: "number" }, confidence: { type: "string", enum: ["low", "medium", "high"] }, basis: { type: "string" } },
      required: ["low", "high", "confidence", "basis"],
    },
  },
  required: ["name_fr", "name_ar", "brand", "oem", "category", "condition", "vehicle_type", "description", "fits", "notes", "oem_suggestions", "price_estimate"],
};

export const PHOTO_ESTIMATE_RULES = "oem is only a reference readable in the photos. oem_suggestion: only when no reference is readable, the most likely manufacturer reference for this exact identified part; null unless you know it for a specific vehicle and part, never a made-up or partial number. price_min_mad and price_max_mad: estimated retail price range in Moroccan dirhams (MAD) on the Moroccan spare-parts market for one unit in the visible condition; both null if the part is not identified well enough. These three values are unverified estimates and must not be repeated in other fields.";
