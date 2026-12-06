# Upsite

**Find local businesses with bad or missing websites, build each one a better site with your own coding agent, and send a short, personal email — one you've read and approved.**

Upsite runs on your machine. It uses the coding agent you already pay for (Claude Code, OpenAI Codex, Gemini CLI, Cursor CLI or opencode) to design the sites, so there's no Upsite server, no API bill from us and no account to create.

```
find → audit → generate → draft → you approve → send one
```

- **Find** businesses by area and category from OpenStreetMap (free), Google Places (your API key) or your own CSV.
- **Audit** each current web presence and score it 0–100: no website, Facebook-only, parked domain, broken or erroring site, invalid SSL, no HTTPS, not mobile-friendly, ancient tech, stale © year, slow, no tap-to-call, no booking path, no local-business schema. Optional Google PageSpeed score.
- **Generate** a modern, fast, mobile-first one-page site per business by driving your coding agent with a detailed design brief, or with the built-in template (no AI needed). Every site gets a sticky call/directions bar, hours, map link, LocalBusiness JSON-LD and Open Graph tags.
- **Preview** desktop and phone side by side in a local web app.
- **Draft** a short email that opens with the specific problem Upsite found, shows the new site, makes one clear offer and asks for a one-word reply.
- **Approve and send** one email at a time through your own mail account, with a daily cap, an unsubscribe line and your postal address on every message. There is no bulk-send mode.

> Every generated site carries a small "Concept preview — not the official website of …" line and a `noindex` tag, so a preview can never be mistaken for the business's real site.

## Quick start

Requires Node.js 20+.

```bash
git clone https://github.com/arjunkshah12345-hash/upsite && cd upsite
npm install
npm run build
npm link              # puts `upsite` on your PATH (or use: node dist/cli.js …)
upsite demo         # sample businesses in a made-up town, then opens http://localhost:4747
```

The demo serves fake websites from localhost, audits them, builds six new sites with the built-in template, drafts six emails and opens the UI. Sample email addresses use the reserved `.example` domain, so nothing can be delivered. Run `upsite demo --agent claude` to see your own agent do the designing.

Three sites the built-in template made for the demo businesses are in [`examples/`](examples/) — open their `index.html` in a browser.

## Real use

```bash
upsite init                      # writes upsite.config.json
# edit it: sender name, email, postal address, and sources.contact
upsite doctor                    # checks config + which coding agents are installed

upsite find --area "Austin, TX" --category plumber --limit 40
upsite list --grade hot
upsite generate --top 5 --agent claude
upsite draft <id>
upsite ui                        # review sites + emails, approve, send
```

Or in one go (never sends): `upsite run --area "Austin, TX" --category plumber --top 5 --agent claude`

### Data sources

