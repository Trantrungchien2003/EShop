import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPrice } from "@/lib/format-price";

import type { BestSellerItem } from "../types";

type BestSellerTableProps = {
  items: BestSellerItem[];
};

export function BestSellerTable({ items }: BestSellerTableProps) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Sản phẩm bán chạy</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Chưa có sản phẩm nào được đặt trong kỳ này.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">#</TableHead>
                <TableHead>Sản phẩm</TableHead>
                <TableHead className="text-right">Số lượng</TableHead>
                <TableHead className="text-right">Số đơn</TableHead>
                <TableHead className="text-right">Doanh số VND</TableHead>
                <TableHead className="text-right">Doanh số USD</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item, index) => (
                <TableRow key={item.productId}>
                  <TableCell className="text-muted-foreground tabular-nums">
                    {index + 1}
                  </TableCell>
                  <TableCell className="min-w-48 whitespace-normal">
                    <Link
                      href={`/admin/products/${item.productId}`}
                      className="inline-flex min-h-11 items-center font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:min-h-0"
                    >
                      {item.name}
                    </Link>
                    <div className="font-mono text-xs text-muted-foreground">
                      {item.sku}
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {item.quantity}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {item.orders}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {item.salesVnd > 0
                      ? formatPrice(item.salesVnd, "VND")
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {item.salesUsd > 0
                      ? formatPrice(item.salesUsd, "USD")
                      : "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        <p className="text-xs text-muted-foreground">
          Tính các đơn chưa hủy, theo số lượng đặt.
        </p>
      </CardContent>
    </Card>
  );
}
