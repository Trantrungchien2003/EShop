import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { ReviewList } from "@/features/reviews/components/review-list";
import {
  REVIEWS_PATH,
  readReviewFilters,
  toQueryString,
} from "@/features/reviews/review-filters";
import type { ReviewPage } from "@/features/reviews/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Đánh giá" };

type ReviewsPageProps = PageProps<"/admin/reviews">;

export default function ReviewsPage({ searchParams }: ReviewsPageProps) {
  return (
    <RoleGate allowed={["Sales"]}>
      <Reviews searchParams={searchParams} />
    </RoleGate>
  );
}

async function Reviews({
  searchParams,
}: Pick<ReviewsPageProps, "searchParams">) {
  const filters = readReviewFilters(await searchParams);
  const data = await getFromApi<ReviewPage>(
    `/api/admin/reviews${toQueryString(filters)}`,
  );
  if (!data) {
    throw new Error("Không tải được danh sách đánh giá.");
  }

  const lastPage = Math.max(1, Math.ceil(data.totalCount / data.pageSize));
  if (filters.page > lastPage) {
    redirect(REVIEWS_PATH + toQueryString({ ...filters, page: lastPage }));
  }

  return <ReviewList data={data} filters={filters} />;
}
