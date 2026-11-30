// Welcome page (v3 galaxy). Sections are sticky full-screen pages: each new page slides up OVER
// the previous one while it grows from 0.88 to 1, and the covered page darkens.
import { createRef, forwardRef, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import Galaxy from '../components/Galaxy.jsx';
import FlipCard from '../components/FlipCard.jsx';
import InfiniteSpiral from '../components/InfiniteSpiral.jsx';
import SpiderButton from '../components/SpiderButton.jsx';
import Icon from '../components/Icon.jsx';
import BigBangGalaxy, { BANG_CENTER } from './BigBangGalaxy.jsx';
import ParticleText from '../components/ParticleText.jsx';
import { PortalGlyph } from './PortalGlyph.jsx';
import Preview from './Previews.jsx';
import { CONTACT, HOME, PRODUCTS, PRODUCT_INTRO, STORIES } from '../content.js';
import './welcome.css';

/* ---------- a Galaxy that only exists while its page is near the screen (saves WebGL contexts) ---------- */
function LazyGalaxy(props) {
  const ref = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(es => setOn(es.some(e => e.isIntersecting)), { rootMargin: '60% 0px' });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className="bg-galaxy" aria-hidden="true">{on && <Galaxy transparent clickWarp={false} dpr={1.25} {...props} />}</div>;
}

/* ---------- fade-in + staggered entrance for cards ---------- */
const fadeUp = { hidden: { opacity: 0, y: 32 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.2, 0.8, 0.2, 1] } } };
/** A container whose direct <Item> children fade up one after another when it scrolls into view. */
function Stagger({ as = 'div', className, children, gap = 0.09, delay = 0.05, amount = 0.15, style }) {
  const M = motion[as];
  return (
    <M className={className} style={style} initial="hidden" whileInView="show" viewport={{ once: true, amount }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: gap, delayChildren: delay } } }}>
      {children}
    </M>
  );
}
function Item({ as = 'div', ...props }) { const M = motion[as]; return <M variants={fadeUp} {...props} />; }

/* ---------- sticky stacking page ---------- */
const Stack = forwardRef(function Stack({ id, index, nextRef, anchorRef, className = '', children, label, hold }, ref) {
  const reduce = useReducedMotion();
  const { scrollYProgress: enter } = useScroll({ target: ref, offset: ['start end', 'start start'] });
  const { scrollYProgress: covered } = useScroll({ target: nextRef, offset: ['start end', 'start start'] });
  const scale = useTransform(enter, [0, 1], [0.88, 1]);
  const radius = useTransform(enter, [0, 1], [44, 0]);
  const dim = useTransform(covered, [0, 1], [0, 0.62]);
  const [top, setTop] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    const fit = () => setTop(Math.min(0, window.innerHeight - el.offsetHeight));
    const ro = new ResizeObserver(fit); ro.observe(el); window.addEventListener('resize', fit); fit();
    return () => { ro.disconnect(); window.removeEventListener('resize', fit); };
  }, [ref]);
  return (<>
    <div className="w-anchor" ref={anchorRef} id={'w-' + id} />
    <motion.section ref={ref} aria-label={label} className={'stack ' + className}
      style={{ top, zIndex: index + 1, scale: reduce || index === 0 ? 1 : scale, borderRadius: reduce || index === 0 ? 0 : radius }}>
      {children}
      <motion.div className="stack-dim" style={{ opacity: reduce ? 0 : dim }} aria-hidden="true" />
    </motion.section>
    {hold && <div className="w-hold" aria-hidden="true" />}
  </>);
});

