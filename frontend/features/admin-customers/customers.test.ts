import { expect, it } from "vitest";
import { readCustomerFilters, profileHref, followUpLabel } from "./customers";

it("ignores malformed and repeated filters", () => {
  expect(readCustomerFilters({ search: ["abc"], page: "100001" })).toEqual({
    search: "",
    page: 1,
  });
  expect(readCustomerFilters({ search: " a ", page: "2x" })).toEqual({
    search: "",
    page: 1,
  });
  expect(readCustomerFilters({ search: " An ", page: "3" })).toEqual({
    search: "An",
    page: 3,
  });
  expect(profileHref({ phone: null, email: "a+b@example.org" })).toBe(
    "/admin/customers/profile?email=a%2Bb%40example.org",
  );
});
it("changes labels at midnight in Vietnam", () => {
  const midnight = "2026-12-23T17:00:00Z";
  expect(followUpLabel("2026-12-23", "2026-12-23T16:59:59Z")).toBe("Hôm nay");
  expect(followUpLabel("2026-12-23", midnight)).toBe("Quá hạn");
  expect(followUpLabel("2026-12-24", midnight)).toBe("Hôm nay");
  expect(followUpLabel("2026-12-25", midnight)).toBe("25/12/2026");
});
