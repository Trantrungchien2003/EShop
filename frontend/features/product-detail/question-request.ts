import { resolveRequestId, type RequestIdState } from "@/lib/request-id";
import type { Locale } from "@/lib/i18n/locales";

export function prepareQuestion(
  productId: number,
  language: Locale,
  data: FormData,
  previous: RequestIdState | null,
) {
  const field = (name: string) => String(data.get(name) ?? "").trim();
  const payload = {
    language,
    askerName: field("askerName"),
    email: field("email") || null,
    question: field("question"),
    hasConsented: data.has("hasConsented"),
    website: field("website"),
  };
  const state = resolveRequestId(
    previous,
    JSON.stringify([productId, payload]),
  );
  return { state, body: { ...payload, requestId: state.requestId } };
}
