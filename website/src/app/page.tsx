import { AsciiBadge, AsciiBar } from "@/components/ascii/ascii-bar";
import { AsciiBox } from "@/components/ascii/ascii-box";
import { Terminal } from "@/components/ascii/terminal";
import { CopyCommand } from "@/components/copy-command";
import { GradientField } from "@/components/effects/gradient-field";
import { ScrambleText } from "@/components/effects/scramble-text";
import { AuroraDither, ContourDither, GlowDither, HorizonDither, MainStreet, Nebula } from "@/components/scenes";
import { asset, INSTALL, SITE } from "@/lib/site";

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Street />
        <Pipeline />
        <Audit />
        <BeforeAfter />
        <Email />
        <Agents />
        <Guardrails />
        <Faq />
        <Closing />
      </main>
      <Footer />
    </>
  );
}

/* ------------------------------------------------------------------ */

function Logo() {
  return (
    <span className="flex items-center gap-2 font-mono text-[15px] font-medium tracking-tight">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset("/icon.svg")} alt="" width={18} height={18} className="pixelated" />
      upsite
    </span>
  );
}

function Nav() {
  return (
    <header className="sticky top-0 z-40 px-4 pt-3">
      <nav className="mx-auto flex max-w-5xl items-center justify-between rounded-full border border-border bg-background/70 px-4 py-2 backdrop-blur-md">
        <a href="#top" aria-label="Upsite home">
          <Logo />
        </a>
        <div className="hidden items-center gap-6 text-sm text-muted sm:flex">
          <a className="transition hover:text-foreground" href="#how">How it works</a>
          <a className="transition hover:text-foreground" href="#email">The email</a>
          <a className="transition hover:text-foreground" href="#rules">Guardrails</a>
          <a className="transition hover:text-foreground" href="#faq">FAQ</a>
        </div>
        <a
          href={SITE.repo}
          className="flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-sm text-foreground transition hover:border-border-strong"
        >
          <GitHubIcon />
          <span>GitHub</span>
        </a>
      </nav>
    </header>
  );
}

function Hero() {
  return (
    <section id="top" className="relative isolate -mt-14 overflow-hidden pt-36 pb-10 sm:pt-44">
      <HorizonDither className="absolute inset-x-0 bottom-0 -z-10 h-[62%] opacity-90" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-24 bg-gradient-to-t from-background to-transparent" />
      <div className="mx-auto max-w-3xl px-5 text-center">
        <a
          href={SITE.repo}
          className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/70 px-3 py-1 font-mono text-xs text-muted backdrop-blur transition hover:text-foreground"
        >
          <span className="text-accent-2">●</span> open source · MIT · runs on your machine
        </a>
        <h1 className="mt-6 text-[2.6rem] leading-[1.04] font-semibold tracking-[-0.035em] text-balance sm:text-6xl">
          Find the businesses with bad websites. <span className="text-muted">Build them better ones.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-[17px] leading-relaxed text-muted text-pretty">
          Upsite finds local businesses with a broken, dated or missing website, has <span className="text-foreground">Claude Code</span>,{" "}
          <span className="text-foreground">Codex</span> or <span className="text-foreground">Gemini</span> design each one a fast new site, and drafts a short email you approve before it&apos;s sent.
        </p>
        <div className="relative mx-auto mt-8 max-w-xl text-left">
          <CopyCommand lines={INSTALL} />
          <p className="pointer-events-none absolute -right-2 -bottom-10 rotate-[-4deg] font-hand text-xl text-accent sm:-right-28 sm:bottom-6">
            ← uses your own agent plan,
            <br />
            &nbsp;&nbsp;&nbsp;no API bill from us
          </p>
        </div>
      </div>
      <div className="relative mx-auto mt-20 max-w-3xl px-5">
        <Terminal />
      </div>
    </section>
  );
}

