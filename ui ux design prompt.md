# UI/UX design prompt – Figma → website

**How to use this file (prompt for Claude):** The user designs in Figma first. When they say "make it into the website":
1. Read this whole file.
2. Open the Figma frames listed in section 5b with the Figma MCP. Use `get_design_context` / `get_screenshot`, after loading the `figma-design-to-code` skill.
3. Rebuild them in `web/` (`app.js` + `app.css`, plus new component files), keeping the project rules: all processing in Java, no Java change for pure UI.
   **Library decision (user, 2026-11-28): React and three.js are allowed** (plus `motion`, which React Bits `<FlipCard>` needs). Use them where they help: the FlipCard, the interactive 3D hero, and later other React Bits pieces. Other new libraries still need the user's OK. How to add them without breaking "runs with only a JDK":
   - **No npm build step.** Save the ES-module builds of `react`, `react-dom`, `motion` and `three` in `web/vendor/` (they work offline for the evaluator) and load them with an `<script type="importmap">` in `index.html`.
   - Write components without JSX (`React.createElement`, or the tiny `htm` tagged-template helper, also vendored), so no Babel is needed.
   - Mount React only where it is needed (e.g. `#auth-card`, `#hero-3d`) inside the existing vanilla SPA; `app.js` keeps its routing and its `api()` calls to Java. Unmount on route change.
   - 3D models (`.glb`) go in `web/models/`. Keep them small (< 2 MB) and respect `prefers-reduced-motion`.
   - Java must serve the new file types (`.mjs`, `.glb`, `.wasm`); see `backend detail.md`, section B.
4. **Also build everything in section 0** – Figma can't show those things, so they exist only as words here, not in the design.
5. **Backend check:** for every UI/UX change, check whether the backend must change (new data, txt fields, API, rules, exceptions). Record the result in `backend detail.md` (section B log, and section A if something changed).

Figma file: `sEEUze7Vwmi9YPHaCOcUIt`, Page 1. Started 2026-11-27 for the Welcome page; add notes for more pages below as they are designed.

## ★ v3 Galaxy redesign (2026-11-28) – THIS IS THE CURRENT PUBLIC UI
The user replaced the light Welcome and Auth look with a **dark universe / galaxy style**. Texts and structure still come from Figma (Welcome page frames + Auth v2); the **visual design does not** – it follows this section. Built directly in code (no Figma frames for v3).

### Tech
- React 18 + `motion` + three.js. The user approved these on 2026-11-28.
- Sources are in `web/react-src/` (JSX). They are bundled by esbuild into **`web/dist/campusly-react.js` + `web/dist/campusly-react.css`, which are committed**. The evaluator still only needs a JDK.
- Developers rebuild with `cd web/react-src && npm install && npm run build`. `node_modules/` is git-ignored.
- `web/app.js` keeps the router and `api()`. The public pages (`#/`, `#/welcome[/section]`, `#/login`, `#/signup`) call `reactPage(kind, props)`, which loads the bundle with `import()` and mounts React into `#react-root`. Leaving these pages unmounts React. The old `pageWelcome` / `pageLogin` / `pageSignup` / `authFrame` UI was removed.
- React Bits components are used as given: `Galaxy` (WebGL2 starfield) and `FlipCard`.
  - Only change to Galaxy: a `warpSignal` prop. When the number changes, the stars jump forward at warp speed.

### Scroll effect: "the next page covers the previous one"
Every Welcome page is a full-screen `position: sticky; top: 0` section.
- The next section scrolls up **over** the previous one.
- While it enters, it grows from scale 0.88 → 1 and its corner radius goes 40 → 0 px.
- The section being covered darkens: an overlay goes 0 → 0.6.
- Sections taller than the screen get `top = innerHeight − height`, so all their content can be read before they stick.
- Nav links scroll to invisible anchors (`#/welcome/<section>`).
- `prefers-reduced-motion`: no scaling and no big bang; the sections simply stack.

