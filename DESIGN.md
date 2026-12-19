# Design: Bench Sheet

A light-first drafting-sheet portfolio for a computer engineering student with a clear embedded Systems & IoT foundation, software engineering and infrastructure as the bridge, and applied AI as a growing extension.

## Why this direction

The audience is an engineer or recruiter scanning for evidence: what is the focus, what was built, and can it be checked. A bench sheet — drafting paper, ink, measured rules, mono annotations and one live signal accent — makes the work legible without landing-page gloss. Hardware-adjacent precision matches the subject.

## Palette

- **Paper** `#F2F4F0` (light default), band `#E8ECE8`, panel `#FBFCFA`.
- **Ink** `#11181B`; secondary ink `#364347`; muted `#465356`; hairlines `#C9D3CF`, strong `#93A39F`.
- **Signal orange** `#D9481F` (text-safe `#9C2E0E` on paper; `#11181B` on orange fills).
- **Ink-filled cores** `#11181B` with `#F2F4F0` text, `#C8D5D2` muted text, `#FFA082` accent, `#FF6B3D` top rule. The same palette is the Contact band and footer.
- **Dark mode** (`html.dark`): paper `#0F1416`, band `#131B1E`, panel `#192327`, ink `#F0F4F2`, secondary `#D6E0DD`, muted `#C0CECB`, accent `#FF6B3D` (text `#FFB29A`). Cores and the contact band invert to light paper `#E7EDE9` with dark ink, so the two "core" blocks trade places instead of turning muddy.
- Exactly one accent hue. No gradients, no shadows, no glow, no glass blur.

## Type

- **Display + body:** Archivo variable (`wdth 62..125`, `wght 100..900`), loaded from Google Fonts with system fallbacks. Expanded weights (`font-stretch: 106–115%`) carry name, section headings, titles and the contact title; tight tracking (`-0.026em` to `-0.035em`).
- **Data / annotations:** IBM Plex Mono 400–600 — kickers, figure labels, spec rows, plate meta, status line, footer title block. Used only where content is genuinely tabular or annotation.
- Body 17px, line-height 1.62; secondary paragraphs 16–18px; prose width capped near 58–68ch. Display scale: hero name `clamp(46px, 8.2vw, 108px)`, section headings `clamp(36px, 4.4vw, 52px)`, plate titles `clamp(27px, 2.9vw, 38px)`. `text-wrap: balance` on headings, `pretty` on paragraphs.

## Form

