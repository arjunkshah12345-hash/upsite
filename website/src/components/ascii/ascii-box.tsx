/**
 * A box-drawing frame around any content: ┌─ title ──┐ … └──┘.
 * Corners and rules are real glyphs; the sides are drawn as 1px lines centred
 * in the glyph cell, so the frame stays continuous at any height.
 */
export function AsciiBox({
  title,
  right,
  children,
  className = "",
  tone = "text-faint",
}: {
  title?: React.ReactNode;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  tone?: string;
}) {
  const rule = "─".repeat(400);
  return (
    <div className={`relative font-mono text-[13px] leading-6 ${className}`}>
      <div className={`flex items-center whitespace-pre select-none ${tone}`} aria-hidden={!title}>
        <span>┌─</span>
        {title ? <span className="px-1 text-muted">{title}</span> : null}
        <span className="min-w-0 flex-1 overflow-hidden">{rule}</span>
        {right ? <span className="px-1 text-muted">{right}</span> : null}
        <span>─┐</span>
      </div>
      <div className="relative px-[2ch]">
        <span aria-hidden className={`absolute inset-y-0 left-[0.5ch] w-px bg-current opacity-60 ${tone}`} />
        <span aria-hidden className={`absolute inset-y-0 right-[0.5ch] w-px bg-current opacity-60 ${tone}`} />
        {children}
      </div>
      <div className={`flex whitespace-pre select-none ${tone}`} aria-hidden>
        <span>└</span>
        <span className="min-w-0 flex-1 overflow-hidden">{rule}</span>
        <span>┘</span>
      </div>
    </div>
  );
}
