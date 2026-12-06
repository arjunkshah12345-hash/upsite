"use client";

import { useEffect, useRef, useState } from "react";
import { AsciiBox } from "./ascii-box";
import { prefersReducedMotion } from "../effects/use-animation";

type Seg = { t: string; c?: string };
type Line = { cmd: string } | { out: Seg[] };

// What `upsite` actually prints for the sample town, trimmed for the page.
const SESSION: Line[] = [
  { cmd: 'upsite find --area "Springfield" --category dentist' },
  { out: [{ t: "✔ ", c: "text-accent-2" }, { t: "38 businesses from OpenStreetMap " }, { t: "(© OSM contributors)", c: "text-faint" }] },
  { cmd: "upsite audit" },
  { out: [{ t: "100 ", c: "text-hot" }, { t: "Bright Smile Dental   " }, { t: "not mobile-friendly · no https · © 2014", c: "text-faint" }] },
  { out: [{ t: " 90 ", c: "text-hot" }, { t: "The Daily Grind Café  " }, { t: "parked domain", c: "text-faint" }] },
  { out: [{ t: " 85 ", c: "text-hot" }, { t: "Kowalski Plumbing     " }, { t: "facebook page only", c: "text-faint" }] },
  { out: [{ t: " 25 ", c: "text-muted" }, { t: "Northside Auto Repair " }, { t: "no https", c: "text-faint" }] },
  { cmd: "upsite generate --top 3 --agent claude" },
  { out: [{ t: "▸ ", c: "text-accent" }, { t: "claude -p ", c: "text-muted" }, { t: '"Build the site in BRIEF.md"', c: "text-faint" }] },
  { out: [{ t: "✔ ", c: "text-accent-2" }, { t: "bright-smile-dental  " }, { t: "tap-to-call · hours · map · noindex", c: "text-faint" }] },
  { cmd: "upsite draft bright-smile-dental" },
  { out: [{ t: "✔ ", c: "text-accent-2" }, { t: "draft ready  " }, { t: "lint: 0 problems · nothing sent", c: "text-faint" }] },
  { cmd: "upsite ui" },
  { out: [{ t: "➜ ", c: "text-accent" }, { t: "http://127.0.0.1:4747  " }, { t: "review, approve, send one", c: "text-faint" }] },
];

export function Terminal({ className = "" }: { className?: string }) {
  const [step, setStep] = useState({ line: 0, chars: 0 });
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setStep({ line: SESSION.length, chars: 0 });
      return;
    }
    let timer: ReturnType<typeof setTimeout>;
    let visible = false;
    let state = { line: 0, chars: 0 };
    const next = () => {
      if (!visible) return;
      const cur = SESSION[state.line];
      if (!cur) {
        timer = setTimeout(() => {
          state = { line: 0, chars: 0 };
          setStep(state);
          next();
        }, 4200);
        return;
      }
      if ("cmd" in cur && state.chars < cur.cmd.length) {
        state = { ...state, chars: state.chars + 1 };
        setStep(state);
        timer = setTimeout(next, 24 + Math.random() * 46);
        return;
      }
      state = { line: state.line + 1, chars: 0 };
      setStep(state);
      const after = SESSION[state.line];
      timer = setTimeout(next, "cmd" in cur ? 380 : after && "cmd" in after ? 700 : 160);
    };
    const io = new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting;
      if (visible && !was) next();
      if (!visible) clearTimeout(timer);
    });
    if (ref.current) io.observe(ref.current);
    return () => {
      io.disconnect();
      clearTimeout(timer);
    };
  }, []);

  const lines = SESSION.slice(0, step.line + 1);
  return (
    <div ref={ref} className={className}>
      <AsciiBox title="upsite — ~/clients" right={<span className="text-faint">zsh</span>} className="bg-background/70 backdrop-blur-sm">
        <div className="min-h-[21.5rem] py-2 text-[12px] sm:text-[13px]" aria-label="An example Upsite terminal session" role="img">
          {lines.map((l, i) => {
            const isCurrent = i === step.line;
            if ("cmd" in l) {
              const text = isCurrent ? l.cmd.slice(0, step.chars) : l.cmd;
              return (
                <div key={i} className="truncate whitespace-pre">
                  <span className="text-accent">$ </span>
                  <span className="text-foreground">{text}</span>
                  {isCurrent ? <span className="cursor-blink text-accent">█</span> : null}
                </div>
              );
            }
            if (isCurrent) return null;
            return (
              <div key={i} className="truncate whitespace-pre pl-[2ch] text-muted">
                {l.out.map((s, j) => (
                  <span key={j} className={s.c}>
                    {s.t}
                  </span>
                ))}
              </div>
            );
          })}
          {step.line >= SESSION.length ? (
            <div>
              <span className="text-accent">$ </span>
              <span className="cursor-blink text-accent">█</span>
            </div>
          ) : null}
        </div>
      </AsciiBox>
    </div>
  );
}
