# Plan 2026-11-27 – Welcome page (one long scrolling page) + UX

Status: designing in Figma first (file `sEEUze7Vwmi9YPHaCOcUIt`, Page 1). Web code (`web/app.css`, `web/app.js`) comes later, after the user approves the Figma.
Pages after login are NOT part of this plan (later phases: shared motion → Dashboard/Profile → Teammate → Lost/Market → Spectrum/Calendar/Résumé → Assistant/Admin).
Skills: `ui-ux-pro-max` (design decisions, UX checks) + `figma-use` / `figma-use-motion` (editing Figma).

## 1. Structure
One page that scrolls from top to bottom. Sticky top navigation:

`Campusly` logo | **Home · Product · About us · Contact** | `Log in` (text) + `Get started` (button)

Clicking a nav item scrolls smoothly to that section. The item for the section you are in is highlighted.

| # | Section | Content |
|---|---|---|
| 1 | **Home** | Badge "A little help. A lot of possibility." → title "Big campus. Closer connections." → short text → buttons **Get started** (Sign up) and **Log in** (Login page). Under the buttons: a fan of tilted product cards (style of the reference picture), plus 2 small speech-bubble tags. Hover a card → it straightens, grows and lifts. Click → scrolls to that product's section. |
| 2 | **Product** | 6 full-screen sections, one per product, scrolled one after another: Teammate finder · Lost & found · Secondhand market · **Spectrum course** (new) · Résumé builder · **Campus assistant** (new). Each section: number + name, title, 2–3 lines of text, 3 feature points, a preview card of the real screen, and a "Try it" button (opens Sign up when logged out). |
| 3 | **About us** | "Why we built Campusly" – the story for each product (see section 4). Mentions that the calendar is part of the Profile (edit your own, others see when you are free) – it is not a product. |
| 4 | **Contact** | Empty placeholder for now – the user fills it in last. |
| – | Footer | © Campusly · UM FOP Hackathon 2026 |

Calendar is **not** a product. It lives in Profile.

## 2. Moving backgrounds (one idea per section)
| Section | Background |
|---|---|
| Home | Soft colour blobs (iris / pink / mint / peach) that drift slowly and follow the mouse a little (parallax). |
| Teammate finder | Network of dots; lines appear between dots near the mouse. |
| Lost & found | A soft spotlight follows the mouse over scattered item icons (key, bottle, card, umbrella). |
| Secondhand | Price tags and item shapes float up slowly. |
| **Spectrum course** | Timetable blocks lie scattered and tilted "on the floor" at the bottom. While you scroll down they fly up and snap into a neat weekly timetable. |
| Résumé builder | Paper sheets stack up one after another. |
| Campus assistant | Chat bubbles rise slowly from the bottom. |
| About us | A timeline line draws itself as you scroll. |

In Figma: the design shows the start state. The Spectrum effect is shown as two frames ("scattered" → "arranged") joined by Smart Animate. Mouse-following and scroll-linked motion can only be built in the web code (CSS + JS), so Figma only shows a still picture of those.

## 3. UX rules (from ui-ux-pro-max)
**Navigation**
- The nav stays at the top (sticky), with a light blurred background once you scroll.
- Clicking a nav item scrolls smoothly to the section. The active item is underlined and the browser address is updated (`#product`), so Back works and links can be shared.
- Get started and Log in are always reachable (nav + Home).

**Motion**
- Only motion that means something: hover = "you can click this", scroll reveal = "new content".
- Timing: hover 150–200 ms, cards and sections entering 300–400 ms with ease-out, leaving about 60–70 % of the entering time. Cards in a list appear one after another, 40 ms apart.
- Animate only `transform` and `opacity` (no width/height) → smooth, no layout jumps.
- Hover on product card: scale 1.06, rotate to 0°, lift with a bigger shadow. On press: scale 0.98.
- Background motion is slow and low contrast so the text stays readable. At most 1–2 moving things in view at a time.
- `prefers-reduced-motion`: no parallax, no flying blocks; sections simply fade in.
- Animation never blocks clicks.

