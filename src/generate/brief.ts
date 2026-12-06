import type { Config } from "../config.js";
import type { Lead } from "../types.js";
import { designFamily } from "../sources/categories.js";

const DIRECTIONS: Record<string, string> = {
  food: `Warm, appetite-first. Rich food-friendly palette (e.g. tomato, cream, espresso, olive), an expressive serif or display face for headings paired with a clean sans for body. Sections: hero with what they serve + "Call" / "Get directions" buttons, what to expect (menu highlights as categories, not invented dishes or prices), hours, location with map link, FAQ (parking, takeout, reservations — phrased as questions they can confirm), footer.`,
  beauty: `Calm, premium, editorial. Soft neutrals with one confident accent, generous whitespace, elegant serif headings. Sections: hero with "Book" / "Call" CTAs, services as a clean grid (service names only — no invented prices), what a visit is like, hours, location, FAQ, footer.`,
  health: `Trustworthy and reassuring. Clean whites, a calm blue or teal, very legible sans-serif, high contrast, large tap targets. Sections: hero with "Call to book" + "Get directions", services, what to expect on a first visit, accessibility & insurance as questions to call about (don't claim any insurer), hours, location, FAQ, footer.`,
  trades: `Bold, direct, conversion-focused. Strong contrast (e.g. deep navy + safety orange or charcoal + yellow), chunky sans headings, a sticky mobile "Call now" bar. Sections: hero with the main service and service area + big call button, services grid, why call them (licensed/insured ONLY as "ask us about" if not given), how it works (call → quote → job done), service area, hours, FAQ, footer.`,
  professional: `Polished and credible. Restrained palette (ink, warm gray, one accent), refined serif headings, lots of whitespace. Sections: hero with practice area + "Schedule a consultation" CTA, services/practice areas, how the first meeting works, location & hours, FAQ, footer.`,
  fitness: `Energetic and modern. High-contrast dark theme with one vivid accent, bold condensed headings, motion that respects prefers-reduced-motion. Sections: hero with "Try a class" / "Call" CTAs, offerings, what a first visit is like, schedule/hours, location, FAQ, footer.`,
  retail: `Friendly and inviting, neighborhood feel. Bright, clean palette with a distinctive accent; characterful heading font. Sections: hero with what they sell + "Visit us" / "Call", what you'll find (categories, not invented products), why locals come here (no invented claims), hours, location, FAQ, footer.`,
};

export function buildSiteBrief(lead: Lead, cfg: Config): string {
  const family = designFamily(lead.category);
  const facts = [
    ["Business name", lead.name],
    ["Type of business", lead.category],
    ["Address", lead.address],
    ["City", lead.city],
    ["Phone", lead.phone],
    ["Public email", lead.emailSource === "listing" || lead.emailSource === "their-website" ? lead.email : undefined],
    ["Opening hours", lead.openingHours],
    ["Rating", lead.rating ? `${lead.rating} from ${lead.reviewCount ?? "?"} reviews on ${lead.sourceAttribution}` : undefined],
    ["Current website", lead.website],
    ["Current page title", lead.audit?.title],
    ["Current meta description", lead.audit?.metaDescription],
    ["Coordinates", lead.lat && lead.lon ? `${lead.lat}, ${lead.lon}` : undefined],
    ["Notes from the user", lead.notes],
  ]
    .filter(([, v]) => v !== undefined && v !== "")
    .map(([k, v]) => `- **${k}:** ${v}`)
    .join("\n");

  const problems = lead.audit?.issues.length
    ? lead.audit.issues.map((i) => `- ${i.label}: ${i.detail}`).join("\n")
    : "- (not audited)";

  return `# Build a website for ${lead.name}

You are a senior web designer and front-end engineer. Build a complete, beautiful, production-quality
one-page website for the local business below. It will be shown to the owner as a concept to win them
as a client, so it must look clearly better than anything they have now — the kind of site a top agency
would charge thousands for.

## Facts you may use (the ONLY facts you may state)
${facts}

## What's wrong with their current web presence
${problems}

## Design direction
${DIRECTIONS[family]}

Make it distinctive, not a generic template: a considered type scale, a cohesive color system defined
as CSS custom properties, purposeful spacing, subtle depth, tasteful micro-interactions, and a hero
that immediately says what the business is, where it is, and how to contact it.

## Hard rules
1. **Never invent facts.** No made-up reviews, testimonials, quotes, ratings, awards, prices, menu items,
   staff names, years in business, certifications, licenses, insurance claims or guarantees. If a section
   would need facts you don't have, write honest generic copy ("Call us for today's specials") or leave it out.
2. Write all files into the current directory only: \`index.html\`, plus optionally \`styles.css\`,
   \`script.js\` and an \`assets/\` folder. Do not touch anything outside this folder. Do not run shell
   commands, install packages or use the network.
3. Plain static HTML/CSS/JS. No build step, no frameworks, no external JavaScript. One Google Fonts
   stylesheet link is fine; otherwise no external requests.
4. No stock photos or hotlinked images. Use CSS gradients, inline SVG illustration/patterns and SVG icons.
5. Mobile-first and fully responsive (360px to 1440px). Include
   \`<meta name="viewport" content="width=device-width, initial-scale=1">\`.
6. Conversion: a tap-to-call link (\`tel:\`) for the phone number above, a "Get directions" link to
   \`https://www.google.com/maps/search/?api=1&query=<url-encoded name and address>\`, hours shown
   clearly, and on mobile a sticky bottom bar with Call + Directions.
7. SEO: a specific \`<title>\` and meta description, Open Graph tags, and a JSON-LD \`LocalBusiness\`
   (or the most specific subtype) block using only the facts above.
8. Accessibility: semantic landmarks, one \`<h1>\`, visible focus styles, WCAG AA contrast,
   \`prefers-reduced-motion\` respected, alt text / aria-labels on icons.
9. Performance: no layout shift, inline critical CSS or a single small stylesheet, total page weight
   under 200 KB.
10. Add \`<meta name="robots" content="noindex">\` — this is a private preview.
11. At the very bottom of the page add a small, low-key line:
    "Concept preview by ${cfg.sender.company || cfg.sender.name || "an independent designer"} — not the official website of ${lead.name}."

When you're done, reply with a two-line summary of what you built. Do not ask questions; make good
decisions and finish.
`;
}