/* ---------- nav ---------- */
function Nav({ active, goSection, go }) {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 26, restDelta: 0.001 });
  // scrolling down hides the header, scrolling up brings it back
  useMotionValueEvent(scrollY, 'change', y => {
    const d = y - lastY.current; lastY.current = y;
    setScrolled(y > 10);
    if (y < 80) setHidden(false);
    else if (d > 6) setHidden(true);
    else if (d < -6) setHidden(false);
  });
  const links = [['home', 'Home'], ['product', 'Product'], ['about', 'About us'], ['contact', 'Contact']];
  return (
    <>
    <header className={'w-nav' + (scrolled ? ' scrolled' : ' at-top') + (hidden ? ' hidden' : '')}>
      <a className="w-logo" href="#/welcome" onClick={e => { e.preventDefault(); goSection('home'); }}><span className="dot" />campusly<small>// THE GALAXY HUB</small></a>
      <nav className="w-links" aria-label="Sections">
        {links.map(([k, l]) => <a key={k} href={'#/welcome/' + k} className={active === k ? 'active' : ''} onClick={e => { e.preventDefault(); goSection(k); }}>{l}</a>)}
      </nav>
      <div className="w-actions">
        <button type="button" className="g-btn ghost" onClick={() => go('#/login')}>Log in</button>
        <SpiderButton size="sm" onClick={() => go('#/signup')}>Get started</SpiderButton>
      </div>
    </header>
    <motion.div className={'w-progress' + (hidden ? ' top' : '')} style={{ scaleX: progress }} role="progressbar" aria-label="Page scroll progress" />
    </>
  );
}

/* ---------- page 1: big bang galaxy hub ---------- */
function Home({ go, goSection }) {
  const [hover, setHover] = useState(null);
  const [locked, setLocked] = useState(null);
  const [ready, setReady] = useState(false);
  const [particles, setParticles] = useState(false);   // the particle text appears during the Big Bang
  const reduce = useReducedMotion();
  const wordRef = useRef(null), line1Ref = useRef(null), line2Ref = useRef(null);
  useEffect(() => {
    if (reduce) return undefined;
    const t = setTimeout(() => setParticles(true), 650);
    return () => clearTimeout(t);
  }, [reduce]);
  const shown = hover || locked;
  const p = PRODUCTS.find(x => x.key === shown);
  const pick = key => { if (locked === key) goSection(key); else setLocked(key); };
  return (
    <div className="home">
      <LazyGalaxy density={0.8} glowIntensity={0.22} starSpeed={0.15} speed={0.6} mouseRepulsion={false} intro={false} twinkleIntensity={0.5} saturation={0.4} hueShift={230} opacity={0.75} />
      <BigBangGalaxy products={PRODUCTS} active={shown} onHover={setHover} onPick={pick} onReady={() => setReady(true)} />
      {particles && (<>
        {/* React Bits ParticleText: each line is drawn by particles that burst out of the Big Bang point */}
        <ParticleText text="campusly" anchorRef={wordRef} origin={BANG_CENTER} color="#FFFFFF" highlightColor="#A5A6FF" density={2} particleSize={1.8}
          scatter={260} gatherDuration={1900} stagger={700} pointerRepel={36} repelRadius={110} idleDrift={0} glow fontWeight={800} />
        <ParticleText text={HOME.title1} anchorRef={line1Ref} origin={BANG_CENTER} color="#EEF0FF" highlightColor="#8486FF" density={2} particleSize={1.8}
          scatter={260} gatherDuration={2000} stagger={800} pointerRepel={36} repelRadius={110} idleDrift={0} glow fontWeight={800} />
        <ParticleText text={HOME.title2} anchorRef={line2Ref} origin={BANG_CENTER} color="#C7C9FF" highlightColor="#F0ABFC" highlightMode="gradient" density={2} particleSize={1.8}
          scatter={260} gatherDuration={2100} stagger={900} pointerRepel={36} repelRadius={110} idleDrift={0} glow fontWeight={800} />
      </>)}
      <div className={'home-copy' + (ready ? ' show' : '') + (reduce ? ' plain' : ' particles')}>
        <div className="g-badge fade"><Icon name="spark" size={14} />{HOME.badge}</div>
        <div className="home-word" ref={wordRef}>campusly</div>
        <h1><span ref={line1Ref}>{HOME.title1}</span><span ref={line2Ref} className="grad">{HOME.title2}</span></h1>
        <p className="fade">{HOME.sub}</p>
        <div className="row fade">
          <SpiderButton size="lg" onClick={() => go('#/signup')}>{HOME.primary}<Icon name="arrow" size={18} /></SpiderButton>
          <button type="button" className="g-btn ghost lg" onClick={() => go('#/login')}>{HOME.secondary}</button>
        </div>
        <div className="hint mono fade">GALACTIC HUB // HOVER OR SELECT ANY CELESTIAL PORTAL</div>
      </div>
      <AnimatePresence mode="wait">
        {ready && (
          <motion.aside key={p ? p.key : 'none'} className="hub-card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }} style={{ '--c': p ? p.color : '#8486FF' }}>
            {p ? (<>
              <div className="mono eyebrow">UNIVERSE-{p.num} // {p.name.toUpperCase()}</div>
              <h3>{p.portal}</h3>
              <div className="mono small">{p.tile.toUpperCase()}</div>
              <p>{p.desc}</p>
              <ul>{p.feats.map(f => <li key={f}><Icon name="check" size={14} color={p.color} />{f}</li>)}</ul>
              <SpiderButton block onClick={() => goSection(p.key)}>Explore {p.name}<Icon name="arrow" size={16} /></SpiderButton>
              {locked === p.key && <div className="mono small dim">LOCKED · CLICK THE PORTAL AGAIN TO ENTER</div>}
            </>) : (<>
              <div className="mono eyebrow">SECTOR-00 // THE GALAXY HUB</div>
              <h3>Six worlds, one campus.</h3>
              <p>Every glowing portal is a Campusly tool. Hover one to read about it, click to lock it, click again to fly there.</p>
            </>)}
          </motion.aside>
        )}
      </AnimatePresence>
      <nav className={'rail' + (ready ? ' show' : '')} aria-label="Portals">
        <span className="mono rail-title"><Icon name="spark" size={14} />TETHER RAIL</span>
        {PRODUCTS.map(x => (
          <button key={x.key} type="button" className={shown === x.key ? 'on' : ''} style={{ '--c': x.color }}
            onMouseEnter={() => setHover(x.key)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(x.key)} onBlur={() => setHover(null)} onClick={() => pick(x.key)}>
            <i />{x.portal}
          </button>
        ))}
      </nav>
      <button type="button" className="scroll-hint mono" onClick={() => goSection('product')}>SCROLL TO EXPLORE ↓</button>
    </div>
  );
}