**Readability and access**
- Text contrast at least 4.5:1 (also on top of moving backgrounds). Body text 16 px, line height 1.5.
- Buttons and cards are at least 44 × 44 px, with a visible focus ring for the keyboard (Tab).
- Cards work by click and keyboard, not by hover only (hover is just a bonus).
- Icons are SVG, not emoji. Images get alt text.
- Mobile (< 768 px): the nav becomes a menu button; the card fan becomes a horizontal swipe row; sections stack in one column.

**Look**
- Same tokens as the app: iris `#5B5BD6` primary, soft colour per product (iris, pink, mint, peach, sky, lilac), white cards with 16 px radius, Work Sans/Inter-type sans-serif.
- Wide white space; one main idea per screen.

## 4. Texts (draft – the user will review)
**Home**: "Big campus. Closer connections." / "Find your people, find what's missing, and give good things a second life. Your student life, all in one place."

**Products**
1. Teammate finder – "Find teammates who fit." See real profiles, skills and free time before you ask to join. Campus AI tells you which team fits you best.
2. Lost & found – "Lost? Let's find it." Report a lost or found item with a photo, place and date. Contact the poster and mark it returned.
3. Secondhand market – "Pass it on." Sell things you no longer need – books, lamps, even food you can't finish – at a student price.
4. Spectrum course – "Your semester, sorted." Import your Spectrum timetable, track attendance and deadlines, and get a 7-day study plan.
5. Résumé builder – "Make your next move." Turn your skills and projects into a clean résumé in minutes.
6. Campus assistant – "Ask anything about campus." Questions about Campusly and about UM: competitions, teams, deadlines, campus info.

**About us – Why we built Campusly**
- *Teammates*: Finding a good teammate is hard. LinkedIn is too broad and full of other things. A post on Instagram doesn't show anyone's profile. You worry that a strong teammate will think you are not good enough, or that a weaker one won't help you learn. So we show profiles, skills and free time first.
- *Lost & found*: To help people find what they lost, and to make it easy for honest finders to give things back.
- *Spectrum course*: To plan your time and never miss a deadline.
- *Secondhand*: Things people don't need – or food they can't finish – can go to someone else at a low price instead of being wasted.
- Plus the calendar in your Profile (edit your own week, others see when you are free) and the Campus assistant.

## 5. Figma deliverables
1. `Welcome · Long page` – 1440 wide, all sections stacked, sticky nav.
2. Component `Product card` with variants Default / Hover (prototype: while hovering → Smart Animate).
3. `Welcome · Spectrum arranged` – second state of the Spectrum section for the Smart Animate demo.
4. Prototype: nav items → scroll to section; Get started → `03 · Create account`; Log in → `02 · Log in`; cards → scroll to their product section.

## 5b. HANDOFF – Figma progress (2026-11-27, session ran out of tokens)
File `sEEUze7Vwmi9YPHaCOcUIt`, Page 1. Link: https://www.figma.com/design/sEEUze7Vwmi9YPHaCOcUIt/?node-id=5319-422
Built with `use_figma` (skills: figma-use + figma-generate-design; ui-ux-pro-max for motion rules). Fonts: Inter Bold/Extra Bold (titles), Work Sans (body).

