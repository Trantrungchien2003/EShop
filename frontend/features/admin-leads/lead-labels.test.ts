import { describe, expect, it } from "vitest";

import { getCountryOptionsVi, getCurrencyForCountry } from "./countries";
import { buildContactLinks, getLeadSourceLabel } from "./lead-labels";

describe("buildContactLinks", () => {
  it("builds tel, mailto, and Zalo link for local 0... phone numbers", () => {
    expect(buildContactLinks("0901 234 567", "khach@example.com")).toEqual({
      telHref: "tel:0901234567",
      mailtoHref: "mailto:khach@example.com",
      zaloHref: "https://zalo.me/0901234567",
      whatsAppHref: null,
    });
  });

  it("builds only the mailto link for a request without a phone number", () => {
    expect(buildContactLinks(null, "khach@example.com")).toEqual({
      telHref: null,
      mailtoHref: "mailto:khach@example.com",
      zaloHref: null,
      whatsAppHref: null,
    });
  });

  it("builds tel and WhatsApp link for international +... phone numbers", () => {
    expect(buildContactLinks("+1 (415) 555-0199", null)).toEqual({
      telHref: "tel:+14155550199",
      mailtoHref: null,
      zaloHref: null,
      whatsAppHref: "https://wa.me/14155550199",
    });
  });

  it("returns null for Zalo and WhatsApp when format matches neither", () => {
    expect(buildContactLinks("84901234567", "  ")).toEqual({
      telHref: "tel:84901234567",
      mailtoHref: null,
      zaloHref: null,
      whatsAppHref: null,
    });
  });
});

describe("getLeadSourceLabel", () => {
  it("maps known lead sources including chat and passes unknown values through", () => {
    expect(getLeadSourceLabel("quoteForm")).toBe("Yêu cầu báo giá");
    expect(getLeadSourceLabel("consultationForm")).toBe("Tư vấn");
    expect(getLeadSourceLabel("chat")).toBe("Trợ lý AI");
    expect(getLeadSourceLabel("other")).toBe("other");
  });
});

describe("countries helpers", () => {
  it("puts Vietnam first and maps VN to VND and other countries to USD", () => {
    expect(getCountryOptionsVi()[0]?.code).toBe("VN");
    expect(getCurrencyForCountry("VN")).toBe("VND");
    expect(getCurrencyForCountry("vn")).toBe("VND");
    expect(getCurrencyForCountry("US")).toBe("USD");
    expect(getCurrencyForCountry("SG")).toBe("USD");
  });
});
