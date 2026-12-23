import { describe, it, expect } from "vitest";
import { readBannerFilters, toQueryString } from "./banner-filters";
import { bannerRequest } from "./banner-request";

describe("banner administration", () => {
  it("keeps only valid filters", () => {
    expect(readBannerFilters({ page: "0", status: "inactive" })).toEqual({
      page: 1,
      status: "",
    });
    expect(toQueryString(readBannerFilters({ page: "2", status: "off" }))).toBe(
      "?status=off&page=2",
    );
  });
  it("preserves unchanged seconds and sends edited times in Vietnam time", () => {
    const text = { title: "Sale", subtitle: null, linkPath: null };
    const data = new FormData();
    data.set("startAt", "2027-01-01T07:00");
    data.set("endAt", "2027-01-01T09:00");
    data.set("vi.title", " Tết ");
    data.set("en.title", "Sale");
    data.set("sortOrder", "4");
    expect(
      bannerRequest(data, {
        id: 1,
        vi: text,
        en: text,
        startAt: "2027-01-01T00:00:44Z",
        endAt: "2027-01-01T01:00:44Z",
        sortOrder: 0,
        isActive: true,
        status: "running",
        version: "abc",
        imageUrl: null,
        mobileImageUrl: null,
      }),
    ).toEqual({
      vi: { ...text, title: "Tết" },
      en: text,
      startAt: "2027-01-01T00:00:44Z",
      endAt: "2027-01-01T09:00:00+07:00",
      isActive: false,
      sortOrder: 4,
      version: "abc",
    });
  });
});