/* ---------- page 2: product flip cards on an infinite spiral ---------- */
const SPIRAL_ITEMS = [...PRODUCTS, ...PRODUCTS].map((p, i) => ({ id: p.key + '-' + i, p, alt: p.name, label: p.name }));
function ProductIntro({ goSection }) {
  const [flipped, setFlipped] = useState(() => new Set());
  const paused = flipped.size > 0;   // a card turned to its back = the spiral stops; all back to front = it runs again
  const onFlip = id => isBack => setFlipped(prev => { const n = new Set(prev); if (isBack) n.add(id); else n.delete(id); return n; });
  return (
    <div className="page intro">
      <LazyGalaxy density={1} glowIntensity={0.3} starSpeed={0.4} hueShift={250} saturation={0.5} twinkleIntensity={0.4} mouseRepulsion repulsionStrength={1.5} intro={false} />
      <div className="spiral-wrap">
        <InfiniteSpiral items={SPIRAL_ITEMS} paused={paused} pauseOnHover={false} animationMode="auto" speed={0.42}
          radius={400} cardWidth={230} cardHeight={290} verticalSpacing={112} perspective={1400} cardsPerTurn={6}
          centerScale={1.0} edgeFade={0.22} edgeBlur={3} cardRadius={22}
          renderItem={({ p, id }) => (
            <FlipCard width={230} height={290} radius={22} axis="y" flipOnClick draggable tilt tiltMax={12} glare glareOpacity={0.22} hoverScale={1.03}
              onFlipChange={onFlip(id)}
              background="rgba(14,16,40,0.95)" color="#EEF0FF" shadow shadowColor={p.glow} shadowOpacity={0.35} ariaLabel={`${p.name} – flip for details`}
              front={
                <div className="fc-front" style={{ '--c': p.color, '--g': p.glow }}>
                  <div className="orb"><Icon name={p.icon} size={50} color="#fff" stroke={1.6} /></div>
                  <div className="mono small">{p.portal.toUpperCase()}</div>
                  <h3>{p.name}</h3>
                  <span className="mono tiny">CLICK TO STOP & FLIP ↻</span>
                </div>}
              back={
                <div className="fc-back" style={{ '--c': p.color }}>
                  <span className="num">{p.num}</span>
                  <h3>{p.name}</h3>
                  <b>{p.tile}</b>
                  <p>{p.short}</p>
                  <p className="dim">{p.desc}</p>
                  <span onPointerDown={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()} style={{ marginTop: 'auto', display: 'block' }}>
                    <SpiderButton block size="sm" onClick={e => { e.stopPropagation(); goSection(p.key); }}>Explore<Icon name="arrow" size={15} /></SpiderButton>
                  </span>
                </div>}
            />
          )} />
      </div>
      <Stagger className="intro-head">
        <Item className="mono eyebrow">{PRODUCT_INTRO.eyebrow}</Item>
        <Item as="h2">{PRODUCT_INTRO.title1} <span className="grad">{PRODUCT_INTRO.title2}</span></Item>
        <Item as="p">{PRODUCT_INTRO.sub}</Item>
        <Item className="mono small dim spiral-hint">{paused ? 'FLIP THE CARD BACK TO RESTART THE SPIRAL' : 'CLICK A CARD TO STOP THE SPIRAL AND FLIP IT'}</Item>
      </Stagger>
    </div>
  );
}

