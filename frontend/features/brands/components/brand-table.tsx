import Image from "next/image";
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

import type { Brand } from "../types";

export function BrandTable({ brands }: { brands: Brand[] }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-heading text-2xl font-semibold">Thương hiệu</h1>
        <Button nativeButton={false} render={<Link href="/admin/brands/new" />}>
          Thêm thương hiệu
        </Button>
      </div>

      {brands.length === 0 ? (
        <p className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
          Chưa có thương hiệu nào.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tên</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">Thao tác</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {brands.map((brand) => (
              <TableRow key={brand.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="stay-light flex h-10 w-20 shrink-0 items-center justify-center rounded-md bg-image-well p-1">
                      {brand.logoUrl ? (
                        <Image
                          unoptimized
                          src={brand.logoUrl}
                          width={80}
                          height={40}
                          alt=""
                          className="max-h-full w-auto object-contain"
                        />
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          Chưa có logo
                        </span>
                      )}
                    </div>
                    <div>
                      <div className="font-medium">{brand.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {brand.slug}
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  {brand.isActive ? (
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
                  <Button
                    variant="outline"
                    size="sm"
                    nativeButton={false}
                    render={
                      <Link
                        href={`/admin/brands/${brand.id}`}
                        aria-label={`Sửa ${brand.name}`}
                      />
                    }
                  >
                    Sửa
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
