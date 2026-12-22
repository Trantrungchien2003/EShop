import { describe, expect, it } from "vitest";

import {
  getInternationalCountries,
  INTERNATIONAL_COUNTRY_CODES,
  isValidInternationalCountryCode,
} from "./countries";

describe("INTERNATIONAL_COUNTRY_CODES and getInternationalCountries", () => {
  it("contains unique two-letter uppercase codes and excludes Vietnam", () => {
    expect(new Set(INTERNATIONAL_COUNTRY_CODES).size).toBe(
      INTERNATIONAL_COUNTRY_CODES.length,
    );
    expect(INTERNATIONAL_COUNTRY_CODES).not.toContain("VN");
    for (const code of INTERNATIONAL_COUNTRY_CODES) {
      expect(code).toMatch(/^[A-Z]{2}$/);
    }
  });

  it("validates international country codes and rejects Vietnam or invalid codes", () => {
    expect(isValidInternationalCountryCode("US")).toBe(true);
    expect(isValidInternationalCountryCode("sg")).toBe(true);
    expect(isValidInternationalCountryCode("VN")).toBe(false);
    expect(isValidInternationalCountryCode("")).toBe(false);
    expect(isValidInternationalCountryCode("ZZ")).toBe(false);
  });

  it("formats country names with Intl.DisplayNames in the page language and sorts them", () => {
    const enCountries = getInternationalCountries("en");
    const viCountries = getInternationalCountries("vi");

    expect(enCountries).toHaveLength(INTERNATIONAL_COUNTRY_CODES.length);
    expect(viCountries).toHaveLength(INTERNATIONAL_COUNTRY_CODES.length);

    const usEn = enCountries.find((country) => country.code === "US");
    const jpVi = viCountries.find((country) => country.code === "JP");

    expect(usEn?.name).toBe("United States");
    expect(jpVi?.name).toBe("Nhật Bản");

    const expectedEnOrder = [...enCountries].sort((first, second) =>
      first.name.localeCompare(second.name, "en"),
    );
    expect(enCountries).toEqual(expectedEnOrder);

    const expectedViOrder = [...viCountries].sort((first, second) =>
      first.name.localeCompare(second.name, "vi"),
    );
    expect(viCountries).toEqual(expectedViOrder);
  });
});