/* ---------- Spectrum page: timetable blocks lie on the floor and fly into place as you scroll ---------- */
const TT_COURSES = [['WIX1002', '#60A5FA'], ['WIA1002', '#8486FF'], ['WIA1003', '#34D399'], ['GIG1001', '#F472B6'], ['WIX1001', '#FB923C'], ['GLT1009', '#C084FC']];
const TT_TIMES = ['9:00 – 11:00', '14:00 – 16:00', '11:00 – 13:00', '16:00 – 17:00'];
const TT_SLOTS = [[0, 0], [0, 2], [1, 1], [1, 3], [2, 0], [2, 4], [3, 1], [3, 2], [4, 0], [4, 3], [0, 4], [2, 2], [3, 5], [1, 5]];
const TT_DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI'];
let ttSeed = 21; const ttRnd = () => { ttSeed = (ttSeed * 9301 + 49297) % 233280; return ttSeed / 233280; };
const TT_FLOOR = TT_SLOTS.map((_, k) => ({ left: -2 + k * 7 + ttRnd() * 3, top: 84 + ttRnd() * 9, rot: Math.round(ttRnd() * 70 - 35) }));

function TTBlock({ k, progress }) {
  const [d, r] = TT_SLOTS[k], co = TT_COURSES[k % 6], f = TT_FLOOR[k];
  const local = useTransform(progress, v => Math.min(1, Math.max(0, (v - k * 0.035) / 0.5)));
  const ease = useTransform(local, v => 1 - Math.pow(1 - v, 3));
  const left = useTransform(ease, [0, 1], [f.left + '%', 5 + d * 18.4 + '%']);
  const top = useTransform(ease, [0, 1], [f.top + '%', 13 + r * 13.2 + '%']);
  const rotate = useTransform(ease, [0, 1], [f.rot, 0]);
  const opacity = useTransform(ease, [0, 1], [1, 0.6]);
  return (
    <motion.div className="tt-block" style={{ left, top, rotate, opacity, '--c': co[1] }}>
      <b>{co[0]}</b><span>{TT_TIMES[k % 4]}</span>
    </motion.div>
  );
}
function FallingTimetable() {
  const ref = useRef(null);
  const { scrollY } = useScroll();
  const range = useRef([0, 1]);
  useLayoutEffect(() => {
    const measure = () => {
      const stack = ref.current?.closest('.stack');
      const anchor = stack?.previousElementSibling;
      const top = anchor ? anchor.offsetTop : 0;
      // from when the page starts to cover the previous one, to a little into its hold
      range.current = [top - window.innerHeight * 0.75, top + window.innerHeight * 0.45];
    };
    measure(); window.addEventListener('resize', measure);
    const t = setTimeout(measure, 500);
    return () => { window.removeEventListener('resize', measure); clearTimeout(t); };
  }, []);
  const progress = useTransform(scrollY, y => { const [a, b] = range.current; return Math.min(1, Math.max(0, (y - a) / (b - a))); });
  return (
    <div className="tt" ref={ref} aria-hidden="true">
      {TT_DAYS.map((day, d) => <span key={day} className="tt-day mono" style={{ left: 5 + d * 18.4 + '%' }}>{day}</span>)}
      {TT_DAYS.map((_, d) => [0, 1, 2, 3, 4, 5].map(r => <span key={d + '-' + r} className="tt-slot" style={{ left: 5 + d * 18.4 + '%', top: 13 + r * 13.2 + '%' }} />))}
      {TT_SLOTS.map((_, k) => <TTBlock key={k} k={k} progress={progress} />)}
    </div>
  );
}

