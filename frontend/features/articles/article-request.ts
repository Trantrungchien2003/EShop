export function articleRequest(form: FormData, version?: string) {
  const text = (lang: string) => ({
    title: String(form.get(lang + ".name") ?? "").trim(),
    slug: String(form.get(lang + ".slug") ?? ""),
    summary: String(form.get(lang + ".summary") ?? "").trim(),
    body: String(form.get(lang + ".body") ?? ""),
  });
  return {
    kind: form.get("kind"),
    isPublished: form.has("isActive"),
    vi: text("vi"),
    en: text("en"),
    version,
  };
}
