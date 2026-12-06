"use client";

// Client wrappers that pair an effect with its painter or field, so server
// components can place them without passing functions across the boundary.

import { AsciiCanvas } from "./effects/ascii-canvas";
import { DitherShader } from "./effects/dither-shader";
import { AURORA, CONTOURS, CORNER_GLOW, HORIZON } from "./effects/fields";
import { paintMainStreet, paintNebula } from "./effects/painters";

const PALETTE = ["rgb(255 255 255 / 0.16)", "rgb(255 255 255 / 0.4)", "--accent", "--warm", "--accent-2"];

export function MainStreet({ className = "" }: { className?: string }) {
  return (
    <AsciiCanvas
      paint={paintMainStreet}
      palette={PALETTE}
      fontSize={12}
      className={className}
      label="A main street of small shops at night, drawn in glyphs, with a scan line passing over them"
    />
  );
}

export function Nebula({ className = "" }: { className?: string }) {
  return <AsciiCanvas paint={paintNebula} palette={PALETTE} fontSize={11} fps={20} className={className} />;
}

export function HorizonDither({ className = "" }: { className?: string }) {
  return <DitherShader field={HORIZON} inks={["--accent", "#c9b8ff"]} cell={3} className={className} />;
}

export function AuroraDither({ className = "" }: { className?: string }) {
  return <DitherShader field={AURORA} inks={["--accent", "--accent-2"]} cell={3} className={className} />;
}

export function GlowDither({ className = "" }: { className?: string }) {
  return <DitherShader field={CORNER_GLOW} inks={["--accent", "#c9b8ff"]} cell={2} fps={20} className={className} />;
}

export function ContourDither({ className = "" }: { className?: string }) {
  return <DitherShader field={CONTOURS} inks={["#3a3a48", "#5a5a72"]} cell={2} fps={15} className={className} />;
}