/* ---------- pages 3–8: one per product ---------- */
function ProductPage({ p, i, go }) {
  const flip = i % 2 === 1;
  return (
    <div className={'page product' + (flip ? ' flip' : '')} style={{ '--c': p.color, '--g': p.glow }}>
      <LazyGalaxy starColors={p.stars} density={0.9} glowIntensity={0.28} starSpeed={0.35} twinkleIntensity={0.4} mouseRepulsion repulsionStrength={1.2} intro={false} rotationSpeed={0.05} />
      {p.key === 'spectrum' && <FallingTimetable />}
      <Stagger className="product-copy" gap={0.08}>
        <Item className="mono eyebrow"><PortalGlyph kind={p.key} color={p.color} size={22} />{p.num} · {p.name.toUpperCase()} · {p.portal.toUpperCase()}</Item>
        <Item as="h2">{p.title}</Item>
        <Item as="p">{p.desc}</Item>
        <Stagger as="ul" gap={0.1}>{p.feats.map(f => <Item as="li" key={f}><span className="ck"><Icon name="check" size={13} color={p.color} stroke={3} /></span>{f}</Item>)}</Stagger>
        <Item><SpiderButton size="lg" onClick={() => go('#/signup')}>Try {p.name}<Icon name="arrow" size={18} /></SpiderButton></Item>
      </Stagger>
      <Stagger amount={0.2} delay={0.25}><Item><Preview p={p} /></Item></Stagger>
    </div>
  );
}

/* ---------- about + contact ---------- */
function About() {
  return (
    <div className="page about">
      <LazyGalaxy density={0.9} glowIntensity={0.25} starSpeed={0.25} hueShift={200} saturation={0.4} mouseRepulsion={false} intro={false} />
      <Stagger className="intro-head">
        <Item className="mono eyebrow">ABOUT US</Item>
        <Item as="h2">Why we built <span className="grad">Campusly</span></Item>
        <Item as="p">We are UM students. Every tool here started as a problem we had ourselves.</Item>
      </Stagger>
      <Stagger as="ol" className="timeline" gap={0.14} amount={0.08}>
        {STORIES.map(([n, t, q, body, c]) => (
          <Item as="li" key={t} style={{ '--c': c }}>
            <span className="tl-dot">{n}</span>
            <div className="tl-card"><div className="mono small" style={{ color: c }}>{t.toUpperCase()}</div><h3>{q}</h3><p>{body}</p></div>
          </Item>
        ))}
      </Stagger>
    </div>
  );
}