- Radius: `0` on surfaces, figures, plates and bands; `2px` on controls/buttons only.
- Structure comes from whitespace, background shifts (paper → band → ink) and 1px rules (2px for the top rule of a core block or a spec table's opening rule).
- Spacing on an 8pt grid with half-step 4px; section padding 64–112px by breakpoint; wrap `min(1220px, 100% - 64px)`.
- Projects are a gallery of flat specimen cards: panel fill, 1px hairline border, 2px ink top rule (accent for text-only), zero radius, no shadow. Cards flow in a flex-wrap grid (`flex: 1 1 340px` → 3 columns at ≥1132px, 2 columns down to 720px, 1 column below) so the last row always fills. Skills and profile facts are `<dl>` tables. Credentials is a two-column plate: framed badge specimen plus metadata.

## Page anatomy

1. **Header** — sticky paper bar with hairline. Text brand "Mohamed Erguez / Portfolio", six in-page links with an animated orange underline, text-only `Dark mode` / `Light mode` button, `Menu` / `Close` button below 980px. No icon glyphs.
2. **Hero** — "Engineering connected systems, from hardware to intelligence." Kicker (Computer engineering student / Embedded systems & IoT / ESPRIT), stacked giant name, role line, lede, focus strip (Embedded Systems · IoT · Software Engineering · Applied AI) and two text actions. Right column: framed `Fig. 01 — Device node` — a hand-drawn ESP32-WROOM-32 package with 24 pins, labelled leads (3V3, SDA, SCL, GND / EN, PWM, RX0, ADC; SDA and ADC highlighted), an orange pin-1 dot and a one-time lead-draw on load.
3. **About** — section `01 About`. "From the breadboard up." Lead ("Computer Engineering student at ESPRIT in Tunis, specializing in Embedded Systems and IoT"), five prose paragraphs ending with a "My goal" line, beside a profile fact table (Based in, School, Focus, Bridge, Extension Applied AI & data (learning), Status open to internships & collaborations). Technologies and languages are kept out of About and live in the Skills section.
4. **Focus** — section `02 Focus`. "One focus, end to end." on the band surface. One closed-loop diagram, not four cards:
   - `01 / SENSE — Embedded systems & IoT` (CORE, ink block, orange top rule)
   - `02 / CONNECT — Software engineering & infrastructure` (BRIDGE, paper panel, narrower middle column)
   - `03 / DECIDE — Applied AI & data` (CORE, ink block, orange top rule)
   - A return path below (`Feedback — the decision changes the next reading`) closes the loop back to Sense.
   - Each stage has a one-line summary, a five-item bullet list and a 3-row mono spec table. Sense covers firmware, sensor interfacing, peripheral communication protocols (I²C, SPI, UART), MQTT and nRF24L01 (2.4 GHz radio protocol), ESP32 / Arduino / Raspberry Pi 2 and embedded Linux. Connect covers backends and REST APIs, web and real-time communication, databases, Linux/networking and deployment fundamentals. Decide frames AI honestly as data preprocessing, ML fundamentals, computer vision and integration concepts, with scope "coursework and applied experiments". The caption states applied AI is an extension still being built, not a production claim.
   - On first scroll into view, cores settle, wires draw, arrowheads appear and a single orange pulse travels left to right once. No continuous animation.
   - On ≤900px the chain stacks vertically with a vertical wire; the Focus board is completely icon-free.
5. **Projects** — section `03 Projects`. "Selected engineering projects." Rendered by `plugin/Projects.js` from GitHub README `PORTFOLIO` blocks (see `plugin/README.md`). Each project is a specimen card: a 16:10 framed media well on top (image contained on paper, never cropped or stretched, capped at 280px high), then a padded body with `01 / 05 / Completed / Fork` mono meta, title, README summary, Role/Team/Tags spec rows, and "View repository" / "Live demo" text links pinned to the card bottom. Columns stretch to equal height; the flex-wrap grid lets the final row fill the width. Projects without a picture become text-only cards with an accent top rule. Loading uses three pulse-skeleton cards; failures show a plain message and **Try again**; an empty result shows a plain empty state with a link to the GitHub profile.
6. **Credentials** — section `04 Credentials` on the band. "Credentials & continuous learning." Intro explains the entry is a digital badge, not a professional certification. The badge is shown as a plate: emblem from `badges/` (`BadgeEmblem_GettingStartedWithGenerativeAI.png`) in a square framed specimen with `Fig. 03 — Badge emblem` caption, meta (Digital badge / IBM SkillsBuild / Issued 16 Dec 2026), title, official Credly description, Skills/Validity/Credential rows and a "Verify on Credly" link. Below, a single mono note says the portfolio is still being built and more projects, skills and credentials will be added. No pending register, no fake dates or icons.
7. **Skills** — section `05 Skills`. "Technical skills & technologies." A dense `<dl>` with six rows, each item tagged by level (`Used`, `Familiar`, `Learning`): Embedded systems & hardware (C/C++, ESP32, Arduino, GPIO, ADC, PWM, sensor interfacing, firmware, peripheral protocols (I²C, SPI, UART); familiar: Raspberry Pi 2 with embedded Linux, nRF24L01, MQTT); Software engineering; Data & applied AI (learning); Cloud, infrastructure & DevOps (familiar / learning); Databases & development tools; Languages (Arabic native, French B2, English B2). No score bars, chip badges or duplicated stacks. The full profile version lives in `PROFILE_README.md`.
8. **Contact** — section `06 Contact` on the ink-inverted band. "Let's build something meaningful." with a recruiter-facing lede, a "Let's connect and turn ideas into working systems." CTA line, oversized email link, and phone / GitHub / LinkedIn links. The section kicker switches to inverse tokens. No icons; external-link context is provided with `.sr-only` text.
9. **Footer** — drawing title block on the ink surface: `Mohamed Erguez / Portfolio` · `Sheet 01 / 01` · `Rev 2026 / in progress` · `Tunis, TN`.
10. **Section system** — each section from About through Contact opens with a mono `.section-kicker` (`— 01 About`, `02 Focus`, … `06 Contact`), orange rule + number over ink-2 label. It gives the page a sheet index and scan rhythm without decoration.

## Motion

- UI response: 120–140ms ease. Wires draw with `cubic-bezier(.2,.7,.2,1)`; the Focus sequence completes in under 1.2s and includes a single pulse dot (no loop).
- Hero chip leads draw once on load with 60ms stagger.
- Focus reveal is gated by `IntersectionObserver` (`threshold: 0.28`), fires once, then unobserves.
- Loading skeleton pulse 1.4s only while loading.
- `prefers-reduced-motion: reduce` disables smooth scroll, animations and transitions, renders chip leads complete, hides pulses, and shows the Focus board finished. No animation carries information that is unavailable statically.
- No scroll-jacking, parallax, hover lift, counters or typewriter effects.

## Accessibility

- Skip link; semantic landmarks (`header`, `nav`, `main`, `section[aria-labelledby]`, `footer`); single `h1`; sections announce current location in nav via `aria-current="location"`.
- Mobile menu toggles `aria-expanded`, `aria-controls`, closes on link click, Escape (returning focus to the toggle) and resize above 980px.
- Projects root sets `aria-busy`; status line is `role="status" aria-live="polite"`; errors are `role="alert"`; decorative skeleton and diagram wires are hidden from assistive tech; hero SVG has `<title>` and `<desc>`.
- Focus rings: 2px solid accent with 3px offset, switching to the light core foreground on ink surfaces.
- Measured contrast (APCA W3 0.1.9, absolute Lc; WCAG 2 ratio in parentheses where it matters):
  - Light: ink/paper Lc 97.7, ink-2/paper 86.8, muted/paper 77.1, accent-text/paper 77.8, core-fg/core-bg 99.2, core-muted/core-bg 78.3, accent-bright/core-bg 63.4, inverse-muted/inverse-bg 76.6.
  - Dark: ink/paper 97.9, ink-2/paper 85.8, muted/paper 72.5, accent-text/paper 68.6, core-fg/core-bg 98.7, core-muted/core-bg 77.2, accent-text/core-bg 66.7, inverse-muted/inverse-bg 76.1.
  - Non-text accent lines and rules sit at ≥3:1 against paper; orange fills only carry dark ink text or are paired with dark text at large sizes.
- Touch targets: header text buttons ≥36px tall, primary button 40px; `touch-action: manipulation`; hover-only affordances are duplicated by persistent underlines or borders.
- `translate="no"` on the name/handles/emails to avoid auto-translation mangling identifiers.

## Deliberately absent

- Phosphor icon font, icon glyphs, monogram tiles, base64 icon masks, emoji, stars, fork-count badges, skill/language bars, project filters, a separate Languages section, Tailwind CDN, React plugin copies, gradients, glass, shadows, rounded card grids.
- Any project not present as a documented public repository on GitHub.

## Files

- `index.html` — markup, inline Bench Sheet stylesheet, tokens for light/dark (entry point for static hosts such as Netlify).
- `portfolio.js` — theme toggle + persistence (`scheme`), mobile menu, Focus reveal, active nav.
- `githubfetcher/githubfetcher.js` — reusable browser-only GitHub project fetcher (repos → READMEs → metadata → trees → pictures, sort, cache, errors); `createGithubFetcher({ username })`.
- `githubfetcher/demo.html` — standalone page with a username field showing the fetcher working.
- `githubfetcher/README.md` — usage guide, metadata contract, picture rules and the fetcher's own `PORTFOLIO` block.
- `plugin/github.js` — thin adapter pinning `githubfetcher.js` to `mohamederg25` and the portfolio cache key.
- `plugin/Projects.js` — project card renderer and states.
- `plugin/README.md` — plugin wiring, metadata contract, picture rules, cache and deployment notes.
- `badges/` — earned badge emblem used in Credentials, plus the source badge notes.
- `PROFILE_README.md` — text for the GitHub profile repository (`mohamederg25/mohamederg25`), not linked from the site.
- `netlify.toml` — static publish root (`.`) and basic security headers.
- `DESIGN.md` — this contract.
