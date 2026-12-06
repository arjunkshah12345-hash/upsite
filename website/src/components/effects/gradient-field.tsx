"use client";

import { useEffect, useRef } from "react";
import { createProgram, type GLProgram } from "./gl";
import { GRADIENT_FRAGMENT } from "./shaders";
import { cssVar, hexToRgb, useAnimationLoop } from "./use-animation";

/**
 * A slow, warped, grainy gradient drawn live: three colours folded together by
 * domain-warped noise, with film grain on top. Renders at a reduced resolution
 * (it is soft anyway) and is transparent toward the edges by `fade`.
 */
export function GradientField({
  colors = ["--accent", "#3b2fd1", "#08080a"],
  speed = 1,
  warp = 0.5,
  grain = 0.35,
  fade = 0.0,
  className = "",
}: {
  colors?: [string, string, string];
  speed?: number;
  warp?: number;
  grain?: number;
  /** 0 = edge to edge, 1 = fades to transparent toward the edges */
  fade?: number;
  className?: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const prog = useRef<GLProgram | null>(null);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    prog.current = createProgram(c, GRADIENT_FRAGMENT);
    return () => {
      prog.current?.dispose();
      prog.current = null;
    };
  }, []);

  useEffect(() => {
    const el = wrap.current;
    const c = canvas.current;
    if (!el || !c) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      const scale = 0.5; // soft by nature, so half resolution is plenty
      c.width = Math.max(1, Math.round(r.width * scale));
      c.height = Math.max(1, Math.round(r.height * scale));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useAnimationLoop(
    wrap,
    (t) => {
      const p = prog.current;
      const c = canvas.current;
      if (!p || !c) return;
      const { gl, uniform } = p;
      const resolve = (v: string) => hexToRgb(v.startsWith("--") ? cssVar(v) : v);
      gl.uniform2f(uniform("u_res"), c.width, c.height);
      gl.uniform1f(uniform("u_time"), t * speed);
      gl.uniform1f(uniform("u_warp"), warp);
      gl.uniform1f(uniform("u_grain"), grain);
      gl.uniform1f(uniform("u_fade"), fade);
      gl.uniform3fv(uniform("u_a"), resolve(colors[0]));
      gl.uniform3fv(uniform("u_b"), resolve(colors[1]));
      gl.uniform3fv(uniform("u_c"), resolve(colors[2]));
      p.draw();
    },
    { fps: 30 },
  );

  return (
    <div ref={wrap} aria-hidden className={`pointer-events-none ${className}`}>
      <canvas ref={canvas} className="block h-full w-full" />
    </div>
  );
}
