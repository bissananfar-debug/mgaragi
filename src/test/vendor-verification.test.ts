import { describe, it, expect } from "vitest";
import { verificationSchema, documentError } from "@/lib/vendor-verification";

const base = { legal_name: "Auto Pièces SARL", ice: "001234567000089", rc_number: "123456", rc_city: "Casablanca", phone: "0661234567" };

describe("vendor verification", () => {
  it("accepts a 15-digit ICE with spaces", () => expect(verificationSchema.parse({ ...base, ice: "001 234 567 000 089" }).ice).toBe("001234567000089"));
  it("rejects an ICE that is not 15 digits", () => expect(verificationSchema.safeParse({ ...base, ice: "12345" }).success).toBe(false));
  it("accepts +212 phones", () => expect(verificationSchema.safeParse({ ...base, phone: "+212 661-234567" }).success).toBe(true));
  it("rejects non-Moroccan phones", () => expect(verificationSchema.safeParse({ ...base, phone: "0161234567" }).success).toBe(false));
  it("requires a document", () => expect(documentError(null)).not.toBeNull());
  it("rejects documents over 5 MB", () => expect(documentError({ type: "application/pdf", size: 6 * 1024 * 1024 })).not.toBeNull());
  it("rejects unsupported file types", () => expect(documentError({ type: "application/zip", size: 1000 })).not.toBeNull());
  it("accepts a PDF under 5 MB", () => expect(documentError({ type: "application/pdf", size: 1000 })).toBeNull());
});
