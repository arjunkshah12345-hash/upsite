"use client";

import { useState } from "react";

/** A one-line command with a copy button; copies every line when given several. */
export function CopyCommand({ lines, className = "" }: { lines: readonly string[]; className?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked: the text is still selectable */
    }
  };
  return (
    <div className={`group relative rounded-xl border border-border bg-surface/80 font-mono text-[13px] backdrop-blur ${className}`}>
      <pre className="overflow-x-auto px-4 py-3 pr-20 leading-6">
        {lines.map((l) => (
          <div key={l}>
            <span className="select-none text-accent">$ </span>
            <span className="text-foreground">{l}</span>
          </div>
        ))}
      </pre>
      <button
        type="button"
        onClick={copy}
        className="absolute top-2.5 right-2.5 rounded-md border border-border bg-surface-2 px-2.5 py-1 text-xs text-muted transition hover:border-border-strong hover:text-foreground"
        aria-label="Copy the install commands"
      >
        {copied ? "copied ✓" : "copy"}
      </button>
    </div>
  );
}