### Page 1 – Home: "Big Bang → Galaxy hub" (three.js)
- **Intro (≈3 s)**: dark screen → a bright point grows → a white flash → ~24k particles explode out from the centre → they slow down and settle into a 4-arm spiral galaxy seen at a tilt (like the user's reference picture). Then it rotates slowly (inner stars faster). There are faint orbit rings and a far background star sphere. A React Bits Galaxy starfield sits behind it to fill the empty space.
- **Mouse**: the camera parallaxes toward the pointer.
- **Product portals**: 6 glowing markers placed on the disk, projected to the screen every frame, with themed names:

  | Product | Portal name |
  |---|---|
  | Teammate finder | Constellation Hall |
  | Lost & found | The Echo Drift |
  | Secondhand market | The Merchant Black Hole |
  | Spectrum course | The Orbit System |
  | Résumé builder | Career City |
  | Campus assistant | The Oracle |

  Calendar is not a product, so it is not a portal.
- **Portal hover**: an info card on the right shows `UNIVERSE-0n // …`, the portal name, the product name, the short explanation (Figma text), and an "Explore →" button that scrolls to that product page.
  - Click locks the card; click again opens the product page.
  - A bottom "rail" lists the 6 portals and works the same way.
- **Overlay text** (Figma content):
  - Badge "A LITTLE HELP. A LOT OF POSSIBILITY."
  - "Big campus. / Closer connections."
  - Subtitle
  - Buttons Get started (→ `#/signup`) and Log in (→ `#/login`)
  - "Scroll to explore ↓"

### Page 2 – Product: flip cards on a galaxy
- Background: React Bits Galaxy.
- Title "Six tools. One campus." and its subtitle.
- 6 React Bits **FlipCards** (axis y, flipOnClick, draggable, tilt 12, glare 0.22, hoverScale 1.03, radius 22, dark glass background):
  - **Front**: a big product icon inside a glowing orb, plus the product name.
  - **Back**: the same content as the Figma tiles (number, name, tagline, short description) and an **"Explore →"** button that scrolls to the product page. The button stops propagation, so clicking it does not flip the card.

### Pages 3–8 – one page per product, then About us, Contact, footer
- Content is the Figma text (eyebrow, title, description, 3 features, "Try … →" → `#/signup`, and the preview mock card), restyled as dark glass.
- Each page has its own Galaxy background tinted with the product colour. A Galaxy is mounted only while its page is near the screen (this saves WebGL contexts).
- About us: the 5 Figma stories on a glowing timeline.
- Contact: the Figma info list and form. Send = a demo toast, nothing is saved.

### Log in / Create account (Auth v2 content, galaxy look)
- **Background**: full-screen React Bits Galaxy. `clickWarp` is off. **Any press inside the form panel or on its buttons fires `warpSignal`**, so the stars rush forward.
- **Curtain**:
  - Idle: the hero covers the whole screen.
  - The first pointer move over the right half (or any key, or a tap) animates the hero into a card: x 40, y 40, w 620, h = screen − 152, radius 28, ~700 ms ease-in-out.
  - The hero's right edge slides left and the form appears. It stays open.
- **Hero / card**: a FlipCard.
  - Front: a three.js placeholder scene (sphere, torus, rounded cube, capsule) that tilts toward the pointer, plus the "campusly" wordmark.
  - Back (#24243E): the three Figma slogans.
  - Flip works only after the card is open.
- **"← Back to see our product"** pill, bottom-left → `#/welcome`.
- **Form** (Figma Auth v2 texts, dark glass panel, max 400 wide, centred in the right half):
  - Log in: badge, title, subtitle, fields, helper, "Log in →", "New here? Create an account".
  - Sign up: same structure, plus the code row with Send code / Resend code, and a code-sent info box with the 5:00 countdown and the demo code returned by Java.
  - Errors: the red banner under the secondary button shows the exception type + message from Java. The field at fault gets a red border (matched by message, see `backend detail.md` B log).
  - Switching log in ↔ sign up keeps the card and only cross-fades the form.
  - On success:
    - Log in → `#/dashboard`, or `#/admin/overview` for an Admin.
    - Sign up → "Account created!" toast → `#/profile`.

`prefers-reduced-motion`: no warp, no curtain animation (the card is already open), and the flip cross-fades.

### Changes 2026-11-29 (user request)
- **Auth curtain trigger zone**: only a thin strip at the **right edge** opens it (10 % of the screen width, clamped to 90–160 px), not the whole right half. This way people do not open it by accident and still see the card shrink.
  - The strip glows softly (`.edge-zone`), and the hint reads "MOVE TO THE EDGE TO BEGIN →".
  - Pointer move or tap in the strip opens it; any key opens it too (keyboard users).
- **Welcome cards**: fade in with a **staggered entrance** (motion `whileInView`, once, 60 ms → 140 ms stagger, opacity 0 → 1 and y 32 → 0) for:
  - the flip cards
  - the section headings
  - each product's copy, features and preview card
  - the About timeline cards
  - the contact items and the form
  - `MotionConfig reducedMotion="user"` turns the movement off for reduced-motion users.
- **Scroll progress bar**: a 3 px Iris → pink gradient under the header (`.w-progress`, scaleX = page scroll progress with a spring). It moves to the very top while the header is hidden.
- **Slower covering**: after every page there is a **70 vh hold space** (`.w-hold`). The page stays still for that much extra scrolling, then the next page slides over it.
- **Header hides on scroll down and shows on scroll up**: more than 6 px per scroll event; it is always shown above y = 80.

### Changes 2026-11-29 (b) – user-supplied components
- **Home galaxy = Originkit "Accretion Disc 3"** (`components/AccretionDisc.jsx`, ported to JS).
  - A rotating particle black-hole disc: Keplerian orbit, 4 log-spiral arms, base `#1900FF`, accent `#A0C0FF`, distance 330, tilt 14°.
  - Intro: a bright dot → a white flash ("big bang") → the disc grows from scale 0.04 to 1 over 2.3 s. Then the portals fade in.
  - The old three.js spiral was removed.
- **Portals = Originkit "Cobalt Sprite / MarbleSprite"** (`components/MarbleSprite.jsx`):
  - A glass capsule with a sprite inside, tinted with the product colour. Its pill eyes follow the cursor anywhere on the page and blink; it squints while the mouse is pressed.
  - Ported to JS with a transparent canvas, so 6 of them float on the galaxy.
  - **Fixed screen spots, kept clear of the headline, the hub card and the rail, so every portal can be hovered and clicked** (`PORTAL_SPOTS` in `BigBangGalaxy.jsx`, left %/top %):

    | Portal | left %, top % |
    |---|---|
    | Oracle | 52, 46 |
    | Constellation | 31, 75 |
    | Echo | 13, 79 |
    | Orbit | 45, 85 |
    | Career | 69, 84 |
    | Merchant | 87, 74 (label on the left) |

  - The portals layer is z 5; the hub card and the rail are z 6.
- **Page 2 = React Bits InfiniteSpiral** (`components/InfiniteSpiral.jsx`) carrying the FlipCards:
  - 12 items (6 products × 2), 6 per turn, card 230 × 290, radius 400, speed 0.42.
  - Two CAMPUSLY changes: `renderItem` (a FlipCard instead of an image) and `paused`.
  - **Clicking any card stops the spiral** (the card flips as before). A "▶ Resume the spiral" button starts it again.
- **Spectrum page = falling timetable**:
  - 14 course blocks lie tilted "on the floor" (bottom of the page).
  - As the page scrolls in (from 75 % of a screen before its anchor to 45 % into its hold), each block flies, slightly staggered, into its Mon–Fri slot on a dashed grid. Rotation goes to 0 and opacity 0.95 → 0.32, so the text stays readable.
  - Scrolling back scatters them again (`FallingTimetable` in `Welcome.jsx`).
- **Spider buttons** (`components/SpiderButton.jsx`, from Originkit SpiderButton) for every primary action:
  - nav Get started, Home Get started, the hub card's Explore, the flip cards' Explore, every "Try …", Send message, Log in, Verify & create account.
  - Glossy suit-red lacquer pill, a white silk thread inside the edge and old cobwebs in its corners.
  - Spider-sense squiggles within 220 px, web lines shoot out at 110 px, hold on to the pointer as a net, and snap at 175 px.
  - Differences from the original:
    - The pill is CSS, not one WebGL context per button (≈20 buttons would run out of contexts).
    - The webs are drawn on a 2D canvas reaching 160 px past the button.
    - The system cursor is kept (the original's "native" mode).
    - The loop runs only while the pointer is near.
  - `body.space` uses `overflow-x: clip` (not hidden, which would break the sticky pages), so webs at the screen edge cause no horizontal scroll.
- Ghost/secondary buttons (Log in outline, "New here?", Send code, Resume) stay as glass buttons.

> **Status (2026-11-30): ACTIVE.** The galaxy-hub version described below is what `web/` runs now (it was briefly reverted on 2026-11-29 and then switched back on at the user's request).

### Logged-in app = "galaxy hub" UI (2026-11-29, from the user's attached files) – ACTIVE
The user supplied a restyled web folder (`Downloads/campusly_galaxy_ui/campusly/web`). Its Java `src` is the same as ours; only the default port in `Main.java` differs, and that was not taken.

What was taken:
- `web/galaxy.js`: a canvas-2D starfield behind every logged-in page and the **galaxy hub dashboard**:
  - 7 portals, one per feature plus the Calendar Starship
  - a central explorer, a cosmic tether beam
  - a 3rd-person / 1st-person holographic-hand view
- `web/app.css`: the deep-space theme (`--accent` per sector, mono micro-labels, a bottom "tether rail" dock, the Oracle chat button).
- `web/app.js`: their version of all logged-in pages (dashboard hub with HUD + mission brief, teams, lost, market, spectrum, calendar, résumé, assistant, profile, admin), using the same Java API.

Kept from our version:
- The React public pages (Welcome, Log in, Create account), via `reactPage()` / `unmountReact()`.
- Their old light-weight `pageWelcome` / `pageLogin` / `pageSignup` / `authFrame` were replaced by our React block.

The two style systems never mix:
- On the React pages, `#app-css` gets `media="not all"` (switched off) and `galaxy.js` skips drawing.
- When the app opens, the React CSS (`#rx-css`) is removed and `app.css` is switched on again.
- `disabled=true` on a `<link>` was unreliable in Chrome, which is why `media` is used.

The old files are backed up in `backup/web-before-galaxy-app-20261129/`.

Checked in the browser (as Ali):
- Log in → galaxy hub with HUD, mission brief and dock.
- Teams and Spectrum pages.
- Log out → React login page with the correct styles.
- No console errors.

Tweaks 2026-11-30 (user feedback on the hub):
- Top-left logo: lowercase `campusly`, `font: 800 21px/1 Inter`, the same size as the Welcome page nav logo (`.brand b` in `app.css`; text in `shell()` of `app.js`).
- Denser particles: `galaxy.js` spiral stars 560 → 1600, background stars 200 → 420. On the other logged-in pages (ambient mode) the spiral is drawn at 0.8 opacity instead of 0.55, so every page after log in has a visible particle background. The central explorer figure stays.
- Nothing covered: the hub headline is smaller (`.hub-hero h1` clamp(30px, 3.4vw, 50px)), and Constellation Hall (teammate finder) moved from rx -0.29 / ry -0.21 to rx -0.19 / ry -0.17, so the headline and the Mission brief panel no longer hide it. Checked at 1600×850 and 1280×720.

Changes 2026-11-30 (second round):
- Welcome-page starfield behind every logged-in page: `<div id="app-bg">` in `index.html` (under `#sky`). `app.js` `ensureAppBg()` loads the React bundle and calls `mountBackground()` (new export in `react-src/src/main.jsx`). It renders the same React Bits Galaxy as the Welcome page (`density 1, hueShift 250, saturation 0.5, twinkle 0.4`, no mouse repulsion). `dropAppBg()` removes it when a public React page opens, which has its own galaxy. `galaxy.js` now clears its canvas (transparent) instead of painting navy, so the hub spiral, the 7 portals and the explorer sit on top of the starfield.
- Fix: clicking Home on the Welcome page after visiting lower sections showed a white or empty hero. Cause: too many WebGL canvases, so Chrome dropped the oldest context (the accretion disc). `AccretionDisc`, `MarbleSprite` and `Galaxy` now listen for `webglcontextlost` and remount a fresh canvas (`gen` state + `key={gen}`), and `AccretionDisc` frees its context on unmount.

### Changes 2026-11-29 (c)
- **Big Bang**: back to the first-version explosion (`welcome/BigBangIntro.jsx`, three.js): a bright point, a white flash, 24k particles exploding and swirling. The layer fades out at 2.6–3.6 s and is then removed.
  - The Accretion Disc grows in from 1.3 s.
  - The portals appear at 3.2 s.
  - Both the explosion and the disc are centred at 50 % / 58 % of the Home page (`BANG_CENTER`).
- **Galaxy size**: disc `distance` 250 → about 3/4 of the screen width. The portal positions are unchanged.
- **Particle text (React Bits ParticleText, `components/ParticleText.jsx`)**: the big site name **"campusly"** (≈0.83 × the headline size), "Big campus." and "Closer connections." form from particles that burst out of the Big Bang point (starting at 0.65 s, gather 1.9–2.1 s).
  - CAMPUSLY changes:
    - `anchorRef`: the particles land exactly on a real DOM text element (font size, left edge, vertical centre). The real text stays in the page, invisible, for layout and screen readers.
    - `origin`: the start point of the gather intro.
    - The pointer is handled on `window` (the canvas lets clicks through).
    - `idleDrift` is 0, so the loop stops once the text has formed.
  - The cursor still repels the particles, and a click makes them burst.
  - Reduced motion: the normal text is shown.
- **Hero copy moved up** and sized to the screen height (top = min(96 px, 11 vh); h1 = clamp(36 px, min(5.6 vw, 9 vh), 84 px)). The "GALACTIC HUB // …" hint line stays visible.
- The small nav logo hides at the top of Home, because the big particle "campusly" is there; it shows again after scrolling.
- **Spiral (page 2)**:
  - It now fills the whole page (absolute, inset 0, behind the heading). Cards fade out at the top and bottom edges, with no hard cut.
  - **Flipping a card to its back stops the spiral; flipping all cards back to the front restarts it automatically.** The Resume button was removed; FlipCard `onFlipChange` keeps a set of flipped cards.
- **Spectrum timetable** restyled to the galaxy look: dark-glass blocks with neon course-colour borders, glow and text, and faint iris dashed slots.

### Build notes (2026-11-28, as built)
- Files:
  - `web/react-src/src/main.jsx` – exports `mount(el, kind, props)`.
  - `content.js` – all texts, products and portal names.
  - `components/` – Galaxy, FlipCard, Icon.
  - `welcome/` – Welcome, BigBangGalaxy, PortalGlyph, Previews, welcome.css.
  - `auth/` – Auth, HeroScene, auth.css.
  - `space.css` – shared tokens and buttons.
- Output: `web/dist/campusly-react.js` (~850 KB) and `.css`. `app.js` loads both with a `?t=<page-load time>` cache-buster, because the Java server sends no cache headers.
- Additions not in Figma:
  - The idle hero shows "MOVE TO THE RIGHT TO BEGIN →", so people know how to open the curtain.
  - The Home hub card shows a default "Six worlds, one campus." text before any portal is hovered.
- FlipCard tweak: the face turned away is made `inert` and gets `pointer-events: none` (React 18 cannot set `inert`). Without this, the Explore button on the back could not be clicked.
- Checked in the browser:
  - The Big Bang → galaxy, portals and hub card work.
  - Each page covers the previous one when scrolling.
  - Flip cards flip, and Explore → product page works.
  - `#/welcome/<section>` links work.
  - The Auth idle hero → curtain → card works.
  - There are no console errors.
- Not yet checked end-to-end: a real log in or sign up through the new form (it uses the same Java API as before), and the mobile layout.

## 0. What Figma can't do → must be built in the website
| # | Wanted behaviour | What Figma has instead | How to build it on the web |
|---|---|---|---|
| 1 | **One long page you scroll with the mouse; each section rises from below and grows (0.9 → 1) when it enters the screen** | 10 separate page frames, changed with ↓ / Space / "Next ↓"; each frame scales in when it opens | `IntersectionObserver` adds `.in` → CSS `transform: translateY(60px) scale(.9)` → `none` (section 6.5) |
| 2 | Backgrounds react to the mouse (parallax, follow the cursor) | Backgrounds drift on an 8 s timeline only | `pointermove` → CSS vars `--mx/--my` → `transform` per layer |
| 3 | Teammate network: lines light up near the mouse | Static network that drifts | SVG lines; change opacity by distance to the mouse |
| 4 | Lost & found spotlight follows the mouse | Spotlight sweeps on a timer | Radial-gradient centre = mouse position |
| 5 | **Spectrum blocks fly up and line up *while you scroll* (and scatter again when you scroll back)** | Blocks fly into the slots once, on a timer | Scroll progress of `#w-spectrum` (0→1) mixes each block between its floor pose and slot pose |
| 6 | About timeline line draws as you scroll | Line grows once on a timer | `scaleY` = scroll progress through `#w-about` |
| 7 | Sticky nav changes look after scrolling, and the active link follows the section on screen | Fixed nav; the active link is drawn per frame | `.scrolled` class after 10 px; `IntersectionObserver` sets `.active` |
| 8 | Nav links / cards smooth-scroll to a section on the same page | NAVIGATE to another frame | `scrollIntoView({behavior:'smooth'})` + `#/welcome/<section>` |
| 9 | Product card hover: straighten + grow + lift; keyboard focus does the same | Hover variant (grow + shadow) only; the card stays rotated | CSS `:hover, :focus-visible { transform: rotate(0) scale(1.06) translateY(-8px) }` |
| 10 | Looping backgrounds that never stop | Timeline is 8 s, then holds | CSS `@keyframes … infinite alternate` |
| 11 | Reduced motion for users who ask for it | Not available | `@media (prefers-reduced-motion: reduce)` |
| 12 | Mobile layout (menu button, swipe row of cards, one column) | Desktop frames only (1440 wide) | Media query `< 900px` (section 6.7) |
| 13 | Contact form "Send" feedback | Static form | Toast "Thanks! (demo – not sent yet)"; nothing saved |
| 14 | **Auth: interactive 3D hero that tilts / parallaxes toward the cursor** (content still TBD) | Static placeholder layer `3D Hero · TBD` (abstract shapes) plus a note | **three.js (approved 2026-11-28)**: a WebGL scene (soft lavender/Iris shapes or a model in `web/models/`) whose camera/objects tilt and parallax toward the pointer. Mounted in the hero and kept running inside the card after it opens. Fallback: a static image when WebGL is missing or reduced motion is on. |
| 15 | **Auth curtain: the mouse entering the right half pulls the image's right edge left (no shrink / no crop); the form is revealed behind; it stays open afterwards** | 3 frames A Idle → B Curtain (75%) → C Open, with a Mouse-enter hotspot + Smart Animate; the B → C step is an "After delay" | Hero uses `clip-path: inset(0 X 0 0 round 28px)` or animates `width`, from 100 % → card (x40, y40, 620 × ~872, radius 28), ~700 ms ease-in-out, triggered once by `pointermove` with `clientX > innerWidth/2`, then a flag keeps it open. The art inside stays the same size (not scaled). |
| 16 | **Flip card: 3D Y-axis flip with spring, drag-to-turn, flick velocity, tilt toward the cursor, glare, hover lift 1.03, Enter/Space to flip** | Two variants (`Face=Front/Back`) + click → Smart Animate (a cross-fade, not a real 3D turn) | **Use React Bits `<FlipCard>` as given (React + `motion`, approved 2026-11-28)**: copy `FlipCard.jsx` (rewritten without JSX) + `FlipCard.css` into `web/components/`. Props: axis='y', flipOnClick, draggable, tilt, tiltMax=12, glare, glareOpacity=0.22, hoverScale=1.03, radius=28, background='#24243E', color='#FFFFFF', shadow. front = three.js hero + wordmark, back = slogans. The component already handles `prefers-reduced-motion` (cross-fade). |
| 17 | Auth: log in ↔ sign up switch where only the form cross-fades and the card stays still | Smart Animate between the two C Open frames | Same page; swap the form content with a 200 ms fade, and keep the hero/card DOM node mounted. Routes `#/login` ↔ `#/signup` without re-rendering the card. |
| 18 | Auth error states show the message returned by Java | 8 static error frames | Use the existing `showError()` → banner under the secondary button, red border on the related input (by exception message / field). Messages come from Java (see `backend detail.md`, section B). |

Add a row here whenever a new Figma design needs something Figma can't show.

## Auth · v2 (Log in / Create account) – Figma frames (2026-11-28)
All of them are in section **`Auth · v2`** (5419:728). The old screens 02/03 are unchanged.
- **Components** (`Auth · Components` 5419:729):
  - `Auth/Input` 5419:738 (State Default/Error; props Label, Placeholder)
  - `Auth/Button` 5419:743 (Primary/Secondary; prop Label)
  - `Auth/Badge` 5419:744
  - `Auth/Error banner` 5419:748
  - `Auth/Back pill` 5419:754
  - `Auth/Flip card` 5419:771 (Face=Front 5419:756 with the 3D placeholder + wordmark; Face=Back 5419:765 with the slogans)
- **Log in**: A Idle 5420:819 · B Curtain 5420:849 · C Open 5420:728 · D Card flipped 5420:878
- **Sign up**: A Idle 5420:912 · B Curtain 5420:946 · C Open 5420:768 · D Card flipped 5420:979
- **Errors**:
  - No account 5420:1017
  - Wrong password 5420:1052
  - Locked 5420:1087 (Log in button at 45 % opacity)
  - Invalid email 5420:1124
  - Password mismatch 5420:1172
  - Email registered 5420:1226
  - Wrong code 5420:1265
  - Expired code 5420:1322
- **Extra states (added 2026-11-28)**:
  - Log in: Empty field 5438:1151 · Last attempt 5438:1188 · Now locked 5438:1228 · Filled 5438:1268
  - Sign up: Password too short 5438:1297 · No code sent 5438:1344 · Filled 5438:1391 · Code sent 5438:1427 (info box with "Code expires in 4:59" + demo code, button "Resend code") · Code entered 5438:1470
  - Error frames now show what the user typed: dark value text, and a red border on the field at fault.
- **Full flow (every state is linked)**:
  - **Log in**:
    - Error path (press "Log in →"): C Open (empty) → Empty field → No account (24009999) → Wrong password (2 left) → Last attempt (1 left) → Now locked → Locked (button disabled).
    - Success path: click the email input in any of those states → Filled → "Log in →" → `04 · Dashboard` (in the web app an Admin goes to Admin · Overview instead).
  - **Sign up**:
    - "Send code" path: C Open → Invalid email → Password too short → Password mismatch → Email registered → Code sent. Clicking the Email input jumps to Filled → Send code → Code sent.
    - Verify before sending a code → No code sent → Send code → Code sent.
    - From Code sent: Verify → Wrong code → Verify → Expired code → Resend → Code sent. Click the code input → Code entered → Verify → `37 · Complete your profile`. In the app, a "Account created!" toast shows and `#/profile` opens.
  - **New Welcome page → Auth v2**: every Log in button (long page `5319:422` and page frames `5332:*`) → Log in A Idle. Every Get started / Try button → Sign up A Idle. That was 38 links repointed from the old 02/03 screens. The back pill → Welcome · 01 Home.
- **Prototype flows** "Auth v2 · Log in" / "Auth v2 · Sign up":
  - Right-half hotspot (mouse enter) → B → C (Smart Animate 350 ms).
  - Click the card ⇄ D.
  - "New here?" → Sign up C; "Already a member?" → Log in C.
  - Back pill → Welcome · 01 Home.
- **Layout**:
  - Card x40 y40 620 × 872, radius 28.
  - Form 400 wide at x 850, vertically centred.
  - Back pill 40 px from the left and bottom.
  - No top nav.
- **Notes**: a sticky note (3D hero + curtain) and a dev-handoff note (FlipCard), also added as Dev Mode annotations on the card layers.

---
*History: this file was first named `plan 20261127 welcome page ux.md`.*

Status: designing in Figma first. Web code (`web/app.css`, `web/app.js`) comes later, after the user approves the Figma.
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


## Changes 2026-12-01: team times, Spectrum timetable, calendar overlaps, Harvard résumé

**Teammate finder – Team availability** (`availabilityHtml` in `app.js`)
- Every day cell keeps its 08:00–23:00 bar, adds an hour axis (08 · 11 · 14 · 17 · 20 · 23) in the header, and writes the exact times under the bar (`09:00–12:00`). No hover is needed. The Everyone free row lists the free times in green.
- Fixed: the legend's "Everyone free" item used the class `ev`, which clashed with the calendar event style (the stretched teal bar). It is now `evf`.

**Spectrum = weekly class timetable** (attendance removed completely)
- The student enters each weekly class: course code, course name (new course only), type (Lecture/Tutorial/Lab/Other), day, start and end time, mode (Online/Offline) and location (required when offline).
- The page shows a 07:00–23:00 weekly timetable (online classes in cyan), course cards listing every class time with an Online/Offline badge, "+ Add class time", "×" to delete one class, and Delete course. Deadlines are unchanged.
- Class reminder: from 15 minutes before a class until it ends, an orange banner (also the `CLS` line in the hub Mission brief) says e.g. "WIX1002 Lecture @ DK1 starts at 10:00 – remember to sign your attendance."
- Classes appear in the Calendar automatically as `CLASS` entries ("· class"). They are edited only on the Spectrum page and also make the student busy in team availability.

**Calendar overlaps**
- Overlaps are allowed now. Every overlapping block gets a red outline and a small red `!`, and a red box above the week lists each overlapping pair once ("Mon 30 Nov · Study group 10:00–12:00 — Overlaps with WIX1002 Lecture …").
- Overlapping blocks sit side by side (lanes, `calLanes()`), not on top of each other.
- Saving an activity that overlaps shows the toast "Saved – but it overlaps …".
- The event dialog shows the overlap in an orange box.

**Résumé builder = Harvard style** (rebuilt after the user's harvard-resume project; the main app stays Campusly)
- Left side: tabs Contact / Education / Experience / Projects / Skills.
  - Each entry is a card with ↑ ↓ (reorder) and Remove.
  - Dates use month pickers; the End date can be Present (jobs) or Expected (studies).
  - Bullet points have "+ Add bullet", "×", and an "AI" button that rewrites one bullet. A before/after dialog lets the student keep their own wording.
- Right side: a live A4 sheet that copies harvard-resume's layoutTokens.
  - Tinos 11pt, name 18pt centred, contact line joined with " | ".
  - Section headings with a 0.75pt rule; dates and locations aligned right; disc bullets.
  - It scales to fit the column.
- Under the sheet: the Résumé check list from Java, with red `!` for errors and orange `i` for suggestions.
- Download PDF uses the print stylesheet, which prints only the sheet at real A4 size with 0 page margin. Download Word builds a real .docx in the browser (docx library, a port of harvard-resume `buildDocx.ts`, exported from the React bundle as `resumeDocxBlob`).
- Not ported: Google Drive, importing from PDF/Word, and localStorage autosave (Java saves instead, about 0.9 s after typing stops). 