**Done**
- Section `Welcome · Components` (5317:414) at x=238 y=18600: icon components (Teammate 5317:420, Search 5317:424, Tag 5317:428, Calendar 5317:436, File 5317:443, Chat 5317:448, Arrow 5317:452, Sparkle 5317:455) and component set `Product card` (5317:490) with State=Default (5317:456) / State=Hover (5317:473), props Number#5317:0, Title#5317:3, Description#5317:6, Icon#5317:9 (instance swap). Default has ON_HOVER → CHANGE_TO Hover, Smart Animate 200 ms ease-out.
- Frame `Welcome · Long page` (5319:422) at x=1100 y=18600, 1440 × 9151. The nav is a fixed child (numberOfFixedChildren=1).
  - `Nav · fixed` 5319:573. Links: Home 5319:576, Product 5319:579, About us 5319:582, Contact 5319:585. Log in → 02 Log in (3316:96); Get started → 03 Create account (3316:100). Both are already wired.
  - `Section · Home` 5319:423 (y 0, h 1100): blob background, hero, buttons (wired), fan of 6 card instances 5319:444, 5319:465, 5319:484, 5319:503, 5319:526, 5319:548.
  - `Section · Product (intro)` 5322:517 (y 1100). Jump chips: 5322:523, 5322:525, 5322:527, 5322:529, 5322:531, 5322:533.
  - Products, each 900 high, with a background frame named `Background · …` and a "Try … →" button wired to Create account:
    - 01 Teammate 5322:535 (y 1500)
    - 02 Lost & found 5322:730 (y 2400)
    - 03 Secondhand 5322:820 (y 3300)
    - 04 Spectrum 5324:517 (y 4200; background 5324:518 holds an empty grid plus 14 blocks named `Block 01 · WIX1002` … `Block 14`, scattered at the bottom)
    - 05 Résumé 5324:646 (y 5100)
    - 06 Assistant 5324:764 (y 6000)
  - `Section · About us` 5325:517 (y 6900, h 1515): heading plus a 5-story timeline.
  - `Section · Contact` 5325:562 (y 8415): dashed placeholder.
  - `Footer` 5325:569.

**Update 2026-11-27 (later): page-by-page prototype with motion**
The scroll animation can't be triggered on one long frame (a Figma timeline plays per top-level frame). So the long page was split into 10 top-level frames in a row below it, y ≈ 28150:
- `Welcome · 01 Home` 5332:517
- `02 Product` 5332:569
- `03 Teammate finder` 5332:608
- `04 Lost & found` 5332:824
- `05 Secondhand` 5332:935
- `06 Spectrum course` 5332:1064
- `07 Résumé builder` 5332:1213
- `08 Campus assistant` 5332:1351
- `09 About us` 5332:1434
- `10 Contact` 5332:1500

Each frame has a fixed nav clone with the right link active. Motion uses manual keyframes on an 8 s timeline:
- The whole page scales 0.86 → 1 in 0.8 s.
- Content fades in and moves up, one after another.
- Backgrounds drift and return to the start (blobs, network, spotlight sweep, items, rising price tags, sheets, rising bubbles).
- Spectrum blocks fly into the timetable slots (Ease-out back).
- The About timeline line grows.

Prototype flow "Welcome (scroll pages)" starts on 01 Home:
- ↓ or Space → next page (Push from bottom); ↑ → previous page.
- The "Next ↓" pill at the bottom does the same as ↓.
- Nav links → Home / Product / About / Contact.
- Home cards and Product chips → product pages.
- Log in and Get started → old screens 02 and 03.

The long frame 5319:422 is kept as an overview.

**Update 2026-11-28:** Contact designed in page 10 (section 5332:1501) and in the long page (5325:562, now 800 high; the long page is now 9311 tall). It has contact info on the left, with placeholders `[team email]` and `[Group number]` for the user to fill in, and a message form card on the right (Name, Email, Topic chips, Message, Send). The form is marked as a demo. It has entry and blob motion.

**Update 2026-11-28 (b):** The Product intro was rebuilt to fill the screen:
- Content: title "Six tools. / One campus." at 104 px, a subtitle, and 6 product tiles of equal height (icon, number, name, tagline, "Explore →").
- Moving background: blobs plus 10 floating product icons.
- Page 02 (section 5332:570, now y = 76, h = 948): motion is added (title fades up, tiles pop in one after another with Ease-out back, icons float). Each tile links to its product page.
- Long page intro 5322:517 is now 948 high; everything below moved down 548 px (long page now 9859 tall).

**Still to do (next session)**
- Check the motion in Present mode. It could not be verified here: there is no ffmpeg to extract frames from export_video. Two things to check: (a) the whole page scales from its centre, not the top-left corner; (b) the Spectrum blocks land exactly in the slots, i.e. translation is applied in parent space.
- Then build it in web code: real scroll with IntersectionObserver scale-in, parallax backgrounds and the scroll-linked Spectrum blocks.

