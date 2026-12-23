export const QUESTIONS_PATH = "/admin/questions";
export type QuestionFilters = {
  search: string;
  status: "pending" | "answered" | "rejected";
  page: number;
};

export function readQuestionFilters(
  params: Record<string, string | string[] | undefined>,
): QuestionFilters {
  const read = (name: string) => {
    const value = params[name];
    return typeof value === "string" ? value.trim() : "";
  };
  const status = read("status"),
    page = read("page");
  return {
    search: read("search").slice(0, 100),
    status: status === "answered" || status === "rejected" ? status : "pending",
    page: /^[1-9][0-9]{0,4}$|^100000$/.test(page) ? Number(page) : 1,
  };
}
export function toQueryString({ search, status, page }: QuestionFilters) {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (status !== "pending") params.set("status", status);
  if (page > 1) params.set("page", String(page));
  return params.size ? "?" + params : "";
}
