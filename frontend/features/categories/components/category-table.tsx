import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import type { Category } from "../types";
import { CategoryVisibilityButton } from "./category-visibility-button";

export function CategoryTable({ categories }: { categories: Category[] }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-heading text-2xl font-semibold">Danh mục</h1>
        <Button
          nativeButton={false}
          render={<Link href="/admin/categories/new" />}
        >
          Thêm danh mục
        </Button>
      </div>

      {categories.length === 0 ? (
        <p className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
          Chưa có danh mục nào.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Thứ tự</TableHead>
              <TableHead>Tên tiếng Việt</TableHead>
              <TableHead>Tên tiếng Anh</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">Thao tác</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.map((category) => (
              <TableRow key={category.id}>
                <TableCell>{category.sortOrder}</TableCell>
                <TableCell>
                  <div className="font-medium">{category.vi.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {category.vi.slug}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="font-medium">{category.en.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {category.en.slug}
                  </div>
                </TableCell>
                <TableCell>
                  {category.isActive ? (
                    <Badge
                      variant="outline"
                      className="border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200"
                    >
                      Hiển thị
                    </Badge>
                  ) : (
                    <Badge variant="secondary">Đã ẩn</Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <CategoryVisibilityButton
                      id={category.id}
                      name={category.vi.name}
                      isActive={category.isActive}
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      className="min-h-11 sm:min-h-8"
                      nativeButton={false}
                      render={
                        <Link
                          href={`/admin/categories/${category.id}`}
                          aria-label={`Sửa ${category.vi.name}`}
                        />
                      }
                    >
                      Sửa
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
