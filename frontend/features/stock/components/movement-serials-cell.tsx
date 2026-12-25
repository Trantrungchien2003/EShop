type MovementSerialsCellProps = {
  serialNumbers: string[];
};

const COMPACT_LIMIT = 3;

export function MovementSerialsCell({
  serialNumbers,
}: MovementSerialsCellProps) {
  if (serialNumbers.length === 0) {
    return <span className="text-muted-foreground">—</span>;
  }

  if (serialNumbers.length <= COMPACT_LIMIT) {
    return (
      <div className="flex flex-wrap gap-1">
        {serialNumbers.map((serial) => (
          <span
            key={serial}
            className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs"
          >
            {serial}
          </span>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap gap-1">
        {serialNumbers.slice(0, 2).map((serial) => (
          <span
            key={serial}
            className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs"
          >
            {serial}
          </span>
        ))}
      </div>
      <details className="text-xs">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium text-primary-text hover:underline sm:min-h-0">
          Xem tất cả {serialNumbers.length} serial
        </summary>
        <div className="mt-1.5 flex max-h-40 flex-wrap gap-1 overflow-y-auto rounded border border-border bg-muted/30 p-2">
          {serialNumbers.map((serial) => (
            <span
              key={serial}
              className="rounded bg-background px-1.5 py-0.5 font-mono text-xs"
            >
              {serial}
            </span>
          ))}
        </div>
      </details>
    </div>
  );
}
