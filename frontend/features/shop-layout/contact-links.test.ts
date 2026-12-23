import { describe, expect, it } from "vitest";

import type { PublicStoreInfo } from "@/lib/store/types";

import {
  buildMailtoHref,
  buildTelHref,
  buildWhatsAppHref,
  buildZaloHref,
  getFloatingContactLinks,
  getFooterStoreDetails,
} from "./contact-links";

const FULL_STORE: PublicStoreInfo = {
  storeName: "Công ty TNHH Thiết Bị POS ACHOEN",
  address: {
    vi: "123 Lê Lợi, Quận 1, TP. Hồ Chí Minh",
    en: "123 Le Loi, District 1, Ho Chi Minh City",
  },
  phone: "0912345678",
  zaloPhone: "0912345678",
  whatsAppPhone: "0912345678",
  email: "sales@achoen.example",
  taxCode: "0312345678",
  acceptsBankTransfer: true,
};

const EMPTY_STORE: PublicStoreInfo = {
  storeName: null,
  address: { vi: null, en: null },
  phone: null,
  zaloPhone: null,
  whatsAppPhone: null,
  email: null,
  taxCode: null,
  acceptsBankTransfer: false,
};

describe("contact href builders", () => {
  it("builds Zalo links with digits only", () => {
    expect(buildZaloHref("0912345678")).toBe("https://zalo.me/0912345678");
    expect(buildZaloHref("0912 345-678")).toBe("https://zalo.me/0912345678");
    expect(buildZaloHref("+84 912 345 678")).toBe(
      "https://zalo.me/84912345678",
    );
    expect(buildZaloHref(null)).toBeNull();
    expect(buildZaloHref("   ")).toBeNull();
  });

  it("builds tel links preserving optional leading +", () => {
    expect(buildTelHref("0912345678")).toBe("tel:0912345678");
    expect(buildTelHref("+44 7911 123456")).toBe("tel:+447911123456");
    expect(buildTelHref(null)).toBeNull();
  });

  it("builds WhatsApp links with country code and converts leading 0 to 84", () => {
    expect(buildWhatsAppHref("0912345678")).toBe("https://wa.me/84912345678");
    expect(buildWhatsAppHref("0912 345 678")).toBe("https://wa.me/84912345678");
    expect(buildWhatsAppHref("+447911123456")).toBe(
      "https://wa.me/447911123456",
    );
    expect(buildWhatsAppHref("0044 7911 123456")).toBe(
      "https://wa.me/447911123456",
    );
    expect(buildWhatsAppHref("+84 912 345 678")).toBe(
      "https://wa.me/84912345678",
    );
    expect(buildWhatsAppHref("")).toBeNull();
    expect(buildWhatsAppHref(null)).toBeNull();
  });

  it("builds mailto links from non-empty email addresses", () => {
    expect(buildMailtoHref(" sales@achoen.example ")).toBe(
      "mailto:sales@achoen.example",
    );
    expect(buildMailtoHref("   ")).toBeNull();
    expect(buildMailtoHref(null)).toBeNull();
  });
});

describe("getFloatingContactLinks", () => {
  it("returns Zalo and call links for Vietnam when both are set", () => {
    expect(getFloatingContactLinks(FULL_STORE, "vn")).toEqual([
      { kind: "zalo", href: "https://zalo.me/0912345678", external: true },
      { kind: "call", href: "tel:0912345678", external: false },
    ]);
  });

  it("returns only the set button for Vietnam", () => {
    expect(
      getFloatingContactLinks({ ...EMPTY_STORE, phone: "0912345678" }, "vn"),
    ).toEqual([{ kind: "call", href: "tel:0912345678", external: false }]);
  });

  it("returns WhatsApp for international when set, ignoring email fallback", () => {
    expect(getFloatingContactLinks(FULL_STORE, "international")).toEqual([
      {
        kind: "whatsApp",
        href: "https://wa.me/84912345678",
        external: true,
      },
    ]);
  });

  it("falls back to email for international when WhatsApp is not set", () => {
    expect(
      getFloatingContactLinks(
        { ...FULL_STORE, whatsAppPhone: null },
        "international",
      ),
    ).toEqual([
      {
        kind: "email",
        href: "mailto:sales@achoen.example",
        external: false,
      },
    ]);
  });

  it("returns empty array when store is null or nothing is configured", () => {
    expect(getFloatingContactLinks(null, "vn")).toEqual([]);
    expect(getFloatingContactLinks(null, "international")).toEqual([]);
    expect(getFloatingContactLinks(EMPTY_STORE, "vn")).toEqual([]);
    expect(getFloatingContactLinks(EMPTY_STORE, "international")).toEqual([]);
  });
});

describe("getFooterStoreDetails", () => {
  it("returns localized address and formatted links when set", () => {
    expect(getFooterStoreDetails(FULL_STORE, "vi")).toEqual({
      storeName: "Công ty TNHH Thiết Bị POS ACHOEN",
      address: "123 Lê Lợi, Quận 1, TP. Hồ Chí Minh",
      phone: "0912345678",
      phoneHref: "tel:0912345678",
      email: "sales@achoen.example",
      emailHref: "mailto:sales@achoen.example",
      taxCode: "0312345678",
    });

    expect(getFooterStoreDetails(FULL_STORE, "en")?.address).toBe(
      "123 Le Loi, District 1, Ho Chi Minh City",
    );
  });

  it("falls back to the other language address when only one is entered", () => {
    const viOnlyAddress: PublicStoreInfo = {
      ...EMPTY_STORE,
      address: { vi: "123 Lê Lợi", en: null },
    };
    expect(getFooterStoreDetails(viOnlyAddress, "en")?.address).toBe(
      "123 Lê Lợi",
    );
  });

  it("returns null when store is null or all fields are empty", () => {
    expect(getFooterStoreDetails(null, "vi")).toBeNull();
    expect(getFooterStoreDetails(EMPTY_STORE, "vi")).toBeNull();
  });
});
