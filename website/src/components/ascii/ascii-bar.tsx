const EIGHTHS = ["", "▏", "▎", "▍", "▌", "▋", "▊", "▉"];

/** A bar drawn in eighth-block glyphs, exact to an eighth of a cell. */
export function AsciiBar({ value, max = 100, width = 20, className = "" }: { value: number; max?: number; width?: number; className?: string }) {
  const cells = Math.max(0, Math.min(1, value / max)) * width;
  const full = Math.floor(cells);
  const part = EIGHTHS[Math.round((cells - full) * 7)];
  const filled = "█".repeat(full) + part;
  const rest = "·".repeat(Math.max(0, width - full - (part ? 1 : 0)));
  return (
    <span className={`font-mono whitespace-pre ${className}`} role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
      <span>{filled}</span>
      <span className="text-faint">{rest}</span>
    </span>
  );
}

/** A status badge in brackets, like [ HOT ]. */
export function AsciiBadge({ children, tone = "muted" }: { children: React.ReactNode; tone?: "hot" | "warm" | "accent" | "mint" | "muted" }) {
  const color = { hot: "text-hot", warm: "text-warm", accent: "text-accent", mint: "text-accent-2", muted: "text-muted" }[tone];
  return (
    <span className={`font-mono text-xs whitespace-pre ${color}`}>
      [ <span className="uppercase tracking-wider">{children}</span> ]
    </span>
  );
}
