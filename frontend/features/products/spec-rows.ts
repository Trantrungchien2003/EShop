export type SpecRow = {
  rowId: number;
  key: string;
  values: string;
};

export function toSpecRows(specs: Record<string, string[]>): SpecRow[] {
  return Object.entries(specs).map(([key, values], index) => ({
    rowId: index + 1,
    key,
    values: values.join(", "),
  }));
}

export function toSpecs(rows: SpecRow[]): Record<string, string[]> {
  const specs: Record<string, string[]> = {};
  for (const row of rows) {
    const key = row.key.trim();
    if (!key) continue;
    const values = row.values
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    if (values.length === 0) continue;
    specs[key] = values;
  }
  return specs;
}
