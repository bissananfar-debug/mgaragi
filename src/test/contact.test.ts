import { describe, expect, it } from "vitest";
import { normalizeWhatsappNumber, safeExternalUrl, whatsappHref } from "@/lib/contact";

describe("seller contact links", () => {
  it("converts a local Moroccan mobile number to WhatsApp format", () => {
    expect(normalizeWhatsappNumber("06 12 34 56 78")).toBe("212612345678");
  });

  it("accepts an international Moroccan mobile number", () => {
    expect(normalizeWhatsappNumber("+212 7 61 22 33 44")).toBe("212761223344");
  });

  it("rejects a number that is not a Moroccan mobile", () => {
    expect(normalizeWhatsappNumber("05 22 12 34 56")).toBe("");
  });

  it("builds a WhatsApp link with an encoded product enquiry", () => {
    expect(whatsappHref("0612345678", "قطعة & OEM 123")).toBe("https://wa.me/212612345678?text=%D9%82%D8%B7%D8%B9%D8%A9%20%26%20OEM%20123");
  });

  it("accepts https social pages and rejects script links", () => {
    expect(safeExternalUrl("https://facebook.com/garagi")).toBe("https://facebook.com/garagi");
    expect(safeExternalUrl("javascript:alert(1)")).toBe("");
  });
});
