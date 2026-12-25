import { escapeHtmlText } from "@/lib/security/sanitize";

type Item = { label: string; value: number };

export function SimpleBarChart({ items, maxBars = 10 }: { items: Item[]; maxBars?: number }) {
  const slice = items.slice(0, maxBars);
  const max = Math.max(1, ...slice.map((i) => i.value));

  if (slice.length === 0) {
    return <p className="text-sm text-muted-foreground">No data for this range yet.</p>;
  }

  return (
    <ul className="space-y-2">
      {slice.map((item) => (
        <li key={item.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-sm">
          <div className="min-w-0">
            <div className="truncate text-foreground" title={escapeHtmlText(item.label)}>
              {item.label}
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-accent/80"
                style={{ width: `${Math.round((item.value / max) * 100)}%` }}
              />
            </div>
          </div>
          <span className="tabular-nums text-muted-foreground">{item.value}</span>
        </li>
      ))}
    </ul>
  );
}