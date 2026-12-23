import { fromVietnamInput, toVietnamInput } from "@/lib/vietnam-time";
import type { BannerDetail } from "./types";

export function bannerRequest(data: FormData, banner?: BannerDetail) {
  const read = (field: string) => String(data.get(field) ?? "");
  function text(lang: string) {
    return {
      title: read(lang + ".title").trim(),
      subtitle: read(lang + ".subtitle").trim() || null,
      linkPath: read(lang + ".linkPath") || null,
    };
  }
  function time(field: "startAt" | "endAt") {
    const input = read(field);
    return banner && input === toVietnamInput(banner[field])
      ? banner[field]
      : fromVietnamInput(input);
  }
  return {
    vi: text("vi"),
    en: text("en"),
    startAt: time("startAt"),
    endAt: time("endAt"),
    isActive: data.has("isActive"),
    sortOrder: Number(read("sortOrder")),
    version: banner?.version,
  };
}