function Street() {
  return (
    <section className="relative mx-auto max-w-6xl px-5 pt-16">
      <div className="relative h-64 overflow-hidden rounded-2xl border border-border bg-surface/40 sm:h-80">
        <MainStreet className="absolute inset-0" />
        <div className="absolute top-4 left-5 font-mono text-xs text-faint">
          <ScrambleText text="SPRINGFIELD · 38 BUSINESSES · 11 WITH A BAD SITE" />
        </div>
      </div>
      <p className="mt-3 text-center font-mono text-xs text-faint">
        every street has them: the parked domain, the Facebook-only plumber, the dentist stuck in 2014
      </p>
    </section>
  );
}

const STEPS = [
  {
    n: "01",
    title: "Find",
    body: "Search an area and a category on OpenStreetMap (free), Google Places (your key) or your own CSV. No scraping.",
    glyph: "⌕",
  },
  {
    n: "02",
    title: "Audit",
    body: "Score each current web presence 0–100: no site, Facebook only, parked, broken, no HTTPS, not mobile, dated, slow.",
    glyph: "▤",
  },
  {
    n: "03",
    title: "Generate",
    body: "Your coding agent gets a design brief with only real facts and builds a fast one-page site you can preview.",
    glyph: "▣",
  },
  {
    n: "04",
    title: "Draft",
    body: "A short, honest email that opens with the problem it found, shows the new site and asks for a one-word reply.",
    glyph: "✉",
  },
  {
    n: "05",
    title: "You approve",
    body: "Read it, edit it, approve it. Then send one at a time from your own mail, under a daily cap.",
    glyph: "✓",
  },
];

