import { it, expect } from "vitest";
import { createSlug } from "@/lib/slug";
import { articleRequest } from "./article-request";
it("supports 150 character slugs without changing catalog defaults", () => {
  expect(createSlug("a".repeat(160), 150)).toHaveLength(150);
  expect(createSlug("a".repeat(160))).toHaveLength(120);
});
it("maps both translations without trimming significant leading spaces", () => {
  const form = new FormData();
  form.set("vi.name", " bài ");
  form.set("en.body", " [[product:a]]");
  form.set("isActive", "on");
  expect(articleRequest(form, "v")).toMatchObject({
    vi: { title: "bài" },
    en: { body: " [[product:a]]" },
    version: "v",
    isPublished: true,
  });
});