function Contact({ toast }) {
  const [topic, setTopic] = useState(CONTACT.topics[0]);
  return (
    <div className="page contact">
      <LazyGalaxy density={0.8} glowIntensity={0.25} starSpeed={0.2} hueShift={160} saturation={0.4} mouseRepulsion intro={false} />
      <Stagger className="contact-copy">
        <Item className="mono eyebrow">CONTACT</Item>
        <Item as="h2">{CONTACT.title}</Item>
        <Item as="p">{CONTACT.sub}</Item>
        <Stagger as="ul" className="contact-list" gap={0.1}>{CONTACT.items.map(([ic, l, v]) => <Item as="li" key={l}><span className="ib"><Icon name={ic} size={18} /></span><div><small>{l}</small><b>{v}</b></div></Item>)}</Stagger>
      </Stagger>
      <motion.form initial={{ opacity: 0, y: 32 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.6, delay: 0.2, ease: [0.2, 0.8, 0.2, 1] }} className="glass contact-form" onSubmit={e => { e.preventDefault(); toast?.('Thanks! (demo – not sent yet)'); e.target.reset(); }}>
        <h3>Send a message</h3>
        <div className="two"><label>Name<input name="name" placeholder="Your name" /></label><label>Email<input name="email" type="email" placeholder="you@siswa.um.edu.my" /></label></div>
        <div className="lbl">Topic</div>
        <div className="chips">{CONTACT.topics.map(t => <button type="button" key={t} className={topic === t ? 'on' : ''} onClick={() => setTopic(t)} aria-pressed={topic === t}>{t}</button>)}</div>
        <label>Message<textarea name="message" rows="4" placeholder="Tell us what’s on your mind…" /></label>
        <SpiderButton type="submit" block size="lg">Send message<Icon name="arrow" size={16} /></SpiderButton>
        <small className="dim">Demo only – messages are not sent anywhere yet.</small>
      </motion.form>
    </div>
  );
}

/* ---------- the page ---------- */
export default function Welcome({ section, go, toast }) {
  const ids = useMemo(() => ['home', 'product', ...PRODUCTS.map(p => p.key), 'about', 'contact'], []);
  const refs = useMemo(() => ids.map(() => createRef()), [ids]);
  const anchors = useMemo(() => ids.map(() => createRef()), [ids]);
  const footRef = useRef(null);
  const [active, setActive] = useState('home');
  const first = useRef(true);

  // scroll to the section in the URL (#/welcome/<section>)
  useEffect(() => {
    const i = ids.indexOf(section || 'home');
    const el = anchors[Math.max(0, i)].current;
    const y = el ? el.offsetTop : 0;
    window.scrollTo({ top: i <= 0 ? 0 : y, behavior: first.current ? 'auto' : 'smooth' });
    first.current = false;
  }, [section, ids, anchors]);

  // highlight the nav item of the page on screen
  useEffect(() => {
    const f = () => {
      const y = window.scrollY + window.innerHeight * 0.4;
      let cur = 'home';
      anchors.forEach((a, i) => { if (a.current && a.current.offsetTop <= y) cur = ids[i]; });
      setActive(PRODUCTS.some(p => p.key === cur) ? 'product' : cur);
    };
    f(); window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, [anchors, ids]);

  const goSection = key => {
    const hash = '#/welcome/' + key;
    if (location.hash === hash) { const el = anchors[ids.indexOf(key)].current; window.scrollTo({ top: key === 'home' ? 0 : el.offsetTop, behavior: 'smooth' }); }
    else go(hash);
  };

  const pages = [
    <Home go={go} goSection={goSection} />,
    <ProductIntro goSection={goSection} />,
    ...PRODUCTS.map((p, i) => <ProductPage p={p} i={i} go={go} />),
    <About />,
    <Contact toast={toast} />
  ];
  const labels = ['Home', 'Product', ...PRODUCTS.map(p => p.name), 'About us', 'Contact'];

  return (
    <MotionConfig reducedMotion="user">
    <div className="welcome">
      <Nav active={active} goSection={goSection} go={go} />
      <div className="stack-wrap">
        {pages.map((node, i) => (
          <Stack key={ids[i]} id={ids[i]} index={i} ref={refs[i]} anchorRef={anchors[i]} nextRef={i + 1 < refs.length ? refs[i + 1] : footRef}
            className={'s-' + ids[i]} label={labels[i]} hold={i + 1 < pages.length}>{node}</Stack>
        ))}
      </div>
      <footer className="w-foot" ref={footRef}>
        <span>© 2026 Campusly · UM FOP Hackathon · Made for student life</span>
        <span className="w-foot-links">{['home', 'product', 'about', 'contact'].map(k => <a key={k} href={'#/welcome/' + k} onClick={e => { e.preventDefault(); goSection(k); }}>{k === 'about' ? 'About us' : k[0].toUpperCase() + k.slice(1)}</a>)}</span>
      </footer>
    </div>
    </MotionConfig>
  );
}