| Source | Key needed | Notes |
|---|---|---|
| `osm` (default) | No | [Nominatim](https://operations.osmfoundation.org/policies/nominatim/) to locate the area, [Overpass](https://wiki.openstreetmap.org/wiki/Overpass_API) to find businesses. One request each per search. You must set `sources.contact` (an email or URL) so the OSM services can identify you. Data © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). Coverage of websites/phones varies by city. |
| `google` | `GOOGLE_PLACES_API_KEY` | [Places API (New) Text Search](https://developers.google.com/maps/documentation/places/web-service/text-search), billed to your Google Cloud account. Best coverage, ratings and hours. Follow the [Maps Platform Terms](https://cloud.google.com/maps-platform/terms) on attribution and how long you keep Places content. |
| `csv` | No | `--csv list.csv` with a `name` column and any of `category, address, city, phone, email, website, hours, notes`. |

Upsite does not scrape search engines, maps or directories. When it audits a business's own website it reads `robots.txt` first (and skips the site if it asks), then makes one homepage request, with a User-Agent that names the tool.

Categories: `restaurant, cafe, bakery, bar, salon, barber, nails, spa, dentist, doctor, chiropractor, vet, plumber, electrician, hvac, roofer, carpenter, painter, locksmith, auto-repair, car-wash, florist, gym, yoga, lawyer, accountant, real-estate, photographer, tattoo, pet-grooming, dry-cleaning, hardware, clothes, jeweller, bike, butcher, tailor` — or any raw OSM tag such as `shop=bicycle`.

### Coding agents

Upsite writes a `BRIEF.md` (facts, what's wrong with the current site, a design direction for that kind of business, and hard rules) into an empty folder and runs your agent there non-interactively:

| `--agent` | Command it runs | Permissions |
|---|---|---|
| `claude` | `claude -p … --permission-mode acceptEdits --allowedTools Read,Write,Edit,Glob,Grep` | file edits only, no shell |
| `codex` | `codex exec --skip-git-repo-check --sandbox workspace-write …` | writes in the site folder |
| `gemini` | `gemini -p … --approval-mode auto_edit` | auto-approves edits only |
| `cursor` | `cursor-agent -p … --output-format text` | |
| `opencode` | `opencode run …` | |
| `template` | built-in, no AI | — |

The brief forbids inventing reviews, prices, awards, staff or credentials, external scripts and stock photos. After the agent finishes, Upsite checks the output itself rather than trusting it: it adds the viewport tag, `noindex` and the concept-preview line if missing, and warns about hotlinked images, external scripts, review/award language, missing tap-to-call and page weight.

CLI flags change between versions. If your agent's flags differ, override them in `upsite.config.json`:

```json
"agent": {
  "default": "claude",
  "timeoutMinutes": 15,
  "custom": { "claude": { "command": "claude", "args": ["-p", "{prompt}", "--permission-mode", "acceptEdits"] } }
}
```

`{prompt}` is the short instruction; `{briefFile}` is the absolute path to `BRIEF.md`. You can add any other CLI the same way.

The agent can also write the email (`--writer claude`). The compliance footer is always added by Upsite's code, never by the model.

### Showing the business its new site

Generated sites are plain static folders (`upsite-data/sites/<id>/`). To put a link in the email:

1. `upsite export <id>` and deploy that folder anywhere static (Netlify Drop, Cloudflare Pages, GitHub Pages, your own server).
2. Set `outreach.previewBaseUrl` (sites are expected at `<base>/<id>/`) or paste the link in the UI, then redraft.

If you install Playwright (`npm i -D playwright && npx playwright install chromium`) or have Chrome/Chromium on your PATH, Upsite also takes a screenshot of each site and attaches it to the email.

## Sending, and the rules it enforces

By default `outreach.transport` is `"eml"`: "sending" writes a standard `.eml` file to `upsite-data/outbox/` that you open in your mail app and send yourself. To send directly through your own account, set `"transport": "smtp"` and:

```bash
export UPSITE_SMTP_HOST=smtp.gmail.com UPSITE_SMTP_PORT=587
export UPSITE_SMTP_USER=you@yourdomain.com UPSITE_SMTP_PASS='your app password'
```

(For Gmail/Google Workspace use an [app password](https://support.google.com/accounts/answer/185833). Use a domain with SPF, DKIM and DMARC set up.)

Before any email leaves, Upsite checks, in code:

- **You approved this exact email.** Approval stores a hash of recipient + subject + body; any edit revokes it.
- **You confirmed the recipient** by typing it (CLI) or in the send dialog (UI). One email per command or click; there is no "send all".
- **Your sender name, email and postal address are filled in**, and the body contains the postal address and an unsubscribe line. A `List-Unsubscribe` header is added.
- **The address isn't on your do-not-contact list** (`upsite suppress <email|domain>` or the UI button) and hasn't been emailed before. No automated follow-ups.
- **Daily cap** (`outreach.dailyCap`, default 20, hard maximum 100) and **spacing** between sends (`minSecondsBetweenSends`, default 90).
- **The subject isn't deceptive**: no `Re:`/`Fwd:`, no fake "following up" or invoice language. Drafts are also linted for spam-trigger phrases, length and link count.

Only email addresses the business published (in its listing or on its own site), ones in your CSV, or ones you type are used. Upsite never guesses addresses.

**You're responsible for following the law where you and your recipients are.** The US CAN-SPAM Act allows one-to-one B2B email with an accurate sender, honest subject, postal address and working opt-out, which Upsite builds in. Canada (CASL), the UK and EU (PECR/GDPR) and others are stricter about consent for commercial email, especially to sole traders. If in doubt, call or visit instead — the generated site works just as well on a phone screen across the counter. This isn't legal advice.

## Local web app

`upsite ui` serves the app on `127.0.0.1` only. It uses a per-run token on every API call and rejects requests for any other hostname (DNS-rebinding guard). Generated sites are served with a `sandbox` Content-Security-Policy so a preview can't reach the app's API.

## Where things live

```
upsite.config.json
upsite-data/
  leads/<id>.json        business, audit, draft, status
  sites/<id>/            generated website
  screenshots/<id>.png
  outbox/*.eml           exported emails
  logs/                  agent output + the brief each agent got
  sends.jsonl            every send, for the daily cap and dedupe
  suppression.json       do-not-contact list
```

All plain JSON, easy to back up or inspect.

## Website

`website/` is the landing page for Upsite (Next.js + Tailwind, static export, dithered and ASCII effects). See [`website/README.md`](website/README.md).

```bash
cd website && npm install && npm run dev
```

## Repo layout

```
src/            the CLI and local server (TypeScript)
ui/             the local web app (one HTML file)
test/           node:test suite
examples/       sites the built-in template made for the demo
samples/        demo fixtures: fake old websites for a made-up town
website/        the marketing site
```

## Development

```bash
npm test            # 34 tests: audit, sources, generation (with a stub agent CLI), outreach gates, server security
npm run typecheck
npm run dev -- demo # run from source with tsx
```

The agent tests use a fake `claude` executable, so the test suite never calls a real model.

## License

MIT
