import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { QuestionList } from "@/features/questions/components/question-list";
import {
  QUESTIONS_PATH,
  readQuestionFilters,
  toQueryString,
} from "@/features/questions/question-filters";
import type { QuestionPage } from "@/features/questions/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Hỏi đáp" };

type QuestionsPageProps = PageProps<"/admin/questions">;

export default function QuestionsPage({ searchParams }: QuestionsPageProps) {
  return (
    <RoleGate allowed={["Sales"]}>
      <Questions searchParams={searchParams} />
    </RoleGate>
  );
}

async function Questions({
  searchParams,
}: Pick<QuestionsPageProps, "searchParams">) {
  const filters = readQuestionFilters(await searchParams);
  const data = await getFromApi<QuestionPage>(
    `/api/admin/questions${toQueryString(filters)}`,
  );
  if (!data) {
    throw new Error("Không tải được danh sách câu hỏi.");
  }

  const lastPage = Math.max(1, Math.ceil(data.totalCount / data.pageSize));
  if (filters.page > lastPage) {
    redirect(QUESTIONS_PATH + toQueryString({ ...filters, page: lastPage }));
  }

  return <QuestionList data={data} filters={filters} />;
}
