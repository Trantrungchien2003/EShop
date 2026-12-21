"use client";

import { Trash2 } from "lucide-react";

import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { NativeSelectOption } from "@/components/ui/native-select";

import { SPEC_LABELS } from "../spec-labels";
import type { SpecRow } from "../spec-rows";

type SpecsFieldsProps = {
  rows: SpecRow[];
  onChange: (rows: SpecRow[]) => void;
  invalidKeys: string[];
};

const SPEC_ENTRIES = Object.entries(SPEC_LABELS);

export function SpecsFields({ rows, onChange, invalidKeys }: SpecsFieldsProps) {
  const usedKeys = new Set(rows.map((row) => row.key).filter(Boolean));
  const allKeysUsed = SPEC_ENTRIES.every(([key]) => usedKeys.has(key));

  function handleKeyChange(rowId: number, key: string) {
    onChange(rows.map((row) => (row.rowId === rowId ? { ...row, key } : row)));
  }

  function handleValuesChange(rowId: number, values: string) {
    onChange(
      rows.map((row) => (row.rowId === rowId ? { ...row, values } : row)),
    );
  }

  function handleRemove(rowId: number) {
    onChange(rows.filter((row) => row.rowId !== rowId));
  }

  function handleAdd() {
    const nextRowId =
      rows.reduce((max, row) => Math.max(max, row.rowId), 0) + 1;
    onChange([...rows, { rowId: nextRowId, key: "", values: "" }]);
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Nhiều giá trị cách nhau bằng dấu phẩy, ví dụ USB, LAN. Số lẻ dùng dấu
        chấm, ví dụ 6.5.
      </p>

      {rows.map((row) => {
        const otherUsedKeys = new Set(
          rows
            .filter((other) => other.rowId !== row.rowId && other.key !== "")
            .map((other) => other.key),
        );
        const hasCustomKey =
          row.key !== "" && !Object.hasOwn(SPEC_LABELS, row.key);
        const isInvalid = row.key !== "" && invalidKeys.includes(row.key);

        return (
          <div
            key={row.rowId}
            className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto] sm:items-start"
          >
            <SelectField
              label="Thông số"
              value={row.key}
              required={row.values.trim() !== ""}
              onChange={(event) =>
                handleKeyChange(row.rowId, event.target.value)
              }
            >
              <NativeSelectOption value="">Chọn thông số</NativeSelectOption>
              {hasCustomKey && (
                <NativeSelectOption value={row.key}>
                  {row.key}
                </NativeSelectOption>
              )}
              {SPEC_ENTRIES.filter(([key]) => !otherUsedKeys.has(key)).map(
                ([key, label]) => (
                  <NativeSelectOption key={key} value={key}>
                    {label}
                  </NativeSelectOption>
                ),
              )}
            </SelectField>

            <TextField
              label="Giá trị"
              value={row.values}
              required={row.key !== ""}
              error={
                isInvalid
                  ? "Mỗi thông số có tối đa 20 giá trị, mỗi giá trị tối đa 100 ký tự."
                  : null
              }
              onChange={(event) =>
                handleValuesChange(row.rowId, event.target.value)
              }
            />

            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Xóa thông số"
              className="sm:mt-5.5"
              onClick={() => handleRemove(row.rowId)}
            >
              <Trash2 />
            </Button>
          </div>
        );
      })}

      {!allKeysUsed && (
        <Button type="button" variant="outline" onClick={handleAdd}>
          Thêm thông số
        </Button>
      )}
    </div>
  );
}