**Old to-do list (items 2–3 are now covered by the page frames above)**
1. Screenshot About us + Contact (not yet checked visually) and fix any problems.
2. Create `Welcome · Spectrum arranged`: a copy of section 5324:517 as a top-level frame. Move each `Block NN` into the grid slots (x = 100 + day×256, y = 100 + row×118, rotation 0, opacity ~0.35) and keep the layer names the same. Wire scattered → arranged with Smart Animate (e.g. After delay 600 ms or On click).
3. Prototype wiring (`setReactionsAsync`, navigation `SCROLL_TO`):
   - Nav links → sections (Home 5319:423, Product 5322:517, About 5325:517, Contact 5325:562).
   - Home cards and jump chips → product sections, in order.
4. Show the user, collect feedback, then implement in `web/app.js` + `web/app.css` (section 6).

## 6. Web version (option 2, chosen 2026-11-28) – PLAN ONLY, not built yet
Why the web: Figma cannot start an animation when you scroll to a section, only when a frame opens. The real "scroll down → each section rises from below and grows" effect is built in the website. The Figma long page `5319:422` is the layout reference; the page frames `5332:517…5332:1500` are the motion reference.

### 6.1 Goal
One long Welcome page at `#/welcome` (also the start page `#/`). You scroll with the mouse or trackpad, with no Next button. Each section **rises from below and grows** (scale 0.9 → 1, move up 60 px, fade in) when it enters the screen. Backgrounds keep moving and react to the mouse. Spectrum blocks fly up and line up while you scroll.

### 6.2 Files to change (only these)
| File | Change |
|---|---|
| `web/app.js` | Rewrite `pageWelcome()` (line ~233). Add the functions `initWelcomeMotion()` and `stopWelcomeMotion()`. Make a small router change for section links. |
| `web/app.css` | New block `/* Welcome page */`: section layout, product card fan, the 6 product sections, about timeline, contact form, motion classes, reduced motion. |
| Java | **No change.** The Welcome page only shows static text. Log in and Sign up keep using the existing `auth/*` endpoints. |
| No new libraries | Plain JS + CSS only (no GSAP, no React). |

### 6.3 Page structure (same order as Figma)
`<nav class="w-nav">` (sticky) → `<section id="w-home">` → `#w-product` (intro) → `#w-teammate`, `#w-lost`, `#w-market`, `#w-spectrum`, `#w-resume`, `#w-assistant` → `#w-about` → `#w-contact` → footer.
Each section has a `.w-bg` layer (moving background, `aria-hidden="true"`, `pointer-events:none`) and a `.w-inner` (content).
Texts, colours, icons and the order come from the Figma frames (section 4 of this file).

### 6.4 Navigation and links
- The app already uses `#/…` hash routing, so section links use **`#/welcome/<section>`** (e.g. `#/welcome/product`) instead of a plain `#product`. In `route()`, when `parts[0]==='welcome'` and `parts[1]` exists, build the page and then call `document.getElementById('w-'+parts[1]).scrollIntoView({behavior:'smooth'})`. Back and Forward work, and links can be shared.
- Clicking a nav item calls `history.replaceState` + a smooth scroll (the page is not rebuilt).
- Active nav item: an `IntersectionObserver` on the sections (`rootMargin: '-45% 0px -50% 0px'`) adds `.active` to the matching link.
- The nav gets the class `.scrolled` (white with blur and a shadow) after 10 px of scroll.
- Home cards and Product chips scroll to their product section. Get started → `#/signup`; Log in → `#/login`. Logged-in users still go to `#/dashboard` (no change to the current redirect).

