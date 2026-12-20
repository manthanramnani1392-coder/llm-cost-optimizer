import type { LineResult } from "../lib/engine";

const LEVERS: { key: keyof Omit<LineResult["savings"], "total">; label: string }[] = [
  { key: "downgrade", label: "Model downgrade" },
  { key: "routing", label: "Routing easy requests" },
  { key: "batch", label: "Batch pricing" },
  { key: "caching", label: "Prompt caching" },
  { key: "committed", label: "Committed capacity (20%)" },
];

function money(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: Math.abs(value) < 100 ? 2 : 0,
  }).format(value);
}

export default function LeverChart({ byLever }: { byLever: LineResult["savings"] }) {
  const max = Math.max(...LEVERS.map((l) => byLever[l.key]), 1);

  return (
    <section aria-labelledby="levers-heading" className="rounded-lg border border-zinc-300 p-4">
      <h3 id="levers-heading" className="text-lg font-semibold">
        Where your monthly savings come from
      </h3>
      <ul className="mt-3 grid gap-3">
        {LEVERS.map((lever) => {
          const value = byLever[lever.key];
          const width = Math.max((value / max) * 100, value > 0 ? 2 : 0);
          return (
            <li key={lever.key}>
              <div className="flex justify-between text-sm">
                <span>{lever.label}</span>
                <span className="font-medium">{money(value)}</span>
              </div>
              <div className="mt-1 h-3 w-full rounded bg-zinc-200" aria-hidden="true">
                <div className="h-3 rounded bg-green-700" style={{ width: `${width}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}