import { getT } from "@/lib/i18n/server";

type Point = { label: string; value: number };

export async function TrendChart({ data, title }: { data: Point[]; title: string }) {
  const { tn } = await getT();
  const W = 600, H = 200, P = { l: 32, r: 12, t: 12, b: 28 };
  const max = Math.max(1, ...data.map((d) => d.value));
  const top = Math.ceil(max / 4) * 4 || 4;
  const x = (i: number) => P.l + (i * (W - P.l - P.r)) / Math.max(1, data.length - 1);
  const y = (v: number) => P.t + (1 - v / top) * (H - P.t - P.b);
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i)},${y(d.value)}`).join(" ");
  const area = `${line} L${x(data.length - 1)},${H - P.b} L${x(0)},${H - P.b} Z`;
  const total = data.reduce((s, d) => s + d.value, 0);
  const summary = `${title}: ${tn("{n} response", "{n} responses", total)}. ` + data.map((d) => `${d.label} ${d.value}`).join(", ");

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={summary} className="h-auto w-full">
        {[0, 1, 2, 3, 4].map((t) => {
          const v = (top / 4) * t;
          return (
            <g key={t}>
              <line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke="hsl(var(--border))" />
              <text x={P.l - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="hsl(var(--muted-foreground))">{v}</text>
            </g>
          );
        })}
        <path d={area} fill="hsl(var(--primary))" opacity="0.12" />
        <path d={line} fill="none" stroke="hsl(var(--primary))" strokeWidth="2.5" strokeLinejoin="round" />
        {data.map((d, i) => (
          <g key={d.label}>
            <circle cx={x(i)} cy={y(d.value)} r="3.5" fill="hsl(var(--primary))"><title>{`${d.label}: ${d.value}`}</title></circle>
            {(i % 2 === 0 || data.length < 8) && (
              <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="hsl(var(--muted-foreground))">{d.label}</text>
            )}
          </g>
        ))}
      </svg>
    </figure>
  );
}

export async function BarList({ data }: { data: Point[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="space-y-3">
      {data.map((d) => (
        <li key={d.label} className="text-sm">
          <div className="mb-1 flex justify-between gap-2">
            <span className="truncate">{d.label}</span>
            <span className="font-medium tabular-nums">{d.value}</span>
          </div>
          <div className="h-2 rounded-full bg-secondary" aria-hidden>
            <div className="h-2 rounded-full bg-primary" style={{ width: `${(d.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
