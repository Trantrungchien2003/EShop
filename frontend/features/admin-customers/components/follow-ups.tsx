import Link from "next/link";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { formatVietnamDate } from "@/lib/vietnam-time";
import {
  type FollowUp,
  profileHref,
} from "@/features/admin-customers/customers";

export function FollowUps({
  items,
  title,
  overview = false,
}: {
  items: FollowUp[];
  title: string;
  overview?: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="text-sm">
        {!items.length && (
          <p className="text-muted-foreground">Không có lịch chăm sóc.</p>
        )}
        <ul className="divide-y">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={profileHref(item)}
                className="grid gap-1 py-3 hover:bg-muted/40 sm:grid-cols-[1fr_auto]"
              >
                <span className="font-medium break-all text-primary-text">
                  {item.phone ?? item.email} {item.name && " · " + item.name}
                </span>
                <span
                  className={
                    item.isOverdue
                      ? "text-destructive"
                      : "text-muted-foreground"
                  }
                >
                  {item.isOverdue && "Quá hạn · "}
                  {formatVietnamDate(item.followUpOn)}
                </span>
                <span className="line-clamp-2 break-words sm:col-span-2">
                  {item.text}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {overview && (
          <Link
            href="/admin/customers"
            className="mt-4 inline-block font-medium text-primary-text hover:underline"
          >
            Xem tất cả lịch chăm sóc
          </Link>
        )}
      </CardContent>
    </Card>
  );
}
