"use client";

import Link from "next/link";
import { useId, useRef, useState, type ChangeEvent } from "react";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  getSaveErrorMessage,
  saveToApi,
  type SaveResult,
} from "@/lib/api/save-to-api";
import { cn } from "@/lib/utils";

import { findImportProblem, IMPORT_EXTENSIONS } from "../file-rules";
import { FILE_PROBLEM_MESSAGES } from "../import-messages";
import type { ProductImport } from "../import-types";
import { PRODUCTS_PATH } from "../product-filters";
import { ImportRows } from "./import-rows";

type ImportStep =
  | { kind: "choosing" }
  | { kind: "checking" }
  | { kind: "preview"; data: ProductImport; file: File }
  | { kind: "importing"; data: ProductImport; file: File }
  | { kind: "done"; data: ProductImport };

export function ProductImportScreen() {
  const fileId = useId();
  const requestIdRef = useRef(0);
  const [step, setStep] = useState<ImportStep>({ kind: "choosing" });
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) {
      return;
    }

    const requestId = ++requestIdRef.current;
    setFileName(file.name);
    setError(null);

    const fileProblem = findImportProblem(file);
    if (fileProblem) {
      setStep({ kind: "choosing" });
      setError(fileProblem);
      return;
    }

    setStep({ kind: "checking" });
    const formData = new FormData();
    formData.append("file", file);

    const result = await saveToApi<ProductImport>(
      "POST",
      "/api/admin/products/import/preview",
      formData,
    );
    if (requestId !== requestIdRef.current) {
      return;
    }

    if (result.status === "saved" && result.data) {
      if (result.data.problem) {
        setStep({ kind: "choosing" });
        setError(FILE_PROBLEM_MESSAGES[result.data.problem]);
        return;
      }
      setStep({ kind: "preview", data: result.data, file });
      return;
    }

    setStep({ kind: "choosing" });
    setError(formatImportError(result, "preview"));
  }

  async function handleImport() {
    if (step.kind !== "preview") {
      return;
    }

    const { data, file } = step;
    if (data.createdCount + data.updatedCount === 0) {
      return;
    }

    const requestId = ++requestIdRef.current;
    setError(null);
    setStep({ kind: "importing", data, file });

    const formData = new FormData();
    formData.append("file", file);

    const result = await saveToApi<ProductImport>(
      "POST",
      "/api/admin/products/import",
      formData,
    );
    if (requestId !== requestIdRef.current) {
      return;
    }

    if (result.status === "saved" && result.data) {
      if (result.data.problem) {
        setStep({ kind: "choosing" });
        setError(FILE_PROBLEM_MESSAGES[result.data.problem]);
        return;
      }
      setStep({ kind: "done", data: result.data });
      return;
    }

    if (result.status === "outdated" || result.status === "duplicate") {
      setStep({ kind: "choosing" });
      setError(formatImportError(result, "import"));
      return;
    }

    setStep({ kind: "preview", data, file });
    setError(formatImportError(result, "import"));
  }

  function handleReset() {
    requestIdRef.current += 1;
    setStep({ kind: "choosing" });
    setFileName(null);
    setError(null);
  }

  const isImporting = step.kind === "importing";

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-semibold">
        Nhập sản phẩm từ Excel hoặc CSV
      </h1>

      <section className="space-y-4 rounded-lg border border-border p-4">
        <h2 className="font-heading text-lg font-semibold">1. Chuẩn bị tệp</h2>
        <div>
          <a
            href="/api/admin/products/import/template"
            download
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Tải tệp mẫu
          </a>
        </div>
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>Mỗi dòng là một sản phẩm, SKU là cột bắt buộc.</li>
          <li>SKU đã có thì sản phẩm được cập nhật, SKU mới thì được thêm.</li>
          <li>
            Khi cập nhật, ô để trống và cột không có trong tệp sẽ giữ nguyên giá
            trị cũ.
          </li>
          <li>Ảnh, driver và phụ kiện được thêm sau ở trang sửa sản phẩm.</li>
        </ul>
      </section>

      {step.kind === "done" ? (
        <section
          role="status"
          className="space-y-4 rounded-lg border border-border p-4"
        >
          <p className="font-medium">
            Đã thêm {step.data.createdCount} và cập nhật{" "}
            {step.data.updatedCount} sản phẩm.
          </p>

          {step.data.invalidCount > 0 && (
            <div className="space-y-3">
              <p className="text-sm text-destructive">
                {step.data.invalidCount} dòng lỗi chưa được nhập:
              </p>
              <ImportRows
                rows={step.data.rows.filter((row) => row.action === "invalid")}
              />
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <Button nativeButton={false} render={<Link href={PRODUCTS_PATH} />}>
              Xem danh sách sản phẩm
            </Button>
            <Button type="button" variant="outline" onClick={handleReset}>
              Nhập tệp khác
            </Button>
          </div>
        </section>
      ) : (
        <>
          <section className="space-y-4 rounded-lg border border-border p-4">
            <h2 className="font-heading text-lg font-semibold">2. Chọn tệp</h2>
            <div className="space-y-2">
              <Label htmlFor={fileId}>Tệp Excel hoặc CSV</Label>
              <input
                id={fileId}
                type="file"
                accept={IMPORT_EXTENSIONS.join(",")}
                disabled={isImporting}
                onChange={handleFileChange}
                className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-lg file:border file:border-border file:bg-background file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-foreground hover:file:bg-muted disabled:opacity-50"
              />
              <p className="text-sm text-muted-foreground">
                Tệp .xlsx hoặc .csv, tối đa 5 MB và 1.000 dòng.
              </p>
            </div>

            {fileName && (
              <p className="text-sm">
                Tệp đã chọn: <span className="font-medium">{fileName}</span>
              </p>
            )}

            {step.kind === "checking" && (
              <p role="status" className="text-sm text-muted-foreground">
                Đang kiểm tra…
              </p>
            )}

            {step.kind === "choosing" && error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </section>

          {(step.kind === "preview" || step.kind === "importing") && (
            <section className="space-y-4 rounded-lg border border-border p-4">
              <h2 className="font-heading text-lg font-semibold">
                3. Xem trước
              </h2>

              <div className="flex flex-wrap gap-2">
                <Badge
                  variant="outline"
                  className="border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200"
                >
                  {step.data.createdCount} thêm mới
                </Badge>
                <Badge variant="secondary">
                  {step.data.updatedCount} cập nhật
                </Badge>
                <Badge variant="outline">
                  {step.data.unchangedCount} không đổi
                </Badge>
                <Badge
                  variant={
                    step.data.invalidCount > 0 ? "destructive" : "outline"
                  }
                >
                  {step.data.invalidCount} lỗi
                </Badge>
              </div>

              {step.data.unknownColumns.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  Cột không nhận ra, sẽ bỏ qua:{" "}
                  {step.data.unknownColumns.join(", ")}.
                </p>
              )}

              <ImportRows rows={step.data.rows} />

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  disabled={
                    isImporting ||
                    step.data.createdCount + step.data.updatedCount === 0
                  }
                  onClick={handleImport}
                >
                  {step.data.createdCount + step.data.updatedCount === 0
                    ? "Không có gì để nhập"
                    : `Nhập ${step.data.createdCount + step.data.updatedCount} sản phẩm`}
                </Button>
                {step.data.invalidCount > 0 &&
                  step.data.createdCount + step.data.updatedCount > 0 && (
                    <p className="text-sm text-muted-foreground">
                      Các dòng lỗi sẽ bị bỏ qua.
                    </p>
                  )}
              </div>

              {isImporting && (
                <p role="status" className="text-sm text-muted-foreground">
                  Đang nhập…
                </p>
              )}

              {!isImporting && error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}

function formatImportError(
  result: SaveResult<ProductImport>,
  phase: "preview" | "import",
): string {
  if (result.status === "invalid") {
    return "Tệp không hợp lệ.";
  }
  if (
    phase === "import" &&
    (result.status === "outdated" || result.status === "duplicate")
  ) {
    return "Có sản phẩm vừa thay đổi ở nơi khác. Chưa có gì được nhập, hãy chọn lại tệp.";
  }
  const message =
    getSaveErrorMessage(result) ?? "Chưa lưu được. Vui lòng thử lại sau.";
  if (result.status === "failed") {
    return `${message} Nếu bạn vừa sửa tệp, hãy chọn lại tệp.`;
  }
  return message;
}
