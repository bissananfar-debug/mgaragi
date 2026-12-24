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
  },
  required: ["name_fr", "name_ar", "brand", "oem", "category", "condition", "vehicle_type", "description", "fits", "notes"],
};