function Pipeline() {
  return (
    <section id="how" className="mx-auto max-w-5xl scroll-mt-24 px-5 pt-32">
      <SectionHead eyebrow="HOW IT WORKS" title="One command per step. Nothing leaves without you." />
      <ol className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {STEPS.map((s) => (
          <li key={s.n} className="group relative overflow-hidden rounded-xl border border-border bg-surface p-4 transition hover:border-border-strong">
            <div className="dot-surface absolute inset-0 opacity-0 transition group-hover:opacity-100" />
            <div className="relative">
              <div className="flex items-center justify-between font-mono text-xs text-faint">
                <span>{s.n}</span>
                <span className="text-lg text-accent">{s.glyph}</span>
              </div>
              <h3 className="mt-6 font-medium">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

const ISSUES: [number, string, string][] = [
  [30, "Not mobile-friendly", "no viewport tag"],
  [25, "Not secure", "served over plain HTTP"],
  [20, "Outdated tech", "<font>, <center>, FrontPage, tables"],
  [12, "Looks unmaintained", "footer says © 2014"],
  [6, "No tap-to-call", "phone isn't a link"],
  [6, "No contact or booking", "no form or booking link"],
  [4, "No search description", "missing meta description"],
  [4, "No local business data", "no LocalBusiness schema"],
];

function Audit() {
  return (
    <section className="mx-auto max-w-5xl px-5 pt-32">
      <div className="grid items-start gap-10 lg:grid-cols-[1fr_1.15fr]">
        <div>
          <SectionHead align="left" eyebrow="THE AUDIT" title="It knows why the site is bad, so the email can say so." />
          <p className="mt-5 leading-relaxed text-muted">
            Upsite reads <code className="font-mono text-[0.9em] text-foreground">robots.txt</code>, makes one homepage request, and scores what it finds. The top issue becomes the
            angle of the email: a dentist that&apos;s unreadable on phones hears about phones, a parked domain hears about the parked domain.
          </p>
          <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2">
            <AsciiBadge tone="hot">hot ≥ 70</AsciiBadge>
            <AsciiBadge tone="warm">warm ≥ 40</AsciiBadge>
            <AsciiBadge>cold</AsciiBadge>
          </div>
        </div>
        <div className="relative overflow-hidden rounded-2xl border border-border bg-surface p-5">
          <GlowDither className="absolute inset-0 opacity-50" />
          <div className="relative">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-xs text-faint">bright-smile-dental · dentist · Springfield</p>
                <p className="mt-1 text-lg font-medium">Bright Smile Dental</p>
              </div>
              <div className="text-right">
                <p className="font-mono text-4xl font-semibold tracking-tight text-hot">
                  <ScrambleText text="100" speed={90} />
                </p>
                <AsciiBadge tone="hot">hot</AsciiBadge>
              </div>
            </div>
            <ul className="mt-5 space-y-1.5 font-mono text-[12.5px]">
              {ISSUES.map(([w, label, detail]) => (
                <li key={label} className="grid grid-cols-[2.2rem_1fr] items-center gap-x-2 sm:grid-cols-[2.2rem_11rem_1fr]">
                  <span className="text-right text-muted">+{w}</span>
                  <span className="truncate text-foreground">{label}</span>
                  <span className="col-start-2 truncate text-faint sm:col-start-auto">
                    <AsciiBar value={w} max={30} width={10} className="mr-2 text-accent" />
                    {detail}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

function Phone({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <figure className="flex flex-col items-center">
      <div className="relative h-[540px] w-[270px] overflow-hidden rounded-[2.35rem] border border-white/15 bg-[#0a0a0c] p-[9px] shadow-[0_28px_70px_-28px_rgb(0_0_0/0.85)] ring-1 ring-white/5">
        <div className="pointer-events-none absolute top-[14px] left-1/2 z-20 h-[22px] w-[86px] -translate-x-1/2 rounded-full bg-black" />
        <div className="relative h-full w-full overflow-hidden rounded-[1.85rem] bg-[#0b3a4a]">{children}</div>
      </div>
      <figcaption className="mt-4 font-mono text-[11px] tracking-[0.08em] text-muted uppercase">{label}</figcaption>
    </figure>
  );
}

function lockPhonePreview(iframe: HTMLIFrameElement) {
  try {
    iframe.contentWindow?.scrollTo(0, 0);
  } catch {
    /* sandbox / cross-origin — ignore */
  }
}

function BeforeAfter() {
  return (
    <section className="relative isolate mx-auto max-w-5xl px-5 pt-32">
      <SectionHead eyebrow="BEFORE / AFTER" title="Same business, same facts, a site that works on a phone." />
      <div className="relative mt-14">
        <GradientField
          className="absolute inset-x-[-8%] top-16 bottom-16 -z-10 opacity-45 blur-3xl"
          fade={1}
          colors={["#0e7490", "#123a4a", "#08080a"]}
        />
        <div className="flex flex-col items-center justify-center gap-12 sm:flex-row sm:gap-14">
          <Phone label="before · FrontPage, © 2014">
            <iframe
              src={asset("/demo/before-phone.html")}
              title="Bright Smile Dental's current site, as a phone shows it"
              sandbox=""
              loading="eager"
              scrolling="no"
              onLoad={(e) => lockPhonePreview(e.currentTarget)}
              className="h-full w-full border-0 bg-white"
            />
          </Phone>
          <div className="hidden select-none font-hand text-4xl leading-none text-accent sm:block" aria-hidden>
            →
          </div>
          <Phone label="after · built by your agent">
            <iframe
              src={asset("/demo/after-phone.html")}
              title="The new site Upsite built for Bright Smile Dental"
              sandbox=""
              loading="eager"
              scrolling="no"
              onLoad={(e) => lockPhonePreview(e.currentTarget)}
              className="h-full w-full border-0"
            />
          </Phone>
        </div>
        <p className="mx-auto mt-10 max-w-lg text-center text-sm leading-relaxed text-muted">
          Every generated site has tap-to-call, hours, a map link and LocalBusiness data, plus a small{" "}
          <span className="text-foreground">&ldquo;concept preview&rdquo;</span> line and a <code className="font-mono text-[0.9em]">noindex</code> tag so it&apos;s never mistaken for the real thing.
        </p>
      </div>
    </section>
  );
}

/** A handwritten margin note beside the paragraph it sits in (xl screens and up, where there is room). */
function Note({ children }: { children: React.ReactNode }) {
  return (
    <span aria-hidden className="pointer-events-none absolute top-0 left-[calc(100%+3.25rem)] hidden w-52 font-hand text-lg leading-tight text-accent xl:block">
      ← {children}
    </span>
  );
}

function Email() {
  return (
    <section id="email" className="mx-auto max-w-5xl scroll-mt-24 px-5 pt-32">
      <SectionHead eyebrow="THE EMAIL" title="Short, specific, honest. Written to get a reply." />
      <div className="relative mx-auto mt-12 max-w-2xl">
        <AsciiBox title="draft · bright-smile-dental" right={<span className="text-accent-2">lint ✓</span>} className="bg-surface/60">
          <div className="py-3 font-sans text-[14.5px] leading-relaxed">
            <dl className="relative grid grid-cols-[4.5rem_1fr] gap-y-1 border-b border-border pb-3 font-mono text-[12.5px]">
              <dt className="text-faint">to</dt>
              <dd className="text-muted">frontdesk@brightsmile.example</dd>
              <dt className="text-faint">subject</dt>
              <dd className="text-foreground">Bright Smile Dental&apos;s site on phones</dd>
            </dl>
            <div className="space-y-3 pt-3 text-foreground/90">
              <p>Hi Bright Smile Dental team,</p>
              <p className="relative">
                <Note>opens with the exact problem it found</Note>
                I was looking for a dentist in Springfield on my phone and opened your website. <mark className="bg-accent/15 text-foreground">It loads as a tiny desktop page you have to pinch and zoom to read.</mark>
              </p>
              <p>Rather than just point that out, I designed a new homepage for you, and I&apos;d be glad to send you the link.</p>
              <p className="relative">
                <Note>one clear offer, at your price</Note>
                It works well on phones, has tap-to-call, your hours and directions up front, and it loads fast. <mark className="bg-accent/15 text-foreground">If you like it, I can get it live on your own domain this week for $600 one-time</mark>, with any changes you want.
              </p>
              <p className="relative">
                <Note>asks for a one-word reply</Note>
                <mark className="bg-accent/15 text-foreground">Want me to send it over? Just reply &ldquo;yes&rdquo;.</mark>
              </p>
              <p className="text-muted">
                Thanks,
                <br />
                Sam Rivera
              </p>
              <p className="relative border-t border-dashed border-border pt-3 font-mono text-[11.5px] leading-relaxed text-faint">
                <Note>added by code, never by a model</Note>
                Rivera Web Studio · 100 Example Street, Suite 1, Springfield
                <br />
                One-time message about a website for Bright Smile Dental. Not interested? Reply &ldquo;unsubscribe&rdquo;.
              </p>
            </div>
          </div>
        </AsciiBox>
      </div>
    </section>
  );
}

const AGENTS = [
  ["Claude Code", "claude -p … --permission-mode acceptEdits"],
  ["OpenAI Codex", "codex exec --sandbox workspace-write"],
  ["Gemini CLI", "gemini -p … --approval-mode auto_edit"],
  ["Cursor", "cursor-agent -p …"],
  ["opencode", "opencode run …"],
  ["Built-in template", "no AI needed"],
];

function Agents() {
  return (
    <section className="mx-auto max-w-5xl px-5 pt-32">
      <SectionHead eyebrow="BRING YOUR OWN AGENT" title="It drives the CLI you already pay for." />
      <p className="mx-auto mt-4 max-w-xl text-center leading-relaxed text-muted">
        Upsite writes a <code className="font-mono text-[0.9em] text-foreground">BRIEF.md</code> into an empty folder and runs your agent there with file edits only. No shell, no
        blanket bypass flags. Then it checks the output itself instead of trusting it.
      </p>
      <div className="mt-10 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {AGENTS.map(([name, cmd]) => (
          <div key={name} className="flex items-center justify-between gap-4 rounded-xl border border-border bg-surface px-4 py-3">
            <span className="font-medium">{name}</span>
            <span className="truncate font-mono text-[11.5px] text-faint">{cmd}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

const RULES = [
  ["You approve the exact email", "Approval stores a hash of recipient, subject and body. Any edit revokes it."],
  ["One at a time", "You type the recipient to confirm each send. There is no send-all, anywhere."],
  ["Daily cap and spacing", "20 a day by default, 100 at most, with time between sends."],
  ["Unsubscribe and address", "Every email carries your postal address and an opt-out, plus a List-Unsubscribe header."],
  ["Never twice, never guessed", "A do-not-contact list, no repeat sends, no automated follow-ups, and only published addresses."],
  ["Polite to the web", "Documented data sources only. It reads robots.txt and makes one request per site."],
];

function Guardrails() {
  return (
    <section id="rules" className="relative mx-auto max-w-5xl scroll-mt-24 px-5 pt-32">
      <SectionHead eyebrow="GUARDRAILS" title="Built so your outreach stays the kind people answer." />
      <div className="relative mt-12 overflow-hidden rounded-2xl border border-border">
        <ContourDither className="absolute inset-0 opacity-70" />
        <div className="relative grid gap-px sm:grid-cols-2 lg:grid-cols-3">
          {RULES.map(([t, b], i) => (
            <div key={t} className="bg-background/75 p-5 backdrop-blur-[2px]">
              <p className="font-mono text-xs text-faint">{String(i + 1).padStart(2, "0")}</p>
              <h3 className="mt-3 font-medium">{t}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{b}</p>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-4 text-center text-xs text-faint">
        You&apos;re responsible for the law where you and your recipients are. CAN-SPAM allows one-to-one B2B email like this; CASL and the EU are stricter. Not legal advice.
      </p>
    </section>
  );
}

const FAQ = [
  ["Does it cost anything?", "Upsite is free and MIT licensed. Site generation runs on your own coding agent plan. OpenStreetMap is free; Google Places bills your own Google Cloud key if you choose it."],
  ["Does it send emails by itself?", "No. By default “sending” writes a .eml file you open in your mail app. With SMTP set up it sends one email per confirmation, only after you approved that exact text."],
  ["Will the sites look generic?", "The brief gives your agent a design direction per kind of business (a taqueria isn't a law firm) and the business's real details. Without an agent, the built-in template still gets you a clean, fast page."],
  ["Can it invent reviews or awards?", "The brief forbids it, and Upsite scans the output and warns about review or award language, hotlinked images and external scripts."],
  ["How do I show a business its site?", "Run upsite export, deploy the folder anywhere static (Netlify, Cloudflare Pages, GitHub Pages) and set the preview link. Upsite can attach a screenshot too."],
];

function Faq() {
  return (
    <section id="faq" className="mx-auto max-w-3xl scroll-mt-24 px-5 pt-32">
      <SectionHead eyebrow="FAQ" title="Questions people ask first." />
      <div className="mt-10 divide-y divide-border border-y border-border">
        {FAQ.map(([q, a]) => (
          <details key={q} className="group py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
              {q}
              <span className="font-mono text-faint transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-2 leading-relaxed text-muted">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function Closing() {
  return (
    <section className="relative isolate mt-32 overflow-hidden border-t border-border">
      <Nebula className="absolute inset-0 -z-10 opacity-60" />
      <AuroraDither className="absolute inset-x-0 bottom-0 -z-10 h-full opacity-70" />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgb(8_8_10/0.85),rgb(8_8_10/0.35)_60%,transparent)]" />
      <div className="mx-auto max-w-2xl px-5 py-32 text-center">
        <h2 className="text-4xl font-semibold tracking-[-0.03em] text-balance sm:text-5xl">Your first ten leads are a command away.</h2>
        <p className="mt-4 text-muted">Try it on a made-up town first. Nothing is sent, and the sample emails can&apos;t be delivered.</p>
        <CopyCommand lines={INSTALL} className="mx-auto mt-8 max-w-xl text-left" />
        <a href={SITE.repo} className="mt-6 inline-flex items-center gap-2 text-sm text-muted transition hover:text-foreground">
          <GitHubIcon /> Star it on GitHub
        </a>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border px-5 py-8">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 font-mono text-xs text-faint sm:flex-row">
        <Logo />
        <p>
          v{SITE.version} · MIT · dithered sky and glyphs drawn live · set in Onest &amp; JetBrains Mono
        </p>
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------ */

function SectionHead({ eyebrow, title, align = "center" }: { eyebrow: string; title: string; align?: "center" | "left" }) {
  return (
    <div className={align === "center" ? "mx-auto max-w-2xl text-center" : ""}>
      <p className="font-mono text-xs tracking-[0.14em] text-accent">
        <ScrambleText text={eyebrow} />
      </p>
      <h2 className="mt-3 text-3xl leading-tight font-semibold tracking-[-0.03em] text-balance sm:text-4xl">{title}</h2>
    </div>
  );
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}
