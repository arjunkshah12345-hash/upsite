# Upsite website

The landing page for Upsite. Next.js 15 (App Router) + Tailwind v4, exported as a fully static site.

```bash
cd website
npm install
npm run dev        # http://localhost:3000
npm run build      # static export to ./out, ready for any static host
```

Before you publish, set your repo URL and domain in `src/lib/site.ts` (`SITE.repo` and `SITE.url`). The install command, nav and footer links all read from there.

## What's on the page

Hero with a dithered planet rim that leans toward the pointer, a typed terminal session, an ASCII night street where the businesses with bad sites light up, the five-step pipeline, a real audit score card, a before/after of the demo dentist in two phone frames (`public/demo/`), the email draft with margin notes, supported agents, guardrails, FAQ and a closing aurora.

## The effects

The visual language follows Leo's (@leodev) libraries: **dithercn** (ordered-dither shaders), **asciicn** (ASCII and terminal components) and **gradients.sh** (grain gradients). The components here are original implementations in that style, with no dependencies:

| File | What it draws |
| --- | --- |
| `src/components/effects/dither-shader.tsx` + `fields.ts` | WebGL ordered Bayer 8×8 dither, one texel per dot, scaled up pixel-crisp. Fields: `HORIZON`, `AURORA`, `CORNER_GLOW`, `CONTOURS`. |
| `src/components/effects/gradient-field.tsx` | WebGL domain-warped gradient with film grain. |
| `src/components/effects/ascii-canvas.tsx` + `painters.ts` | Canvas ASCII glyph grid (the main street, the nebula). |
| `src/components/effects/scramble-text.tsx` | Headline text that resolves through block glyphs. |
| `src/components/ascii/*` | Eighth-block bars, box-drawing frames, the typed terminal. |

Every animation pauses offscreen and in a hidden tab, and draws one still frame when the visitor prefers reduced motion. Shader sources live in `effects/shaders.ts` and `effects/fields.ts`.

### Using Leo's actual components

The machine this was built on couldn't reach the shadcn registries, so the original packages aren't vendored in. `components.json` already lists their registries, so on your machine you can pull them in:

```bash
npx shadcn@latest add https://dithercn.dev/r/dithercn-skill.json
npx shadcn@latest add https://asciicn.dev/r/asciicn-skill.json
npx shadcn@latest add @gradients/grain-gradient
```

Check each site's docs for the exact component names, then swap them into `src/components/scenes.tsx`, which is the one file that wires effects to sections. The theme exposes `--primary` so registry components pick up the accent colour.

"ditherkit" was in the brief, but no library by that name could be found, so nothing here depends on it.

## Fonts

Onest, JetBrains Mono and Caveat, self-hosted through `@fontsource`, so builds need no network beyond npm.