### 6.5 Motion (how each effect works)
| Effect | How |
|---|---|
| **Section rises and grows** | `.w-reveal { opacity:0; transform: translateY(60px) scale(.9); transition: transform .7s cubic-bezier(.2,.8,.2,1), opacity .5s ease-out; }` → `.w-reveal.in { opacity:1; transform:none }`. An `IntersectionObserver` (threshold 0.15) adds `.in` once. Children with `.w-stagger > *` get `transition-delay: calc(var(--i) * 60ms)`. |
| Moving backgrounds (always) | CSS `@keyframes` loops, 8–14 s, `ease-in-out infinite alternate`: blobs drift, price tags and bubbles rise, sheets float. Only `transform`/`opacity`. |
| Background follows the mouse | One `pointermove` listener on the page, throttled with `requestAnimationFrame`. It sets the CSS variables `--mx` / `--my` (−1…1) on the section under the mouse. Layers use `transform: translate(calc(var(--mx) * 20px), …)`, with a different depth per layer (parallax). |
| Teammate network | Inline SVG dots and lines. Lines near the mouse get more opacity (the JS compares the distance to `--mx/--my` and changes 1 class per frame, max ~40 lines). |
| Lost & found spotlight | A radial-gradient layer whose centre is `var(--mx/--my)` → it follows the mouse. |
| **Spectrum blocks** | Each block stores its "floor" pose (x, y, rotation) and its "slot" pose in `data-*`. On scroll, progress `p` (0→1) = how far `#w-spectrum` has moved through the screen. Each block uses `transform` = a mix of floor pose → slot pose, with `p` eased and slightly staggered per block. Updated in `requestAnimationFrame`, only while the section is on screen. |
| About timeline | The line's `scaleY` follows the scroll progress through `#w-about` (`transform-origin: top`). The dots light up when reached. |
| Product card hover | `transform: rotate(0) scale(1.06) translateY(-8px)` with a bigger shadow, 180 ms ease-out; press = scale .98; keyboard focus does the same as hover. |
| Buttons | Hover lift 2 px, press scale .98, 150 ms. |

Timing follows section 3: hover 150–200 ms, entering 500–700 ms ease-out, stagger 40–60 ms, only `transform` and `opacity` animated.

### 6.6 Performance and clean-up
- Listeners (`scroll`, `pointermove`, observers) are attached in `initWelcomeMotion()` and **removed in `stopWelcomeMotion()`**, which `route()` calls when you leave the Welcome page (otherwise they keep running on the Dashboard).
- `scroll` and `pointermove` only save the value; all drawing happens in one `requestAnimationFrame` loop that stops when nothing on screen needs it.
- `will-change: transform` only on the moving layers. Backgrounds are hidden from screen readers.

### 6.7 Access and mobile
- `@media (prefers-reduced-motion: reduce)`: no parallax, no loops, Spectrum blocks already in place; sections only fade in (200 ms).
- All cards and buttons are real `<a>`/`<button>` elements with a visible focus ring; text contrast ≥ 4.5:1 over the backgrounds.
- `< 900px`: the nav links collapse into a menu button; the card fan becomes a horizontal swipe row (`overflow-x:auto; scroll-snap-type:x mandatory`); product sections stack in one column (text first, preview second); the Spectrum grid shows 3 days.

### 6.8 Contact form
It is a demo only: on Send, show a toast "Thanks! (demo – not sent yet)". No backend and no data saved, so no new txt file. If the team wants it saved later: a Java `ContactApi` + `messages.txt` (out of scope now).

### 6.9 Work order (when the user says go)
1. HTML structure + static CSS for all sections (matching Figma), no motion. Check in the browser at 1440 and 390 width.
2. Reveal-on-scroll (rise + grow) + nav active state + section links.
3. Looping backgrounds + mouse parallax + spotlight + network.
4. Spectrum scroll-linked blocks + About timeline line.
5. Reduced motion, mobile, focus states, and listener clean-up when leaving the page.
6. Browser test: scroll the whole page, click every link, check that there are no console errors and that Log in / Sign up still work; record a short clip for the video.

### 6.10 Done when
- Scrolling with no button shows every section rising and growing once.
- Backgrounds move on their own and react to the mouse.
- The Spectrum blocks line up while scrolling.
- Nav links scroll and highlight; Log in and Sign up work.
- Reduced motion and mobile look correct, and there are no console errors.
