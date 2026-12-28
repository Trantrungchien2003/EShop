import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { ROW_ERROR_MESSAGES } from "../import-messages";
import type { ImportRow } from "../import-types";

const MAX_VISIBLE_ROWS = 200;
const MAX_INLINE_CHANGES = 5;

const ACTION_BADGES: Record<
  ImportRow["action"],
  {
    label: string;
    variant: "default" | "secondary" | "outline" | "destructive";
  }
> = {
  create: { label: "Thêm mới", variant: "default" },
  update: { label: "Cập nhật", variant: "secondary" },
  unchanged: { label: "Không đổi", variant: "outline" },
  invalid: { label: "Lỗi", variant: "destructive" },
};

type ImportRowsProps = {
  rows: ImportRow[];
};

export function ImportRows({ rows }: ImportRowsProps) {
  const orderedRows = [
    ...rows.filter((row) => row.action === "invalid"),
    ...rows.filter((row) => row.action !== "invalid"),
  ];
  const visibleRows = orderedRows.slice(0, MAX_VISIBLE_ROWS);
  const hiddenCount = orderedRows.length - visibleRows.length;

  return (
    <div className="space-y-3">
      <Table scrollLabel="Bảng kết quả từng dòng">
        <TableHeader>
          <TableRow>
            <TableHead>Dòng</TableHead>
            <TableHead>SKU</TableHead>
            <TableHead>Tên</TableHead>
            <TableHead>Kết quả</TableHead>
            <TableHead>Chi tiết</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {visibleRows.map((row) => {
            const badge = ACTION_BADGES[row.action];
            return (
              <TableRow key={row.number}>
                <TableCell className="align-top">{row.number}</TableCell>
                <TableCell className="min-w-28 align-top break-words whitespace-normal">
                  {row.sku}
                </TableCell>
                <TableCell className="min-w-44 align-top break-words whitespace-normal">
                  {row.name}
                </TableCell>
                <TableCell className="align-top">
                  <Badge variant={badge.variant}>{badge.label}</Badge>
                </TableCell>
                <TableCell className="min-w-64 align-top break-words whitespace-normal">
                  <RowDetails row={row} />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {hiddenCount > 0 && (
        <p className="text-sm text-muted-foreground">
          Còn {hiddenCount} dòng khác không hiển thị ở đây.
        </p>
      )}
    </div>
  );
}

function RowDetails({ row }: { row: ImportRow }) {
  if (row.action === "invalid") {
    return (
      <ul className="space-y-1 text-destructive">
        {row.errors.map((error, index) => (
          <li key={`${error.column}-${error.code}-${index}`}>
            {error.column}: {ROW_ERROR_MESSAGES[error.code]}
          </li>
        ))}
      </ul>
    );
  }

  if (row.action === "update") {
    const inlineChanges = row.changes.slice(0, MAX_INLINE_CHANGES);
    const extraChanges = row.changes.slice(MAX_INLINE_CHANGES);
    return (
      <div>
        <ul className="space-y-1">
          {inlineChanges.map((change, index) => (
            <li key={`${change.column}-${index}`}>
              {change.column}: {formatCellValue(change.before)} →{" "}
              {formatCellValue(change.after)}
            </li>
          ))}
        </ul>
        {extraChanges.length > 0 && (
          <details className="mt-1">
            <summary className="cursor-pointer text-muted-foreground">
              Xem thêm {extraChanges.length} thay đổi
            </summary>
            <ul className="mt-1 space-y-1">
              {extraChanges.map((change, index) => (
                <li key={`${change.column}-${index}`}>
                  {change.column}: {formatCellValue(change.before)} →{" "}
                  {formatCellValue(change.after)}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    );
  }

  if (row.action === "create" && row.changes.length > 0) {
    return (
      <details>
        <summary className="cursor-pointer text-muted-foreground">
          Xem {row.changes.length} thông tin
        </summary>
        <ul className="mt-1 space-y-1">
          {row.changes.map((change, index) => (
            <li key={`${change.column}-${index}`}>
              {change.column}: {formatCellValue(change.after)}
            </li>
          ))}
        </ul>
      </details>
    );
  }

  return null;
}

function formatCellValue(value: string | null): string {
  return value === null || value === "" ? "(trống)" : value;
}
