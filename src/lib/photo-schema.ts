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
    oem_suggestion: { type: ["string", "null"] },
    price_min_mad: { type: ["number", "null"] },
    price_max_mad: { type: ["number", "null"] },
  },
  required: ["name_fr", "name_ar", "brand", "oem", "category", "condition", "vehicle_type", "description", "fits", "notes", "oem_suggestion", "price_min_mad", "price_max_mad"],
};

export const PHOTO_ESTIMATE_RULES = "oem is only a reference readable in the photos. oem_suggestion: only when no reference is readable, the most likely manufacturer reference for this exact identified part; null unless you know it for a specific vehicle and part, never a made-up or partial number. price_min_mad and price_max_mad: estimated retail price range in Moroccan dirhams (MAD) on the Moroccan spare-parts market for one unit in the visible condition; both null if the part is not identified well enough. These three values are unverified estimates and must not be repeated in other fields.";
