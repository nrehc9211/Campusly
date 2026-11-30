/*
 * Campusly frontend (plain JavaScript, no libraries).
 * The page never decides rules or stores data itself: every action is sent to the
 * Java backend with fetch("/api/<group>/<action>") and the JSON answer is shown.
 * If Java throws one of our custom exceptions, the answer is {ok:false,type,error}
 * and the page shows the exception name and message in a red box.
 * Public pages (Welcome, Log in, Create account) are React pages from dist/campusly-react.js
 * (sources in web/react-src); everything after log in is this file + galaxy.js (galaxy hub theme).
 */
'use strict';

/* ================= helpers ================= */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
let ME = null;            // the logged-in user (from Java)
let AI_ON = false;        // is an AI key set in config.txt?
let pageSearch = null;    // function the top search box calls on the current page

async function api(path, data) {
  const opt = data ? { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(data) } : {};
  let res;
  try { res = await fetch('/api/' + path, opt); } catch (e) { throw Object.assign(new Error('Cannot reach the Java server. Is it still running?'), { type: 'ConnectionError' }); }
  const j = await res.json();
  if (!j.ok) {
    const err = new Error(j.error); err.type = j.type;
    if (j.type === 'UnauthorizedException' && j.error === 'Please log in first.') { ME = null; location.hash = '#/login'; }
    throw err;
  }
  return j;
}
function errorHtml(e) { return `<div class="error"><span class="etype">${esc(e.type || 'Error')}</span>${esc(e.message)}</div>`; }
function showError(e, box) { if (box) box.innerHTML = errorHtml(e); else toast(`${e.type ? e.type + ': ' : ''}${e.message}`, true); }
function toast(msg, bad) {
  let wrap = $('.toast-wrap');
  if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toast-wrap'; $('#toast-root').appendChild(wrap); }
  const t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : ''); t.textContent = msg; wrap.appendChild(t);
  setTimeout(() => t.remove(), bad ? 6000 : 3500);
}
function formObj(form) { const o = {}; new FormData(form).forEach((v, k) => { if (typeof v === 'string') o[k] = v; }); return o; }
function fmtDate(iso) { if (!iso) return ''; const d = new Date(iso + 'T00:00:00'); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); }
function addDays(iso, n) {   // date maths in UTC so GMT+8 does not shift the day
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
function todayIso() { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
function tags(list, cls = '') { return (list || []).map(s => `<span class="tag ${cls}">${esc(s)}</span>`).join(''); }
function badge(s, label) { return `<span class="badge ${esc(s)}">${esc(label || s)}</span>`; }
function money(n) { return 'RM ' + Number(n).toFixed(2).replace(/\.00$/, ''); }
function dueChip(a) {
  if (a.done) return badge('CLOSED', 'Done');
  if (a.daysLeft < 0) return `<span class="badge" style="background:var(--red-bg);color:var(--red)">Overdue by ${-a.daysLeft} day${a.daysLeft === -1 ? '' : 's'}</span>`;
  if (a.daysLeft === 0) return `<span class="badge LOST">Due today</span>`;
  return badge('OPEN', `${a.daysLeft} day${a.daysLeft === 1 ? '' : 's'} left`);
}
function photoBox(post, label) {
  return `<div class="photo">${post.photo ? `<img src="/uploads/${encodeURIComponent(post.photo)}" alt="${esc(post.title)}">` : esc(label || post.category || 'No photo')}</div>`;
}
function readPhoto(input) {   // turns the chosen file into a data URL; Java checks type and size
  return new Promise((resolve, reject) => {
    const f = input.files && input.files[0];
    if (!f) return resolve('');
    const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = () => reject(new Error('Could not read the photo.')); r.readAsDataURL(f);
  });
}

/* ================= icons (simple inline SVG) ================= */
const I = {
  dash: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
  team: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M16.5 14.6c2.6.2 4.4 1.9 5 5"/>',
  lost: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  market: '<path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8a3 3 0 0 1 6 0"/>',
  spectrum: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  resume: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 13h6M9 17h4"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  shield: '<path d="M12 3l7 3v6c0 4-3 7.5-7 9-4-1.5-7-5-7-9V6z"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  book: '<path d="M5 4h10a4 4 0 0 1 4 4v12H9a4 4 0 0 1-4-4z"/>',
  flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
  doc: '<path d="M6 3h9l4 4v14H6z"/>',
  log: '<path d="M4 6h16M4 12h10M4 18h7"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11m0-1V4a1.5 1.5 0 0 1 3 0v7m0-5.5a1.5 1.5 0 0 1 3 0V13m0-4.5a1.5 1.5 0 0 1 3 0V15c0 4-3 7-7 7h-1.5c-2.5 0-4-1-5.5-3L4 15.5a1.6 1.6 0 0 1 2.5-2L8 15"/>',
  radio: '<circle cx="12" cy="12" r="2"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4M7.8 16.2a6 6 0 0 1 0-8.4M19 5a10 10 0 0 1 0 14M5 19A10 10 0 0 1 5 5"/>',
  up: '<path d="M7 17 17 7M8 7h9v9"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>'
};
const icon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${I[k] || ''}</svg>`;

/* ================= sectors (accent colour + label for each page) ================= */
document.documentElement.setAttribute('data-theme', 'dark');   // the galaxy theme is dark only
const HUB = { navKey: 'dashboard', code: 'SECTOR-00 // THE GALAXY HUB', label: 'SECTOR-00: THE GALAXY HUB', accent: '#00F0FF' };
const destByKey = k => DESTINATIONS.find(d => d.navKey === k);
function sectorFor(navKey) {
  const d = destByKey(navKey);
  if (d) return { code: d.code, label: `${d.n === 'NAV' ? 'NAV' : 'SECTOR-' + d.n}: ${d.name.toUpperCase()}`, accent: d.accent };
  if (navKey === 'profile') return { code: 'PILOT LOG // PROFILE & SETTINGS', label: 'PILOT PROFILE', accent: '#00F0FF' };
  if (navKey && navKey.startsWith('admin')) return { code: 'COMMAND DECK // ADMIN', label: 'COMMAND DECK', accent: '#E0AAFF' };
  return HUB;
}
let SECTOR = HUB;
function setSector(navKey) {
  SECTOR = sectorFor(navKey);
  document.body.style.setProperty('--accent', SECTOR.accent);
  Galaxy.setAccent(SECTOR.accent);
}

/* ================= overlays ================= */
function modal(html, onMount) {
  const root = $('#overlay-root');
  const back = document.createElement('div'); back.className = 'backdrop';
  back.innerHTML = `<div class="modal" role="dialog">${html}</div>`;
  root.appendChild(back);
  const close = () => back.remove();
  back.addEventListener('mousedown', e => { if (e.target === back) close(); });
  $$('[data-close]', back).forEach(b => b.addEventListener('click', close));
  if (onMount) onMount(back.firstElementChild, close);
  return close;
}
function confirmBox(title, text, okLabel = 'Confirm', danger = false) {
  return new Promise(resolve => {
    modal(`<h2>${esc(title)}</h2><p class="muted">${esc(text)}</p>
      <div class="actions"><button class="btn" data-close>Cancel</button><button class="btn ${danger ? 'danger' : 'primary'}" id="ok">${esc(okLabel)}</button></div>`,
      (m, close) => { $('#ok', m).onclick = () => { close(); resolve(true); }; $$('[data-close]', m).forEach(b => b.addEventListener('click', () => resolve(false))); });
  });
}

/* ================= routing ================= */
const studentNav = [
  ['dashboard', 'Dashboard', 'dash'], ['teams', 'Teammate finder', 'team'], ['lost', 'Lost & found', 'lost'],
  ['market', 'Secondhand market', 'market'], ['spectrum', 'Spectrum courses', 'spectrum'], ['calendar', 'Calendar', 'cal'],
  ['resume', 'Résumé builder', 'resume'], ['assistant', 'Campus assistant', 'spark']
];
const adminNav = [
  ['admin/overview', 'Overview', 'dash'], ['admin/posts', 'Posts', 'list'], ['admin/users', 'Users', 'user'],
  ['admin/faq', 'Campus FAQ', 'book'], ['admin/competitions', 'Competitions', 'flag'], ['admin/report', 'Report', 'doc'], ['admin/ailog', 'AI log', 'log']
];

async function loadMe() {
  const j = await api('auth/me');
  ME = j.loggedIn ? j.user : null;
  AI_ON = !!j.aiConfigured;
}

async function route() {
  const hash = location.hash.replace(/^#\/?/, '') || '';
  const parts = hash.split('/');
  $$('.panel, .panel-back, .backdrop, .user-menu').forEach(x => x.remove());   // close overlays when the page changes
  Galaxy.detach(); Galaxy.setMode('ambient'); Galaxy.setPov('3rd'); setSector(null);
  if (ME === null) { try { await loadMe(); } catch (e) { /* server down: shown by api() */ } }
  const publicPages = { '': pageWelcome, welcome: pageWelcome, login: pageLogin, signup: pageSignup };
  if (!ME) {
    (publicPages[parts[0]] || pageLogin)(parts[1]);
    return;
  }
  unmountReact();   // leaving the public React pages
  ensureAppBg();    // Welcome-style starfield behind every logged-in page
  if (publicPages[parts[0]] !== undefined) { location.hash = ME.role === 'ADMIN' ? '#/admin/overview' : '#/dashboard'; return; }
  pageSearch = null;
  if (ME.role === 'ADMIN') {
    const page = { overview: adminOverview, posts: adminPosts, users: adminUsers, faq: adminFaq, competitions: adminCompetitions, report: adminReport, ailog: adminAiLog }[parts[1]];
    if (parts[0] !== 'admin' || !page) { location.hash = '#/admin/overview'; return; }
    setSector('admin'); shell('admin/' + parts[1]); await page();
    return;
  }
  const pages = {
    dashboard: pageDashboard, teams: parts[1] === 'host' ? pageHostTeam : pageTeams, team: () => pageTeam(parts[1]),
    lost: parts[1] === 'report' ? pageReportItem : parts[1] ? () => pageLostItem(parts[1]) : pageLost,
    market: parts[1] === 'sell' ? pageSell : parts[1] ? () => pageMarketItem(parts[1]) : pageMarket,
    spectrum: pageSpectrum, planner: pagePlanner, calendar: () => pageCalendar(parts[1]), resume: pageResume,
    assistant: pageAssistant, profile: pageProfile
  };
  const fn = pages[parts[0]];
  if (!fn) { location.hash = '#/dashboard'; return; }
  const navKey = { team: 'teams', planner: 'spectrum', profile: 'profile' }[parts[0]] || parts[0];
  setSector(navKey); shell(navKey);
  try { await fn(); } catch (e) { $('#main').innerHTML = errorHtml(e); }
}
window.addEventListener('hashchange', route);

/* ================= shell (top bar + tether rail) ================= */
let POV = '3rd';   // hub camera: '3rd' overview or '1st' person hand
function dockHtml(active, admin) {
  if (admin) {
    return `<a class="lbl on" href="#/admin/overview">${icon('compass')}<span>COMMAND DECK</span></a>` +
      adminNav.map(([k, label]) => `<a class="item ${active === k ? 'on' : ''}" href="#/${k}" style="--c:#E0AAFF"><i></i>${label}</a>`).join('');
  }
  return `<a class="lbl ${active === 'dashboard' ? 'on' : ''}" href="#/dashboard" title="Back to the galaxy hub">${icon('compass')}<span>${active === 'dashboard' ? 'TETHER RAIL' : 'GALAXY HUB'}</span></a>` +
    DESTINATIONS.map(d => `<a class="item ${active === d.navKey ? 'on' : ''}" href="${d.route}" data-id="${d.id}" style="--c:${d.accent}"><i></i>${d.name}</a>`).join('');
}
function shell(active) {
  const admin = ME.role === 'ADMIN';
  const hub = active === 'dashboard';
  $('#app').innerHTML = `
  <header class="topbar">
    <a class="brand" href="${admin ? '#/admin/overview' : '#/dashboard'}"><span class="dot"></span><b>campusly</b><span class="sector">// ${esc(SECTOR.label)}</span></a>
    <div class="grow"></div>
    ${hub ? `<div class="pov" role="group" aria-label="Camera">
        <button data-pov="3rd" class="${POV === '3rd' ? 'on' : ''}">${icon('eye')}<span>3rd-person overview</span></button>
        <button data-pov="1st" class="${POV === '1st' ? 'on first' : ''}">${icon('hand')}<span>1st-person POV hand</span></button></div>`
      : `<label class="search">${icon('search')}<input id="top-search" placeholder="SEARCH THIS PAGE…" aria-label="Search this page"></label>`}
    <button class="user-btn" id="user-btn">${icon('user')}<span class="nm"><b>${esc(ME.displayName)}</b>${admin ? ' · Admin' : ''}</span> ⌄</button>
  </header>
  <main class="main ${hub ? 'hub-main' : ''}" id="main"><div class="empty">LOADING…</div></main>
  <nav class="dock hub-ui-dock" id="dock" aria-label="Portals">${dockHtml(active, admin)}</nav>
  ${admin || hub || active === 'assistant' ? '' : `<button class="fab" id="fab">${icon('spark').replace('<svg', '<svg width="16" height="16"')}Ask the Oracle</button>`}`;
  $('#user-btn').onclick = userMenu;
  const s = $('#top-search');
  if (s) s.addEventListener('keydown', e => { if (e.key === 'Enter') { if (pageSearch) pageSearch(s.value); else toast('This page has no search.'); } });
  if ($('#fab')) $('#fab').onclick = toggleChatPopup;
  $$('.pov button').forEach(b => b.onclick = () => { POV = b.dataset.pov; Galaxy.setPov(POV); $$('.pov button').forEach(x => x.classList.toggle('on', x === b)); $$('.pov button').forEach(x => x.classList.toggle('first', x === b && POV === '1st')); renderHud(); });
}
function userMenu() {
  const old = $('.user-menu'); if (old) { old.remove(); return; }
  const m = document.createElement('div'); m.className = 'user-menu';
  m.innerHTML = `<div class="who"><b>${esc(ME.displayName)}</b><div class="small muted">${ME.role === 'ADMIN' ? 'Admin' : 'Student'} · ${esc(ME.email)}</div></div>
    ${ME.role === 'ADMIN' ? '' : '<a href="#/profile">Profile &amp; settings</a>'}<button id="logout-btn">Log out</button>`;
  document.body.appendChild(m);
  $('#logout-btn', m).onclick = logout;
  setTimeout(() => document.addEventListener('click', function off(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('click', off); } }), 0);
}
async function logout() { await api('auth/logout', {}); ME = null; $$('.user-menu, .chatpop').forEach(x => x.remove()); location.hash = '#/login'; route(); }
function main() { return $('#main'); }
function head(eyebrow, title, sub, right = '') {
  return `<div class="page-head"><div><div class="eyebrow">${icon('compass')}${esc(eyebrow || SECTOR.code)}</div><h1>${esc(title)}</h1>${sub ? `<p class="muted">${esc(sub)}</p>` : ''}</div><div class="row">${right}</div></div>`;
}

/* ================= public pages (v3 galaxy, React) =================
 * Welcome, Log in and Create account are React pages bundled in dist/campusly-react.js
 * (sources in web/react-src). They still send everything to Java through api().
 */
let RX = null;          // the mounted React page { kind, render, unmount }
let RX_MOD = null;      // the loaded bundle
const RX_TS = Date.now();   // cache-buster, so a rebuilt bundle is always picked up
async function reactPage(kind, props) {
  dropAppBg();   // the public pages have their own galaxy
  document.body.classList.add('space');
  if ($('#app-css')) $('#app-css').media = 'not all';
  if (RX && RX.kind === kind) { RX.render(props); return; }   // same page type: update in place (keeps the card / galaxy)
  unmountReact();
  document.body.classList.add('space');
  const appCss = $('#app-css'); if (appCss) appCss.media = 'not all';   // the app's galaxy CSS is not used on the React pages
  $('#app').innerHTML = '<div id="react-root"></div>';
  if (!$('#rx-css')) { const l = document.createElement('link'); l.id = 'rx-css'; l.rel = 'stylesheet'; l.href = 'dist/campusly-react.css?t=' + RX_TS; document.head.appendChild(l); }
  try { RX_MOD = RX_MOD || await import('./dist/campusly-react.js?t=' + RX_TS); }
  catch (e) { $('#app').innerHTML = errorHtml({ type: 'LoadError', message: 'Could not load the page bundle (dist/campusly-react.js).' }); return; }
  RX = RX_MOD.mount($('#react-root'), kind, props);
}
let APP_BG = null;   // the starfield background of the logged-in pages
async function ensureAppBg() {
  if (APP_BG) return;
  APP_BG = 'loading';
  try { RX_MOD = RX_MOD || await import('./dist/campusly-react.js?t=' + RX_TS); }
  catch (e) { APP_BG = null; return; }   // no bundle: galaxy.js alone still draws stars
  if (APP_BG !== 'loading' || !$('#app-bg')) return;   // left the app while loading
  APP_BG = RX_MOD.mountBackground($('#app-bg'));
}
function dropAppBg() { if (APP_BG && APP_BG !== 'loading') APP_BG.unmount(); APP_BG = null; }
function unmountReact() {
  if (RX) { RX.unmount(); RX = null; }
  document.body.classList.remove('space');
  const rx = $('#rx-css'); if (rx) rx.remove();                      // React page CSS only while those pages are open
  const appCss = $('#app-css'); if (appCss) appCss.media = 'all';
}
const goHash = h => { location.hash = h; };
function pageWelcome(section) {
  reactPage('welcome', { section: section || '', go: goHash, toast });
}
async function afterLogin() { await loadMe(); location.hash = ME.role === 'ADMIN' ? '#/admin/overview' : '#/dashboard'; }
async function afterSignup() { await loadMe(); toast('Account created!'); location.hash = '#/profile'; }
function pageLogin() { reactPage('auth', { mode: 'login', api, onLoggedIn: afterLogin, onSignedUp: afterSignup, go: goHash }); }
function pageSignup() { reactPage('auth', { mode: 'signup', api, onLoggedIn: afterLogin, onSignedUp: afterSignup, go: goHash }); }

/* ================= galaxy hub (the dashboard) ================= */
function renderHud() {
  const box = $('#hud'); if (!box) return;
  const a = Galaxy.byId(Galaxy.activeId());
  if (!a) { box.innerHTML = ''; return; }
  const locked = Galaxy.state.selectedId === a.id;
  box.innerHTML = `<div class="hud hub-ui" style="--c:${a.accent}">
    <div class="code"><span>${esc(a.code)}</span>${locked ? `<button class="x" id="hud-x" title="Release tether" aria-label="Release tether">${icon('x')}</button>` : ''}</div>
    <h2>${esc(a.name)}</h2><div class="feat">${esc(a.feature)}</div>
    <p>${esc(a.summary)}</p>
    <div class="tele">${icon('radio')}${esc(a.telemetry)}</div>
    <button class="go" id="hud-go">${icon('spark')}${locked ? 'Tether locked // enter portal' : 'Lock tether &amp; connect'}${icon('up')}</button></div>`;
  $('#hud-go').onclick = () => { if (locked) Galaxy.enter(a.id); else Galaxy.select(a.id); };
  if ($('#hud-x')) $('#hud-x').onclick = () => Galaxy.select(null);
}
Galaxy.onChange(renderHud);
Galaxy.onEnter(d => { location.hash = d.route; });

function setTelemetry(id, text) { const d = Galaxy.byId(id); if (d) d.telemetry = text; }
async function pageDashboard() {
  const m = main();
  m.innerHTML = `<div class="hub-hero">
      <div class="eyebrow">${icon('compass')}${POV === '3rd' ? 'Galactic hub // hover or select any celestial portal' : '1st-person neural link // aim fingertip at a universe'}</div>
      ${POV === '3rd' ? '<h1>Big campus.<br><span>Closer connections.</span></h1>' : '<h1 class="tac">Reach out &amp; lock a portal.</h1>'}
      <div class="hello">Welcome back, ${esc(ME.displayName)} · click a portal to lock · click again to enter</div></div>
    <div id="hud"></div><div class="brief hub-ui" id="brief"><h4>Mission brief</h4><div class="ln">SCANNING CAMPUS…</div></div>`;
  Galaxy.attach(m); Galaxy.setMode('hub'); Galaxy.setPov(POV);
  // the dock doubles as a remote control: hover = aim the tether, click = lock, click again = enter
  $$('#dock a.item').forEach(a => {
    a.onmouseenter = () => Galaxy.hover(a.dataset.id); a.onmouseleave = () => Galaxy.hover(null);
    a.onclick = e => { e.preventDefault(); if (Galaxy.state.selectedId === a.dataset.id) Galaxy.enter(a.dataset.id); else Galaxy.select(a.dataset.id); };
  });
  // POV buttons re-draw the hero text
  $$('.pov button').forEach(b => b.addEventListener('click', pageDashboardHero));
  setTelemetry('ai', AI_ON ? 'CORE INTELLIGENCE • ONLINE' : 'CORE INTELLIGENCE • OFFLINE MODE (CAMPUS DATA ONLY)');
  setTelemetry('resume', `PROFILE ${ME.profilePercent}% ILLUMINATED`);
  const [dash, lost, spec] = await Promise.allSettled([
    api('home/dashboard'), api('lost/list?q=&location=&status=OPEN&kind=ALL&mine=false'), api('spectrum/all')]);
  if (!$('#brief')) return;   // user already left the hub
  const lines = [];
  if (dash.status === 'fulfilled') {
    const d = dash.value;
    setTelemetry('teammates', `${d.openTeams} OPEN TEAMS • ${d.pendingRequests} PENDING REQUESTS`);
    setTelemetry('marketplace', `${d.itemsForSale} ORBITING LISTINGS • ${d.myPosts} POSTS BY YOU`);
    const next = d.deadlines.filter(a => !a.done)[0];
    setTelemetry('calendar', next ? `NEXT DUE: ${next.courseCode} • ${next.daysLeft < 0 ? 'OVERDUE' : next.daysLeft === 0 ? 'TODAY' : 'IN ' + next.daysLeft + 'D'}` : 'NO DEADLINES IN 7 DAYS');
    if (!ME.profileComplete) lines.push(`<div class="ln alert"><b>!</b><span>PROFILE ${ME.profilePercent}% – <a href="#/profile">COMPLETE IT</a> TO HOST OR JOIN A TEAM</span></div>`);
    d.deadlines.slice(0, 3).forEach(a => lines.push(`<div class="ln" style="--k:#6366F1"><b>DUE</b><span><a href="#/spectrum">${esc(a.courseCode)} ${esc(a.title)}</a> · ${a.daysLeft < 0 ? 'overdue' : a.daysLeft === 0 ? 'today' : a.daysLeft + 'd left'}</span></div>`));
    if (d.reminder) lines.push(`<div class="ln alert"><b>CLS</b><span><a href="#/spectrum">${esc(classReminderText(d.reminder))}</a></span></div>`);
    if (d.pendingRequests) lines.push(`<div class="ln" style="--k:#00F0FF"><b>REQ</b><span><a href="#/teams">${d.pendingRequests} join request${d.pendingRequests === 1 ? '' : 's'} waiting</a></span></div>`);
    d.events.slice(0, 2).forEach(ev => lines.push(`<div class="ln" style="--k:#FFB800"><b>EVT</b><span>${esc(ev.name)} · ${fmtDate(ev.date)}</span></div>`));
  } else { setTelemetry('teammates', 'SIGNAL LOST'); lines.push(`<div class="ln alert"><b>!</b><span>${esc(dash.reason.message)}</span></div>`); }
  if (lost.status === 'fulfilled') {
    const f = lost.value.posts.filter(p => p.type === 'FOUND').length, l = lost.value.posts.filter(p => p.type === 'LOST').length;
    setTelemetry('lostfound', `${f} FOUND BEACONS • ${l} DRIFTING SIGNALS`);
  } else setTelemetry('lostfound', 'SIGNAL LOST');
  if (spec.status === 'fulfilled') {
    const cs = spec.value.courses, ks = spec.value.classes;
    setTelemetry('semester', `${cs.length} COURSES IN ORBIT • ${ks.length ? ks.length + ' WEEKLY CLASSES' : 'ADD YOUR TIMETABLE'}`);
  } else setTelemetry('semester', 'SIGNAL LOST');
  $('#brief').innerHTML = `<h4>Mission brief</h4>${lines.join('') || '<div class="ln">ALL SYSTEMS NOMINAL. NOTHING DUE.</div>'}`;
  renderHud();
}
function pageDashboardHero() {
  const h = $('.hub-hero'); if (!h) return;
  h.innerHTML = `<div class="eyebrow">${icon('compass')}${POV === '3rd' ? 'Galactic hub // hover or select any celestial portal' : '1st-person neural link // aim fingertip at a universe'}</div>
    ${POV === '3rd' ? '<h1>Big campus.<br><span>Closer connections.</span></h1>' : '<h1 class="tac">Reach out &amp; lock a portal.</h1>'}
    <div class="hello">Welcome back, ${esc(ME.displayName)} · click a portal to lock · click again to enter</div>`;
}

/* ================= teammate finder ================= */
async function pageTeams() {
  main().innerHTML = `${head('', 'Find the people. Build the possibility.', 'Join a competition team or bring your own idea to life.', `<a class="btn primary" href="#/teams/host">+ Host a team</a>`)}
  <div class="card soft row between"><div><h3>Your skills could be someone’s missing piece.</h3><p class="muted">Java ranks the open teams for you; the AI explains why.</p></div><button class="btn primary" id="fit-btn">Find my fit →</button></div>
  <div id="fit-out"></div>
  <div class="grid main-side" style="margin-top:20px"><div>
    <div class="row" style="margin-bottom:14px"><div class="field" style="margin:0;flex:1"><input id="q" placeholder="Search competitions or skills…"></div>
      <div class="field" style="margin:0"><select id="cat"><option>All</option></select></div><button class="btn" id="go">Search</button></div>
    <div id="list" class="grid two"></div></div>
    <div class="card"><h3>My requests</h3><div id="reqs"></div></div></div>`;
  const cats = await api('teams/categories');
  $('#cat').innerHTML = '<option>All</option>' + cats.categories.map(c => `<option>${esc(c)}</option>`).join('');
  const load = async () => {
    try {
      const j = await api(`teams/list?q=${encodeURIComponent($('#q').value)}&category=${encodeURIComponent($('#cat').value)}`);
      $('#list').innerHTML = j.teams.map(teamCard).join('') || '<div class="empty card">No teams match your search.</div>';
      $('#reqs').innerHTML = j.myRequests.map(r => `<div class="row between" style="margin-top:10px"><a href="#/team/${r.teamId}">${esc(r.teamTitle)}</a>${badge(r.status)}</div>`).join('') || '<p class="muted small">You have not asked to join a team yet.</p>';
    } catch (e) { showError(e, $('#list')); }
  };
  $('#go').onclick = load; $('#q').onkeydown = e => { if (e.key === 'Enter') load(); };
  pageSearch = q => { $('#q').value = q; load(); };
  $('#fit-btn').onclick = async () => {
    $('#fit-out').innerHTML = '<div class="info">Ranking teams…</div>';
    try {
      const j = await api('teams/recommend');
      $('#fit-out').innerHTML = `<div class="card" style="margin-top:20px"><h2>Find my fit</h2><p class="muted small">Top ${j.teams.length} teams for ${esc(ME.displayName)} · based on your skills and availability</p>
        ${j.ai.note ? `<div class="warn">${esc(j.ai.note)}</div>` : ''}
        ${j.teams.map((f, i) => `<div class="row between" style="margin-top:14px;align-items:flex-start"><div><b>${i + 1}. ${esc(f.teamTitle)}</b> <span class="badge OPEN">Fit ${f.score}/100</span><br>
          <span class="small">Matched: ${tags(f.matched, 'green') || '<span class="muted">none</span>'} Missing: ${tags(f.missing, 'grey') || '<span class="muted">nothing</span>'}</span></div><a class="btn small" href="#/team/${f.teamId}">View team →</a></div>`).join('')}
        ${j.ai.fromAI ? `<pre class="out" style="margin-top:14px">${esc(j.ai.text)}</pre>` : ''}<p class="small muted" style="margin-top:10px">Recommendations are guidance, not decisions.</p></div>`;
    } catch (e) { showError(e, $('#fit-out')); }
  };
  load();
}
function teamCard(t) {
  return `<div class="card item-card"><div class="row between"><span class="eyebrow" style="margin:0">${esc(t.category)}</span>${badge(t.status)}</div>
    <h3>${esc(t.title)}</h3><div style="color:var(--purple);font-weight:600">${esc(t.event ? t.event.name : '')}${t.event ? ` · ${fmtDate(t.event.date)}` : ''}</div>
    <p class="muted small">${esc(t.description.slice(0, 120))}${t.description.length > 120 ? '…' : ''}</p><div>${tags(t.skills)}</div>
    <div class="row between"><span class="small muted">${t.openSpots} spot${t.openSpots === 1 ? '' : 's'} · ${esc(t.availability)}</span><a href="#/team/${t.id}">View team →</a></div></div>`;
}

async function pageHostTeam() {
  if (!ME.profileComplete) {
    main().innerHTML = '';
    modal(`<h2>Complete your profile first</h2><p class="muted">Teammates need to see your name, student ID, skills and availability.</p><div class="actions"><button class="btn" data-close>Later</button><a class="btn primary" href="#/profile" id="go">Complete profile</a></div>`,
      (m, close) => { $('#go', m).onclick = close; });
    location.hash = '#/teams'; return;
  }
  const [cats, evs] = await Promise.all([api('teams/categories'), api('events/upcoming')]);
  main().innerHTML = `${head('', 'Make room for your next teammate.', 'Share the competition, the idea, and who you’re looking for.', '<a class="btn" href="#/teams">← Back to teams</a>')}
  <div class="grid main-side"><form class="card" id="f"><div class="form-grid">
    <div class="field"><label>Team name</label><input name="name" required></div>
    <div class="field"><label>Team size (2–10, including you)</label><input name="size" type="number" min="2" max="10" value="4"></div>
    <div class="field"><label>Category</label><select name="category">${cats.categories.map(c => `<option>${esc(c)}</option>`).join('')}</select></div>
    <div class="field"><label>Competition</label><select name="eventId" id="ev"></select></div>
    <div class="field full"><label>About the idea</label><textarea name="description"></textarea></div>
    <div class="field"><label>Skills needed (comma separated)</label><input name="skills" placeholder="UI/UX design, React, User research"></div>
    <div class="field"><label>Availability</label><input name="availability" placeholder="Weekday evenings" value="${esc(ME.availability)}"></div></div>
    <div id="err"></div><div class="row"><button class="btn primary">Publish team →</button><a class="btn" href="#/teams">Cancel</a></div></form>
    <div class="card soft"><h3>A great invitation is specific.</h3><p class="muted small">01 Describe your goal · 02 Be clear about commitment · 03 List the skills you still need.<br><br>Requests use your profile skills and availability. Your account email is used for contact.</p></div></div>`;
  const fill = (list, selectId) => {
    $('#ev').innerHTML = list.map(e => `<option value="${e.id}">${esc(e.name)} · ${fmtDate(e.date)} — ${e.verified ? 'Verified' : 'Unverified (added by a student)'}</option>`).join('') + '<option value="__new">+ Add new competition</option>';
    if (selectId) $('#ev').value = selectId;
  };
  fill(evs.events);
  $('#ev').onchange = () => {
    if ($('#ev').value !== '__new') return;
    modal(`<h2>Add new competition</h2><form id="ef"><div class="field"><label>Competition name</label><input name="name" required></div>
      <div class="form-grid"><div class="field"><label>Date</label><input name="date" type="date" required></div><div class="field"><label>Organiser</label><input name="organiser" required></div></div>
      <div class="field"><label>Link (optional)</label><input name="link"></div><div class="field"><label>Details (optional)</label><textarea name="details"></textarea></div>
      <div id="eerr"></div><div class="actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">Add competition</button></div></form>`,
      (m, close) => {
        $('#ef', m).onsubmit = async e => {
          e.preventDefault();
          try {
            const j = await api('events/add', formObj(e.target));
            const again = await api('events/upcoming'); fill(again.events, j.event.id); close();
            toast(j.duplicate ? 'This competition already exists – we selected it for you.' : 'Competition added (waiting for Admin verification).');
          } catch (err) { showError(err, $('#eerr', m)); }
        };
        $$('[data-close]', m).forEach(b => b.addEventListener('click', () => fill(evs.events)));
      });
  };
  $('#f').onsubmit = async e => {
    e.preventDefault();
    try { const j = await api('teams/create', formObj(e.target)); toast('Your team is live!'); location.hash = '#/team/' + j.id; }
    catch (err) { showError(err, $('#err')); }
  };
}

function segments(row) { // [0,1,1,0...] (30 half-hour slots) -> [[start,end],...] busy runs
  const out = []; let s = -1;
  for (let i = 0; i <= row.length; i++) { const b = i < row.length && row[i]; if (b && s < 0) s = i; if (!b && s >= 0) { out.push([s, i]); s = -1; } }
  return out;
}
function freeSegments(row) { return segments(row.map(v => !v)); }
function slotTime(s) { const m = 480 + s * 30; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }
function availabilityHtml(rows, everyone, weekStart, note) {
  const days = DAYS.map((d, i) => `${d} ${new Date(addDays(weekStart, i) + 'T00:00:00').getDate()}`);
  // each cell: the 08:00–23:00 bar + the exact times written underneath (no hover needed)
  const cell = (row, free) => {
    const runs = free ? freeSegments(row) : segments(row);
    const bar = `<div class="day">${runs.map(([a, b]) => `<i style="left:${a / 30 * 100}%;width:${(b - a) / 30 * 100}%"></i>`).join('')}</div>`;
    const list = runs.length ? runs.map(([a, b]) => `<span>${slotTime(a)}–${slotTime(b)}</span>`).join('')
      : `<span class="none">${free ? 'No common free time' : 'Free all day'}</span>`;
    return bar + `<div class="times${free ? ' free' : ''}">${list}</div>`;
  };
  const axis = `<div class="axis">${[8, 11, 14, 17, 20, 23].map(h => `<b style="left:${(h - 8) / 15 * 100}%">${String(h).padStart(2, '0')}</b>`).join('')}</div>`;
  return `<div class="legend"><span>Busy</span><span class="free">Free</span><span class="evf">Everyone free</span>Each bar is 08:00–23:00; the times are written under it</div>
    <div class="avail"><table><tr><th style="text-align:left">Member</th>${days.map(d => `<th>${d}${axis}</th>`).join('')}</tr>
    ${rows.map(r => `<tr><td class="who"><b>${esc(r.name)}</b><span class="small muted">${esc(r.role)}</span></td>${r.busy.map(day => `<td>${cell(day, false)}</td>`).join('')}</tr>`).join('')}
    <tr class="everyone"><td class="who"><b style="color:var(--green)">Everyone free</b><span class="small muted">${rows.length > 1 ? 'All members' : 'Only one member so far'}</span></td>${everyone.busy.map(day => `<td>${cell(day, true)}</td>`).join('')}</tr></table></div>
    <div class="summary-green" style="margin-top:12px">Everyone free this week (${everyone.freeHours} h): ${everyone.longest.map(esc).join('  ·  ') || 'no common free time'}</div>
    ${note ? `<p class="small muted" style="margin-top:8px">${esc(note)}</p>` : ''}`;
}

async function pageTeam(id, weekStart) {
  const j = await api(`teams/detail?id=${encodeURIComponent(id)}${weekStart ? '&week=' + weekStart : ''}`);
  const t = j.team, ev = t.event;
  const myReq = t.myRequest;
  let side;
  if (j.isHost) {
    side = `<div class="card"><span class="badge OPEN">You host this team</span><h3 style="margin-top:12px">Members · ${t.currentMembers}/${t.maxMembers}</h3>
      <p class="muted small">Rule: request → you accept → you confirm the team.</p>
      ${t.status === 'OPEN' ? `<button class="btn primary block" id="confirm" ${t.currentMembers < 2 ? 'disabled' : ''}>Confirm team</button>${t.currentMembers < 2 ? '<p class="small muted">Accept at least 1 member first.</p>' : ''}
      <div class="row" style="margin-top:10px"><button class="btn small" id="close">Close team</button><button class="btn small danger" id="del">Delete team</button></div>`
      : `<p>${badge(t.status)}</p><button class="btn small danger" id="del">Delete team</button>`}<div id="herr"></div></div>`;
  } else {
    side = `<div class="card"><span class="badge FORMED">${t.openSpots} OPEN SPOT${t.openSpots === 1 ? '' : 'S'}</span><h3 style="margin-top:12px">Bring your strengths.</h3>
      <p class="muted small">Tell the team why you’d like to join. Your public profile goes with your request.</p>
      ${j.isMember ? '<div class="success">You are in this team.</div>' : myReq ? `<div class="info">Your request: ${badge(myReq)}</div>` : t.status === 'OPEN' ? '<button class="btn primary block" id="join">Request to join →</button>' : `<p>${badge(t.status)}</p>`}
      <button class="btn block" style="margin-top:10px" id="fit">Ask AI about my fit</button><p class="small muted" style="margin-top:8px">No commitment until you both agree.</p><div id="herr"></div></div>`;
  }
  main().innerHTML = `<a class="btn small" href="#/teams">← All teams</a>
  <div class="grid main-side" style="margin-top:20px"><div class="card">
    <div class="row"><span class="tag">${esc(t.category)} · ${esc(t.status)}</span></div><h1 style="margin-top:10px">${esc(t.title)}</h1>
    <h3 style="color:var(--purple)">${ev ? esc(ev.name) + ' · ' + fmtDate(ev.date) : ''} ${ev && !ev.verified ? '<span class="badge UNVERIFIED">Unverified</span>' : ''}</h3>
    <p class="muted" style="margin-top:14px">${esc(t.description)}</p><h3 style="margin-top:18px">Who we’re looking for</h3><div>${tags(t.skills)}</div>
    <p class="small muted" style="margin-top:14px">Availability: ${esc(t.availability)} · Hosted by ${esc(t.ownerName)}</p></div>${side}</div>
  ${j.isHost ? `<div class="card" style="margin-top:20px"><h2>Join requests</h2><div id="reqs">${(j.requests || []).length ? j.requests.map(r => `
    <div class="row between" style="margin-top:14px;border-top:1px solid var(--border);padding-top:14px"><div><b>${esc(r.applicant.name)}</b> ${r.fit ? `<span class="badge OPEN">Fit ${r.fit.score}/100</span>` : ''}<br>
    <span class="small muted">${(r.applicant.skills || []).map(esc).join(' · ')} · ${esc(r.applicant.availability)}</span><p class="small" style="margin-top:6px">“${esc(r.message)}”</p></div>
    <div class="row"><button class="btn small primary" data-acc="${r.id}">Accept</button><button class="btn small" data-rej="${r.id}">Reject</button><button class="btn small" data-app="${r.applicant.id}" data-req="${r.id}">View profile</button></div></div>`).join('') : '<p class="muted">No pending requests.</p>'}</div></div>` : ''}
  <div class="card" style="margin-top:20px"><h2>Team members</h2><p class="muted small">${t.currentMembers} of ${t.maxMembers} spots filled · the team leader is listed first</p>
    <div class="grid three" style="margin-top:14px">${j.members.map(m => `<div class="card" style="padding:20px"><div class="row"><div class="avatar">${esc(m.initials)}</div><div><b>${esc(m.name)}</b><br>${m.leader ? badge('OPEN', 'Team leader') : badge('CLOSED', 'Member')}</div></div>
      <p class="small muted" style="margin-top:10px">${esc(m.courseYear || m.faculty || '')}</p><div>${tags(m.skills.slice(0, 3))}</div><p class="small">Available: ${esc(m.availability)}</p>
      <button class="link-btn" data-prof="${m.id}">View profile →</button></div>`).join('')}</div></div>
  <div class="card" style="margin-top:20px"><div class="row between"><div><h2>Team availability</h2><p class="muted small">Only free and busy times are shown – never what someone is doing.</p></div>
    <div class="row"><button class="btn small" id="prev">‹</button><b>${fmtDate(j.weekStart)} – ${fmtDate(addDays(j.weekStart, 6))}</b><button class="btn small" id="next">›</button></div></div>
    ${availabilityHtml(j.availability, j.everyone, j.weekStart, j.isHost ? 'Open an applicant’s profile to see free time if they join.' : '')}</div>`;
  const reload = () => pageTeam(id, j.weekStart);
  $('#prev').onclick = () => pageTeam(id, addDays(j.weekStart, -7));
  $('#next').onclick = () => pageTeam(id, addDays(j.weekStart, 7));
  $$('[data-prof]').forEach(b => b.onclick = () => openProfile(b.dataset.prof, { role: b.dataset.prof === t.ownerId ? 'Team leader' : 'Member' }));
  if ($('#join')) $('#join').onclick = () => modal(`<h2>Request to join ${esc(t.title)}</h2><form id="jf"><div class="field"><label>Message to the host</label><textarea name="message" placeholder="Why would you like to join?"></textarea></div><div id="jerr"></div>
      <div class="actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">Send request</button></div></form>`, (m, close) => {
    $('#jf', m).onsubmit = async e => {
      e.preventDefault();
      try { await api('teams/join', { id: t.id, message: e.target.message.value }); close(); toast('Request sent! Your private student ID was not shared.'); reload(); }
      catch (err) { showError(err, $('#jerr', m)); }
    };
  });
  if ($('#fit')) $('#fit').onclick = async () => {
    try {
      const r = await api('teams/fit?id=' + t.id);
      modal(`<h2>You × ${esc(t.title)}</h2><div class="fitbox"><div class="row between"><b>Fit with this team</b><span class="price" style="color:var(--purple)">${r.fit.score}/100</span></div>
        <p class="small">Matched: ${tags(r.fit.matched, 'green') || 'none'}<br>Missing: ${tags(r.fit.missing, 'grey') || 'nothing'}<br>Availability ${r.fit.availabilityMatch ? 'matches' : 'does not clearly match'}.</p></div>
        ${r.ai.note ? `<div class="warn">${esc(r.ai.note)}</div>` : ''}<pre class="out" style="margin-top:12px">${esc(r.ai.text)}</pre><div class="actions"><button class="btn" data-close>Close</button></div>`);
    } catch (e) { showError(e, $('#herr')); }
  };
  if ($('#confirm')) $('#confirm').onclick = async () => {
    if (!await confirmBox('Confirm team?', `Pending requests will be declined, and ${ev ? ev.name + ' (' + fmtDate(ev.date) + ')' : 'the competition'} will be added to every member's calendar.`, 'Confirm team')) return;
    try { const r = await api('teams/confirm', { id: t.id }); toast(`Team confirmed. The competition was added to ${r.calendars} members' calendars.`); reload(); } catch (e) { showError(e, $('#herr')); }
  };
  if ($('#close')) $('#close').onclick = async () => {
    if (!await confirmBox('Close team?', 'Nobody new can ask to join.', 'Close team')) return;
    try { await api('teams/close', { id: t.id }); toast('Team closed.'); reload(); } catch (e) { showError(e, $('#herr')); }
  };
  if ($('#del')) $('#del').onclick = async () => {
    if (!await confirmBox('Delete team?', 'The team and its join requests will be deleted. This cannot be undone.', 'Delete', true)) return;
    try { await api('teams/delete', { id: t.id }); toast('Team deleted.'); location.hash = '#/teams'; } catch (e) { showError(e, $('#herr')); }
  };
  $$('[data-acc]').forEach(b => b.onclick = async () => { try { await api('teams/respond', { requestId: b.dataset.acc, accept: 'true' }); toast('Accepted.'); reload(); } catch (e) { showError(e); } });
  $$('[data-rej]').forEach(b => b.onclick = async () => { try { await api('teams/respond', { requestId: b.dataset.rej, accept: 'false' }); toast('Rejected.'); reload(); } catch (e) { showError(e); } });
  $$('[data-app]').forEach(b => b.onclick = () => {
    const req = j.requests.find(r => r.id === b.dataset.req);
    openProfile(b.dataset.app, { role: 'Applicant', fit: req.fit, teamId: t.id, requestId: req.id, week: j.weekStart, onDone: reload });
  });
}

/* ---------- profile side panel ---------- */
async function openProfile(userId, opt = {}) {
  let j;
  try { j = await api(`profile/view?id=${encodeURIComponent(userId)}${opt.week ? '&week=' + opt.week : ''}`); } catch (e) { showError(e); return; }
  const p = j.profile;
  const back = document.createElement('div'); back.className = 'panel-back';
  const panel = document.createElement('aside'); panel.className = 'panel';
  const close = () => { back.remove(); panel.remove(); };
  back.onclick = close;
  const roleBadge = opt.role === 'Applicant' ? '<span class="badge applicant">Applicant</span>' : opt.role === 'Team leader' ? badge('OPEN', 'Team leader') : opt.role ? badge('CLOSED', opt.role) : '';
  const emailRow = p.email ? `<b>${esc(p.email)}</b><div class="small muted">${j.self ? 'This is your profile.' : opt.role === 'Applicant' ? 'Shown because they asked to join your team.' : 'Shown because you are in the same team.'}</div>`
    : '<span class="muted">Hidden</span><div class="small muted">Email is visible to team members only.</div>';
  panel.innerHTML = `<div class="row between"><span class="muted small">Profile</span><button class="link-btn" id="x" aria-label="Close">✕</button></div>
    <div class="row" style="margin-top:12px"><div class="avatar big">${esc(p.initials)}</div><div><h2>${esc(p.name)}</h2>${roleBadge}</div></div>
    <div class="sec"><div class="lbl">University</div>${esc(p.university || '—')}<div class="lbl" style="margin-top:8px">Faculty</div>${esc(p.faculty || '—')}
      <div class="lbl" style="margin-top:8px">Course / year</div>${esc(p.courseYear || '—')}<div class="lbl" style="margin-top:8px">Email</div>${emailRow}</div>
    <div id="extra"></div>
    <div class="sec"><h3>Skills</h3>${tags(p.skills) || '<span class="muted">—</span>'}</div>
    <div class="sec"><h3>Availability</h3>${esc(p.availability || '—')}</div>
    <div class="sec"><h3>Experience</h3>${esc(p.experience || '—')}</div>
    <div class="sec"><h3>Honours &amp; awards</h3>${esc(p.honours || '—')}</div>
    <div class="sec"><h3>Teams</h3>${j.teams.map(t => `<a href="#/team/${t.id}">${esc(t.title)}</a> · ${esc(t.role)}`).join('<br>') || '<span class="muted">No teams yet</span>'}</div>
    <div class="sec"><h3>This week · ${fmtDate(j.weekStart)}</h3><div class="bars"><div class="b"><span></span><span class="small muted row between"><span>08:00</span><span>13:00</span><span>18:00</span><span>23:00</span></span></div>
      ${JSON.parse(JSON.stringify(j.busy)).map((row, i) => `<div class="b"><span>${DAYS[i]}</span><div class="bar">${segments(row).map(([a, b]) => `<i style="left:${a / 30 * 100}%;width:${(b - a) / 30 * 100}%"></i>`).join('')}</div></div>`).join('')}</div>
      <p class="small muted">Grey = busy. Activity names are never shown.</p>
      <a class="small" href="#/calendar/${encodeURIComponent(p.id)}" id="fullcal">${j.self ? 'Open my calendar →' : 'Open full availability →'}</a></div>
    <div id="acts"></div>`;
  document.body.appendChild(back); document.body.appendChild(panel);
  $('#x', panel).onclick = close; $('#fullcal', panel).onclick = close;
  if (opt.role === 'Applicant') {
    const f = opt.fit;
    $('#extra', panel).innerHTML = `${f ? `<div class="fitbox"><div class="row between"><b>Fit with this team</b><span class="price" style="color:var(--purple)">${f.score}/100</span></div>
      <div class="small">Matched ${tags(f.matched, 'green') || '—'}<br>Missing ${tags(f.missing, 'grey') || '—'}<br>Availability ${f.availabilityMatch ? 'matches' : 'does not clearly match'}</div></div>` : ''}<div class="freebox" id="free">Calculating free time…</div>`;
    $('#acts', panel).innerHTML = `<div class="row" style="margin-top:20px"><button class="btn primary" style="flex:1" id="pa">Accept</button><button class="btn" style="flex:1" id="pr">Reject</button></div><div id="perr"></div>`;
    try {
      const fr = await api(`teams/applicantfree?id=${opt.teamId}&user=${encodeURIComponent(userId)}&week=${j.weekStart}`);
      $('#free', panel).innerHTML = `<b>Free time if ${esc(p.name.split(' ')[0])} joins</b><div class="small" style="margin-top:6px">Now (${fr.members} members): ${fr.now.freeHours} h free together · ${fr.now.longest.map(esc).join(' · ')}<br>
        With ${esc(p.name.split(' ')[0])} (${fr.members + 1} members): ${fr.withApplicant.freeHours} h free together · ${fr.withApplicant.longest.map(esc).join(' · ')}</div>`;
    } catch (e) { $('#free', panel).innerHTML = errorHtml(e); }
    const respond = async accept => {
      try { await api('teams/respond', { requestId: opt.requestId, accept: String(accept) }); close(); toast(accept ? 'Accepted.' : 'Rejected.'); if (opt.onDone) opt.onDone(); }
      catch (e) { showError(e, $('#perr', panel)); }
    };
    $('#pa', panel).onclick = () => respond(true); $('#pr', panel).onclick = () => respond(false);
  }
}

/* ================= lost & found ================= */
async function pageLost() {
  main().innerHTML = `${head('', 'Lost something? Let’s reconnect.', 'Small acts of kindness bring important things back home.', '<a class="btn primary" href="#/lost/report">+ Report an item</a>')}
  <div class="card"><div class="form-grid" style="grid-template-columns:2fr 1fr 1fr auto;align-items:end">
    <div class="field"><label>Search lost &amp; found</label><input id="q" placeholder="Search an item, colour, or description…"></div>
    <div class="field"><label>Location</label><input id="loc" placeholder="All campus locations"></div>
    <div class="field"><label>Status</label><select id="st"><option value="">Any</option><option value="OPEN">Open</option><option value="RETURNED">Returned</option></select></div>
    <div class="field"><button class="btn primary" id="go">Search</button></div></div>
    <div class="chips" id="kinds"><button class="chip active" data-k="ALL">All items</button><button class="chip" data-k="FOUND">Found</button><button class="chip" data-k="LOST">Lost</button><button class="chip" data-k="MINE">My posts</button></div></div>
  <div class="section-title"><h2>Recently reported</h2></div><div id="list" class="grid three"></div>`;
  let kind = 'ALL';
  const load = async () => {
    try {
      const mine = kind === 'MINE';
      const j = await api(`lost/list?q=${encodeURIComponent($('#q').value)}&location=${encodeURIComponent($('#loc').value)}&status=${$('#st').value}&kind=${mine ? 'ALL' : kind}&mine=${mine}`);
      $('#list').innerHTML = j.posts.map(p => `<div class="card item-card">${photoBox(p)}<div class="row between">${badge(p.type)}${badge(p.status)}</div>
        <h3>${esc(p.title)}</h3><span class="small muted">${p.type === 'FOUND' ? 'Found' : 'Lost'} · ${esc(p.location)} · ${fmtDate(p.dateFound)}</span><a href="#/lost/${p.id}">View details →</a></div>`).join('') || '<div class="empty card">No items match your search.</div>';
    } catch (e) { showError(e, $('#list')); }
  };
  $$('#kinds .chip').forEach(c => c.onclick = () => { $$('#kinds .chip').forEach(x => x.classList.remove('active')); c.classList.add('active'); kind = c.dataset.k; load(); });
  $('#go').onclick = load; pageSearch = q => { $('#q').value = q; load(); };
  load();
}
async function pageLostItem(id) {
  const p = (await api('lost/detail?id=' + encodeURIComponent(id))).post;
  main().innerHTML = `<a class="btn small" href="#/lost">← All lost &amp; found</a>
  <div class="grid two" style="margin-top:20px">${photoBox(p)}<div class="card"><div class="eyebrow">${p.type} · ${p.status === 'OPEN' ? (p.type === 'FOUND' ? 'Awaiting owner' : 'Still missing') : 'Returned'}</div>
    <h1>${esc(p.title)}</h1><div class="lbl small muted" style="margin-top:14px">WHERE</div>${esc(p.location)}<div class="small muted" style="margin-top:10px">WHEN</div>${fmtDate(p.dateFound)}
    <div class="small muted" style="margin-top:10px">CATEGORY</div>${esc(p.category)}<div class="small muted" style="margin-top:10px">DESCRIPTION</div><p>${esc(p.description || '—')}</p>
    <p class="small muted">Reported by ${esc(p.ownerName)} on ${fmtDate(p.createdDate)}</p><div id="err"></div>
    <div class="row" style="margin-top:12px">${p.mine ? `<button class="btn" id="edit">Edit</button>${p.open ? '<button class="btn primary" id="close">Mark as returned</button>' : ''}<button class="btn danger" id="del">Delete</button>`
      : `<button class="btn primary" id="contact">${p.type === 'FOUND' ? 'This might be mine →' : 'I found it →'}</button>`}</div>
    <p class="small muted" style="margin-top:12px">A safe handover starts with proof. Meet in a public place on campus.</p></div></div>`;
  postOwnerActions(p, 'lost', 'Mark as returned', 'Item marked as returned.');
}
function postOwnerActions(p, group, closeLabel, closedMsg) {
  const reload = () => route();
  if ($('#contact')) $('#contact').onclick = async () => {
    try {
      const c = await api(`${group}/contact?id=${p.id}`);
      modal(`<h2>${group === 'lost' ? 'Contact the poster' : 'Contact the seller'}</h2><p>Contact <b>${esc(c.name)}</b> at <a href="mailto:${esc(c.email)}">${esc(c.email)}</a>.</p>
        <p class="small muted">${group === 'lost' ? 'Describe the item to prove it is yours.' : 'No payment is taken through Campusly. Meet locally and pay safely.'}</p><div class="actions"><button class="btn primary" data-close>Done</button></div>`);
    } catch (e) { showError(e, $('#err')); }
  };
  if ($('#close')) $('#close').onclick = async () => {
    if (!await confirmBox(closeLabel + '?', 'Other students will see the new status.', closeLabel)) return;
    try { await api(group + '/close', { id: p.id }); toast(closedMsg); reload(); } catch (e) { showError(e, $('#err')); }
  };
  if ($('#del')) $('#del').onclick = async () => {
    if (!await confirmBox('Delete this post?', 'This cannot be undone.', 'Delete', true)) return;
    try { await api(group + '/delete', { id: p.id }); toast('Post deleted.'); location.hash = '#/' + group; } catch (e) { showError(e, $('#err')); }
  };
  if ($('#edit')) $('#edit').onclick = () => modal(`<h2>Edit post</h2><form id="ef"><div class="field"><label>Title</label><input name="title" value="${esc(p.title)}"></div>
      <div class="field"><label>Description</label><textarea name="description">${esc(p.description)}</textarea></div>
      ${group === 'market' ? `<div class="field"><label>Price (RM)</label><input name="price" value="${p.price}"></div>` : ''}<div id="eerr"></div>
      <div class="actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">Save</button></div></form>`, (m, close) => {
    $('#ef', m).onsubmit = async e => {
      e.preventDefault();
      try { await api(group + '/edit', { id: p.id, ...formObj(e.target) }); close(); toast('Saved.'); reload(); } catch (err) { showError(err, $('#eerr', m)); }
    };
  });
}
function photoField() {
  return `<div class="field full"><label>Photo (optional)</label><input type="file" name="photoFile" accept="image/png,image/jpeg" id="photo"><span class="hint">JPG or PNG · up to 5 MB</span><img id="prev" class="hidden" style="max-width:220px;border-radius:10px;margin-top:8px"></div>`;
}
function hookPhotoPreview() { $('#photo').onchange = async () => { const url = await readPhoto($('#photo')); $('#prev').src = url; $('#prev').classList.toggle('hidden', !url); }; }
async function pageReportItem() {
  main().innerHTML = `${head('', 'Help something find its way home.', '', '<a class="btn" href="#/lost">← Back to lost &amp; found</a>')}
  <form class="card" id="f"><div class="form-grid">
    <div class="field"><label>Item title</label><input name="title" required></div>
    <div class="field"><label>Report type</label><select name="kind"><option value="FOUND">I found an item</option><option value="LOST">I lost an item</option></select></div>
    <div class="field"><label>Category</label><select name="category">${['Electronics', 'Card', 'Bottle', 'Book', 'Clothing', 'Keys', 'Other'].map(c => `<option>${c}</option>`).join('')}</select></div>
    <div class="field"><label>Date lost / found</label><input type="date" name="dateFound" value="${todayIso()}"></div>
    <div class="field full"><label>Location</label><input name="location" placeholder="Main library · Level 2" required></div>
    <div class="field full"><label>Description</label><textarea name="description"></textarea></div>${photoField()}</div>
    <p class="small muted">Your account email is used for contact.</p><div id="err"></div><div class="row"><button class="btn primary">Post report →</button><a class="btn" href="#/lost">Cancel</a></div></form>`;
  hookPhotoPreview();
  $('#f').onsubmit = async e => {
    e.preventDefault();
    try { const d = formObj(e.target); d.photo = await readPhoto($('#photo')); const j = await api('lost/create', d); toast('Report published.'); location.hash = '#/lost/' + j.id; }
    catch (err) { showError(err, $('#err')); }
  };
}

/* ================= secondhand market ================= */
const MARKET_CATS = ['Books', 'Electronics', 'Room essentials', 'Clothing', 'Other'];
async function pageMarket() {
  main().innerHTML = `${head('', 'Good finds. New beginnings.', 'Give useful things a second life, right here on campus.', '<a class="btn primary" href="#/market/sell">+ Sell an item</a>')}
  <div class="card"><div class="form-grid" style="grid-template-columns:2fr 1fr 1fr auto;align-items:end">
    <div class="field"><label>Search the market</label><input id="q" placeholder="Search books, electronics, and more…"></div>
    <div class="field"><label>Category</label><select id="cat"><option>All</option>${MARKET_CATS.map(c => `<option>${c}</option>`).join('')}</select></div>
    <div class="field"><label>Max price (RM)</label><input id="max" type="number" min="0" placeholder="Any price"></div>
    <div class="field"><button class="btn primary" id="go">Search</button></div></div>
    <div class="chips"><button class="chip active" data-m="false">All items</button><button class="chip" data-m="true">My listings</button></div></div>
  <div class="section-title"><h2>Fresh on the market</h2><span class="muted small">Cheapest first · Meet locally · Pay safely</span></div><div id="list" class="grid three"></div>`;
  let mine = 'false';
  const load = async () => {
    try {
      const j = await api(`market/list?q=${encodeURIComponent($('#q').value)}&category=${encodeURIComponent($('#cat').value)}&maxPrice=${$('#max').value}&mine=${mine}`);
      $('#list').innerHTML = j.posts.map(p => `<div class="card item-card">${photoBox(p)}<div class="row between"><span class="eyebrow" style="margin:0">${esc(p.category)}</span>${badge(p.status)}</div>
        <h3>${esc(p.title)}</h3><div class="price">${money(p.price)}</div><span class="small muted">${esc(p.condition)} · ${esc(p.pickupLocation)}</span><a href="#/market/${p.id}">View item →</a></div>`).join('') || '<div class="empty card">No items match your search.</div>';
    } catch (e) { showError(e, $('#list')); }
  };
  $$('.chips .chip').forEach(c => c.onclick = () => { $$('.chips .chip').forEach(x => x.classList.remove('active')); c.classList.add('active'); mine = c.dataset.m; load(); });
  $('#go').onclick = load; pageSearch = q => { $('#q').value = q; load(); };
  load();
}
async function pageMarketItem(id) {
  const p = (await api('market/detail?id=' + encodeURIComponent(id))).post;
  main().innerHTML = `<a class="btn small" href="#/market">← Back to market</a>
  <div class="grid two" style="margin-top:20px">${photoBox(p)}<div class="card"><div class="eyebrow">${p.status} · ${esc(p.category)}</div><h1>${esc(p.title)}</h1>
    <div class="price">${money(p.price)}</div><p class="muted">${esc(p.condition)} · Posted ${fmtDate(p.createdDate)}</p>
    <div class="small muted" style="margin-top:10px">ABOUT THIS ITEM</div><p>${esc(p.description || '—')}</p><div class="small muted">PICKUP</div><p>${esc(p.pickupLocation)} · Meet in person</p>
    <p class="small muted">Sold by ${esc(p.ownerName)}</p><div id="err"></div>
    <div class="row">${p.mine ? `<button class="btn" id="edit">Edit</button>${p.open ? '<button class="btn primary" id="close">Mark as sold</button>' : ''}<button class="btn danger" id="del">Delete</button>` : '<button class="btn primary" id="contact">Contact seller →</button>'}</div>
    <p class="small muted" style="margin-top:12px">No payment is taken through Campusly. Good deals should feel safe.</p></div></div>`;
  postOwnerActions(p, 'market', 'Mark as sold', 'Item marked as sold.');
}
async function pageSell() {
  main().innerHTML = `${head('', 'Make space. Pass it on.', '', '<a class="btn" href="#/market">← Back to market</a>')}
  <form class="card" id="f"><div class="form-grid">
    <div class="field"><label>Item name</label><input name="title" required></div>
    <div class="field"><label>Category</label><select name="category">${MARKET_CATS.map(c => `<option>${c}</option>`).join('')}</select></div>
    <div class="field"><label>Price (RM)</label><input name="price" type="number" step="0.01" min="0" required></div>
    <div class="field"><label>Condition</label><select name="condition"><option>New</option><option>Like new</option><option>Good</option><option>Fair</option></select></div>
    <div class="field full"><label>Description</label><textarea name="description"></textarea></div>
    <div class="field full"><label>Pickup location</label><input name="pickupLocation" placeholder="Student centre · Meet in person" required></div>${photoField()}</div>
    <div id="err"></div><div class="row"><button class="btn primary">Publish listing →</button><a class="btn" href="#/market">Cancel</a></div></form>`;
  hookPhotoPreview();
  $('#f').onsubmit = async e => {
    e.preventDefault();
    try { const d = formObj(e.target); d.photo = await readPhoto($('#photo')); const j = await api('market/create', d); toast('Listing published.'); location.hash = '#/market/' + j.id; }
    catch (err) { showError(err, $('#err')); }
  };
}

/* ================= Spectrum + planner ================= */
/* ---------- Spectrum: weekly class timetable + deadlines ---------- */
const DAY_KEYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
/** "WIX1002 Lecture @ DK1 starts at 10:00 – go to class and sign attendance." */
function classReminderText(c) {
  const where = c.mode === 'ONLINE' ? ' (online)' : c.location ? ' @ ' + c.location : '';
  const now = new Date(), min = now.getHours() * 60 + now.getMinutes();
  const started = min >= toMin(c.start);
  return `${c.code} ${c.typeLabel}${where} ${started ? `is on now (until ${c.end})` : `starts at ${c.start}`} – remember to sign your attendance.`;
}
function timetableHtml(classes) {
  const H0 = 7, H1 = 23, PX = 44;
  const cols = DAY_KEYS.map((d, i) => `<div class="col" style="height:${(H1 - H0) * PX}px">${Array.from({ length: H1 - H0 }, (_, h) => `<div class="line" style="top:${h * PX}px"></div>`).join('')}
    ${classes.filter(c => c.dayIndex === i).map(c => { const s = toMin(c.start), e = toMin(c.end);
      return `<div class="ev CLASS ${c.mode}" style="top:${(s / 60 - H0) * PX}px;height:${Math.max(22, (e - s) / 60 * PX)}px"><b>${esc(c.code)} ${esc(c.typeLabel)}</b><br>${c.start}–${c.end}<br><span class="where">${c.mode === 'ONLINE' ? 'Online' : esc(c.location)}</span></div>`; }).join('')}</div>`);
  return `<div class="cal tt"><div class="head"></div>${DAYS.map(d => `<div class="head">${d}</div>`).join('')}
    <div class="times" style="height:${(H1 - H0) * PX}px">${Array.from({ length: H1 - H0 + 1 }, (_, h) => `<div style="top:${h * PX}px">${String(H0 + h).padStart(2, '0')}:00</div>`).join('')}</div>${cols.join('')}</div>`;
}
async function pageSpectrum() {
  const j = await api('spectrum/all');
  const byCourse = code => j.classes.filter(c => c.code === code);
  main().innerHTML = `${head('Your semester, in sync', 'Spectrum courses & deadlines', 'Your weekly class timetable and assignments in one place. Classes go into your Calendar automatically.', '<button class="btn" id="imp">Import from Spectrum</button><button class="btn primary" id="addk">Add class</button>')}
  ${j.reminder ? `<div class="class-reminder">${icon('bell')}<span>${esc(classReminderText(j.reminder))}</span></div>` : ''}
  <div id="err"></div>
  <div class="section-title"><h2>My weekly timetable</h2><span class="muted small">${j.classes.length} class${j.classes.length === 1 ? '' : 'es'} a week · shown in <a href="#/calendar">Calendar</a></span></div>
  ${j.classes.length ? timetableHtml(j.classes) : '<div class="card empty">No classes yet – press “Add class” and enter your timetable (course code, name, day, time, location, online/offline).</div>'}
  <div class="section-title"><h2>My courses</h2><span class="muted small">${j.courses.length} course${j.courses.length === 1 ? '' : 's'} this semester</span></div>
  ${j.courses.length ? `<div class="grid three">${j.courses.map(c => `<div class="card course-card"><div class="eyebrow" style="margin:0">${esc(c.code)}</div><h3>${esc(c.name)}</h3>
    <div class="sessions">${byCourse(c.code).map(k => `<div class="session"><span class="tag grey">${esc(k.typeLabel)}</span><span class="when">${k.day} ${k.start}–${k.end}</span>
      <span class="badge ${k.mode === 'ONLINE' ? 'OPEN' : 'FORMED'}">${k.mode === 'ONLINE' ? 'Online' : 'Offline'}</span>${k.mode === 'OFFLINE' ? `<span class="where small muted">${esc(k.location)}</span>` : ''}
      <button class="x" title="Delete this class" data-delk="${k.id}">×</button></div>`).join('') || '<p class="small muted">No class times yet.</p>'}</div>
    <div class="row between" style="margin-top:12px"><button class="link-btn" data-addk="${esc(c.code)}">+ Add class time</button><button class="link-btn" style="color:var(--red)" data-delc="${esc(c.code)}">Delete course</button></div></div>`).join('')}</div>`
    : '<div class="card empty">No courses yet – add a class or import from Spectrum.</div>'}
  <div class="section-title"><h2>Deadlines</h2><div class="row"><a class="btn" href="#/planner">${icon('spark').replace('<svg', '<svg width="16" height="16"')}Plan my week (AI)</a><button class="btn primary" id="adda">Add assignment</button></div></div>
  <div class="card" style="padding:8px 12px">${j.assignments.length ? `<table class="table"><tr><th>Assignment title</th><th>Course code</th><th>Due date</th><th>Status</th><th>Actions</th></tr>
    ${j.assignments.map(a => `<tr><td>${esc(a.title)}</td><td>${esc(a.courseCode)}</td><td>${a.dueDate}</td><td>${dueChip(a)}</td>
      <td>${a.done ? '<span class="muted small">Completed</span>' : `<button class="link-btn" data-done="${a.id}">Mark done</button>`} &nbsp; <button class="link-btn" style="color:var(--red)" data-dela="${a.id}">Delete</button></td></tr>`).join('')}</table>`
    : '<div class="empty">No deadlines yet.</div>'}</div>`;
  const act = async (path, data, msg) => { try { await api(path, data); if (msg) toast(msg); route(); } catch (e) { showError(e, $('#err')); } };
  const classForm = preset => modal(`<h2>Add class</h2><p class="small muted">One row of your weekly timetable, e.g. the Monday lecture. Add the tutorial as another class.</p><form id="kf">
      <div class="form-grid"><div class="field"><label>Course code</label><input name="code" list="codes" placeholder="WIX1002" value="${esc(preset || '')}"><datalist id="codes">${j.courses.map(c => `<option value="${esc(c.code)}">${esc(c.name)}</option>`).join('')}</datalist></div>
      <div class="field"><label>Course name <span class="muted">(new course only)</span></label><input name="name" placeholder="Fundamentals of Programming"></div>
      <div class="field"><label>Type</label><select name="type"><option value="LECTURE">Lecture</option><option value="TUTORIAL">Tutorial</option><option value="LAB">Lab</option><option value="OTHER">Other</option></select></div>
      <div class="field"><label>Day</label><select name="day">${DAY_KEYS.map((d, i) => `<option value="${d}">${DAYS[i]}</option>`).join('')}</select></div>
      <div class="field"><label>Start time</label><input type="time" name="start" value="10:00"></div><div class="field"><label>End time</label><input type="time" name="end" value="12:00"></div>
      <div class="field"><label>Mode</label><select name="mode" id="kmode"><option value="OFFLINE">Offline (on campus)</option><option value="ONLINE">Online</option></select></div>
      <div class="field" id="klocf"><label>Location</label><input name="location" placeholder="DK1, FSKTM"></div></div><div id="merr"></div>
      <div class="actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">Add class</button></div></form>`, (m, close) => {
    $('#kmode', m).onchange = e => { $('#klocf', m).querySelector('label').textContent = e.target.value === 'ONLINE' ? 'Link or platform (optional)' : 'Location'; };
    $('#kf', m).onsubmit = async e => { e.preventDefault(); try { await api('spectrum/addclass', formObj(e.target)); close(); toast('Class added – it is in your Calendar too.'); route(); } catch (err) { showError(err, $('#merr', m)); } };
  });
  $('#addk').onclick = () => classForm('');
  $$('[data-addk]').forEach(b => b.onclick = () => classForm(b.dataset.addk));
  $$('[data-delk]').forEach(b => b.onclick = async () => { if (await confirmBox('Delete this class?', 'It disappears from your timetable and Calendar.', 'Delete', true)) act('spectrum/deleteclass', { id: b.dataset.delk }, 'Class deleted.'); });
  $('#adda').onclick = () => modal(`<h2>Add assignment</h2><form id="af"><div class="field"><label>Course</label><select name="code">${j.courses.map(c => `<option value="${esc(c.code)}">${esc(c.code)} ${esc(c.name)}</option>`).join('') || '<option value="">(add a course first)</option>'}</select></div>
      <div class="field"><label>Assignment title</label><input name="title"></div><div class="field"><label>Due date</label><input name="due" type="date"></div><div id="merr"></div>
      <div class="actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">Add assignment</button></div></form>`, (m, close) => {
    $('#af', m).onsubmit = async e => { e.preventDefault(); try { await api('spectrum/addassignment', formObj(e.target)); close(); toast('Assignment added.'); route(); } catch (err) { showError(err, $('#merr', m)); } };
  });
  $('#imp').onclick = () => modal(`<h2>Import from Spectrum</h2><p class="small muted">Deadlines: in Spectrum open <b>Calendar → Import or export calendars → Export calendar</b>, choose “All courses”, download the .ics file, open it in Notepad and paste everything here.<br>
      Timetable: paste lines like <code>WIX1002|Fundamentals of Programming|Lecture|MON|10:00|12:00|DK1|OFFLINE</code>. Assignments: <code>WIX1002|Fundamentals of Programming|Lab test 2|2026-12-05</code>.</p>
      <form id="imf"><div class="field"><textarea name="text" style="min-height:200px" placeholder="BEGIN:VCALENDAR …"></textarea></div><div id="merr"></div>
      <div class="actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">Import</button></div></form>`, (m, close) => {
    $('#imf', m).onsubmit = async e => { e.preventDefault(); try { const r = await api('spectrum/import', formObj(e.target)); close(); toast(r.message); route(); } catch (err) { showError(err, $('#merr', m)); } };
  });
  $$('[data-delc]').forEach(b => b.onclick = async () => { if (await confirmBox('Delete course?', 'Its class times and assignments are deleted too.', 'Delete', true)) act('spectrum/deletecourse', { code: b.dataset.delc }, 'Course deleted.'); });
  $$('[data-done]').forEach(b => b.onclick = () => act('spectrum/done', { id: b.dataset.done }, 'Marked as done.'));
  $$('[data-dela]').forEach(b => b.onclick = async () => { if (await confirmBox('Delete assignment?', 'This cannot be undone.', 'Delete', true)) act('spectrum/deleteassignment', { id: b.dataset.dela }, 'Assignment deleted.'); });
}
async function pagePlanner() {
  main().innerHTML = `${head('AI study planner', 'Plan my week', 'Built from your unfinished Spectrum deadlines (next 14 days).', '<a class="btn" href="#/spectrum">← Spectrum courses</a>')}<div id="out"><div class="info">Planning your week…</div></div>`;
  try {
    const r = (await api('spectrum/planner')).result;
    $('#out').innerHTML = `${r.note ? `<div class="warn">${esc(r.note)}</div>` : ''}<div class="card"><div class="row between"><h2>Your 7-day plan</h2>${r.fromAI ? '<span class="badge OPEN">AI</span>' : '<span class="badge CLOSED">Made by Java</span>'}</div><pre class="out" style="margin-top:12px">${esc(r.text)}</pre></div>`;
  } catch (e) { $('#out').innerHTML = errorHtml(e); }
}

/* ================= calendar ================= */
let calWeek = null;
async function pageCalendar(userId) {
  if (!calWeek) calWeek = todayIso();
  const j = await api(`calendar/week?week=${calWeek}${userId ? '&user=' + encodeURIComponent(userId) : ''}`);
  calWeek = j.weekStart;
  const H0 = 8, H1 = 23, PX = 600 / (H1 - H0);
  const today = todayIso();
  const dayCols = DAYS.map((d, i) => {
    const date = addDays(j.weekStart, i);
    const items = j.entries.filter(e => e.date === date && e.type !== 'DEADLINE');
    const lanes = calLanes(items);   // overlapping entries sit side by side instead of on top of each other
    return `<div class="col">${Array.from({ length: H1 - H0 }, (_, h) => `<div class="line" style="top:${h * PX}px"></div>`).join('')}
      ${items.map((e, k) => { const s = toMin(e.start), en = toMin(e.end); const top = Math.max(0, (s / 60 - H0) * PX), hgt = Math.max(18, (en - s) / 60 * PX);
        const w = 100 / lanes[k].of, side = `left:calc(${lanes[k].lane * w}% + 3px);right:auto;width:calc(${w}% - 6px)`;
        return `<div class="ev ${e.type} ${j.own ? '' : 'other'}${e.overlap ? ' overlap' : ''}" style="top:${top}px;height:${hgt}px;${side}" data-id="${e.id}" data-date="${date}">${e.overlap ? '<i class="ov" aria-label="Overlap">!</i>' : ''}<b>${esc(e.title)}</b><br>${e.start}–${e.end}${e.repeat === 'WEEKLY' && j.own ? ' · weekly' : ''}${e.type === 'CLASS' && j.own ? ' · class' : ''}</div>`; }).join('')}</div>`;
  });
  // entries that overlap something this week (Java marks them); a pair A↔B is listed once
  const ovs = [];
  j.entries.filter(e => e.overlap).forEach(e => { if (!ovs.some(o => o.date === e.date && e.overlap.includes(o.title + ' ' + o.start))) ovs.push(e); });
  main().innerHTML = `${head(j.own ? 'Make room for what matters' : 'Availability', j.own ? 'My calendar' : `${j.ownerName}’s availability`, j.own ? 'Your classes, personal activities, team events and deadlines, together.' : '', j.own ? '<button class="btn" id="others">View someone’s availability</button><button class="btn primary" id="add">Add activity</button>' : '<a class="btn" href="#/calendar">← My calendar</a>')}
  ${j.own ? '' : `<div class="info">You can only see when ${esc(j.ownerName)} is busy, not what they are doing (unless they made an activity public).</div>`}
  ${j.own && ovs.length ? `<div class="overlap-box"><b><i class="ov">!</i> ${ovs.length} overlap${ovs.length === 1 ? '' : 's'} this week</b>${ovs.map(e => `<div>${DAYS[(new Date(e.date + 'T00:00:00').getDay() + 6) % 7]} ${fmtDate(e.date)} · <b>${esc(e.title)}</b> ${e.start}–${e.end} — ${esc(e.overlap.toLowerCase().startsWith('overlaps') ? e.overlap : 'Overlaps with ' + e.overlap)}</div>`).join('')}</div>` : ''}
  <div class="row between" style="margin-bottom:12px"><div class="row"><button class="btn small" id="prev">‹</button><button class="btn small" id="this">This week</button><button class="btn small" id="next">›</button>
    <b>${fmtDate(j.weekStart)} – ${fmtDate(addDays(j.weekStart, 6))}</b></div>
    <div class="legend-cal"><span>Personal activity</span><span class="c">Class</span><span class="t">Team event</span>${j.own ? '<span class="d">Assignment deadline</span><span class="o">! Overlap</span>' : ''}</div></div>
  <div class="cal"><div class="head">GMT+8</div>${DAYS.map((d, i) => `<div class="head ${addDays(j.weekStart, i) === today ? 'today' : ''}">${d}<b>${new Date(addDays(j.weekStart, i) + 'T00:00:00').getDate()}</b></div>`).join('')}
    <div class="allday small muted">All-day</div>${DAYS.map((d, i) => `<div class="allday">${j.entries.filter(e => e.type === 'DEADLINE' && e.date === addDays(j.weekStart, i)).map(e => `<div class="dl">${esc(e.title)}</div>`).join('')}</div>`).join('')}
    <div class="times">${Array.from({ length: H1 - H0 + 1 }, (_, h) => `<div style="top:${h * PX}px">${String(H0 + h).padStart(2, '0')}:00</div>`).join('')}</div>${dayCols.join('')}</div>`;
  const go = w => { calWeek = w; pageCalendar(userId); };
  $('#prev').onclick = () => go(addDays(j.weekStart, -7)); $('#next').onclick = () => go(addDays(j.weekStart, 7)); $('#this').onclick = () => go(todayIso());
  if (!j.own) return;
  $('#add').onclick = () => activityForm(null, addDays(j.weekStart, 0));
  $('#others').onclick = othersPicker;
  $$('.ev').forEach(el => el.onclick = () => {
    const e = j.entries.find(x => x.id === el.dataset.id && x.date === el.dataset.date);
    const kind = e.type === 'TEAM' ? 'Team event' : e.type === 'CLASS' ? 'Class (from your Spectrum timetable)' : 'Personal activity';
    const why = e.type === 'CLASS' ? 'Change or delete classes on the <a href="#/spectrum" data-close>Spectrum page</a>.' : 'Only the team host can edit this event.';
    modal(`<div class="eyebrow">${kind}</div><h2>${esc(e.title)}</h2><p>${fmtDate(e.date)} · ${e.start}–${e.end}${e.repeat === 'WEEKLY' || e.type === 'CLASS' ? ' · repeats weekly' : ''}</p>
      ${e.overlap ? `<div class="warn"><b>! </b>${esc(e.overlap)}</div>` : ''}
      <p class="small muted">Visibility: ${e.visibility === 'PUBLIC' ? 'Public (others see the title)' : 'Busy only (others see “Busy”)'}</p><div id="merr"></div>
      <div class="actions">${e.canEdit ? '<button class="btn danger" id="del">Delete</button><button class="btn primary" id="ed">Edit</button>' : `<span class="small muted">${why}</span><button class="btn" data-close>Close</button>`}</div>`, (m, close) => {
      if (!e.canEdit) return;
      $('#ed', m).onclick = () => { close(); activityForm(e); };
      $('#del', m).onclick = async () => { try { await api('calendar/deleteactivity', { id: e.id }); close(); toast('Deleted.'); pageCalendar(); } catch (err) { showError(err, $('#merr', m)); } };
    });
  });
}
function toMin(t) { return Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)); }
/** For one day: which lane each entry uses and how many lanes its overlap group needs (side-by-side layout). */
function calLanes(items) {
  const order = items.map((e, k) => k).sort((a, b) => toMin(items[a].start) - toMin(items[b].start));
  const out = items.map(() => ({ lane: 0, of: 1 }));
  let group = [], ends = [], groupEnd = -1;
  const close = () => { group.forEach(k => { out[k].of = ends.length; }); group = []; ends = []; };
  for (const k of order) {
    const s = toMin(items[k].start), e = toMin(items[k].end);
    if (s >= groupEnd) { close(); groupEnd = -1; }
    let lane = ends.findIndex(end => end <= s);
    if (lane < 0) { lane = ends.length; ends.push(e); } else ends[lane] = e;
    out[k].lane = lane; group.push(k); groupEnd = Math.max(groupEnd, e);
  }
  close();
  return out;
}
function activityForm(e, defDate) {
  modal(`<h2>${e ? 'Edit activity' : 'Add activity'}</h2><form id="af"><div class="field"><label>Title</label><input name="title" value="${esc(e ? e.title : '')}"></div>
    <div class="form-grid"><div class="field"><label>Date</label><input type="date" name="date" value="${e ? e.date : defDate}"></div><div></div>
    <div class="field"><label>Start time</label><input type="time" name="start" value="${e ? e.start : '18:00'}"></div><div class="field"><label>End time</label><input type="time" name="end" value="${e ? e.end : '20:00'}"></div></div>
    <div class="field"><label>Visibility</label><select name="visibility"><option value="BUSY">Busy only (others see “Busy”)</option><option value="PUBLIC" ${e && e.visibility === 'PUBLIC' ? 'selected' : ''}>Public (others see the title)</option></select></div>
    <div class="form-grid"><div class="field"><label>Repeat</label><select name="repeat"><option value="NONE">Does not repeat</option><option value="WEEKLY" ${e && e.repeat === 'WEEKLY' ? 'selected' : ''}>Every week</option></select></div>
    <div class="field"><label>Repeat until (optional)</label><input type="date" name="repeatUntil" value="${e ? e.repeatUntil : ''}"></div></div><div id="merr"></div>
    <div class="actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">Save</button></div></form>`, (m, close) => {
    $('#af', m).onsubmit = async ev => {
      ev.preventDefault();
      try {
        const r = await api(e ? 'calendar/editactivity' : 'calendar/addactivity', { ...(e ? { id: e.id } : {}), ...formObj(ev.target) }); close();
        toast(r.overlap ? `Saved – but it overlaps ${r.overlap}. Look for the ! in your calendar.` : 'Saved.'); pageCalendar();
      }
      catch (err) { showError(err, $('#merr', m)); }
    };
  });
}
async function othersPicker() {
  try {
    const list = await api('teams/list');
    const mine = list.teams.filter(t => t.mine || t.myRequest === 'ACCEPTED');
    const people = new Map();
    for (const t of mine) { const d = await api('teams/detail?id=' + t.id); d.members.forEach(m => { if (m.id !== ME.id) people.set(m.id, `${m.name} · ${t.title}`); }); }
    modal(`<h2>View someone’s availability</h2><p class="small muted">People in your teams.</p>${people.size ? [...people].map(([id, label]) => `<a class="btn block" style="margin-top:8px" href="#/calendar/${id}" data-close>${esc(label)}</a>`).join('') : '<p class="muted">Join or host a team first.</p>'}
      <div class="actions"><button class="btn" data-close>Close</button></div>`);
  } catch (e) { showError(e); }
}

/* ================= résumé (Harvard style, ported from the harvard-resume project) ================= */
// The page keeps the résumé in RS while you type. Every change is saved by Java (resume/saveresume, about 1 s after
// you stop typing); Java answers with the Résumé check. The same "view" object draws the preview and the Word file.
const RS_KINDS = [
  { kind: 'EDU', tab: 'Education', title: 'EDUCATION', add: 'Add education' },
  { kind: 'EXP', tab: 'Experience', title: 'EXPERIENCE', add: 'Add experience' },
  { kind: 'PROJ', tab: 'Projects', title: 'PROJECTS', add: 'Add project' },
  { kind: 'SKILL', tab: 'Skills', title: 'SKILLS', add: 'Add skill group' }
];
const RS_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
let RS = null, RS_TAB = 'contact', RS_TIMER = null, RS_CHECKS = [];

/** Same escaping as Java's TextUtil.escape, so one block fits on one '|' line. */
function rsEsc(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/\|/g, '\\p').replace(/\r/g, '').replace(/\n/g, '\\n'); }
function rsData() {
  const c = RS.contact;
  const lines = [['CONTACT', c.fullName, c.email, c.phone, c.location, c.linkedin, c.website]];
  RS.entries.forEach(e => lines.push([e.kind, e.a, e.b, e.c, e.d, e.start, e.end, e.bullets.filter(b => b.trim()).join('\n')]));
  return lines.map(f => f.map(rsEsc).join('|')).join('\n');
}
function rsBlank(kind) { return { kind, a: '', b: '', c: '', d: '', start: '', end: '', bullets: kind === 'SKILL' ? [] : [''] }; }

/* ---- view: what to print, in reading order (same idea as view.ts) ---- */
function rsDate(d) {
  if (!d) return '';
  if (d === 'PRESENT') return 'Present';
  if (d.startsWith('EXPECTED ')) return 'Expected ' + rsDate(d.slice(9));
  return d.length === 7 ? `${RS_MONTHS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}` : d;
}
function rsRange(s, e) { const a = rsDate(s), b = rsDate(e); return a && b ? `${a} – ${b}` : a || b; }
const rsShowUrl = u => (u || '').trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '');
const rsHref = u => { const t = (u || '').trim(); return !t ? '' : /^https?:\/\//i.test(t) ? t : 'https://' + t; };
function rsView() {
  const c = RS.contact, t = s => (s || '').trim();
  const contact = [{ text: t(c.location) }, { text: t(c.email), href: t(c.email) ? 'mailto:' + t(c.email) : '' }, { text: t(c.phone) },
    { text: rsShowUrl(c.linkedin), href: rsHref(c.linkedin) }, { text: rsShowUrl(c.website), href: rsHref(c.website) }].filter(l => l.text);
  const sections = [];
  for (const k of RS_KINDS) {
    const list = RS.entries.filter(e => e.kind === k.kind);
    if (k.kind === 'SKILL') {
      const rows = list.map(g => ({ label: t(g.a), items: t(g.b) })).filter(r => r.items);
      if (rows.length) sections.push({ kind: 'skills', title: k.title, rows });
      continue;
    }
    const entries = list.map(e => {
      const bullets = e.bullets.map(t).filter(Boolean);
      if (k.kind === 'EDU') return { heading: { left: t(e.a), right: t(e.c) }, sub: { left: t(e.b), right: rsRange(e.start, e.end) }, lines: [t(e.d) ? 'GPA: ' + t(e.d) : '', ...bullets].filter(Boolean), bullets: [] };
      if (k.kind === 'EXP') return { heading: { left: t(e.a), right: t(e.c) }, sub: { left: t(e.b), right: rsRange(e.start, e.end) }, lines: [], bullets };
      return { heading: { left: t(e.a), leftExtra: t(e.b) || undefined, right: rsDate(e.start) }, sub: t(e.c) ? { left: rsShowUrl(e.c), right: '', href: rsHref(e.c) } : undefined, lines: [], bullets };
    }).filter(v => v.heading.left || (v.sub && v.sub.left));
    if (entries.length) sections.push({ kind: 'entries', title: k.title, entries });   // empty sections are left out
  }
  return { name: t(c.fullName), contact, sections };
}
function rsPaperHtml(v) {
  const entry = e => `<div class="rs-entry"><div class="rs-row"><span><strong>${esc(e.heading.left)}</strong>${e.heading.leftExtra ? ` | <em>${esc(e.heading.leftExtra)}</em>` : ''}</span>${e.heading.right ? `<span>${esc(e.heading.right)}</span>` : ''}</div>
    ${e.sub && (e.sub.left || e.sub.right) ? `<div class="rs-row"><em>${esc(e.sub.left)}</em>${e.sub.right ? `<span>${esc(e.sub.right)}</span>` : ''}</div>` : ''}
    ${e.lines.map(l => `<p class="rs-line">${esc(l)}</p>`).join('')}${e.bullets.length ? `<ul class="rs-bullets">${e.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}</div>`;
  return `<h1 class="rs-name${v.name ? '' : ' rs-empty'}">${esc(v.name || 'Your Name')}</h1>
    <p class="rs-contact">${v.contact.length ? v.contact.map(c => esc(c.text)).join(' | ') : '<span class="rs-empty">City, Country | email | phone | linkedin.com/in/you</span>'}</p>
    ${v.sections.map(s => `<section class="rs-section"><h2 class="rs-heading">${s.title}</h2>${s.kind === 'skills' ? s.rows.map(r => `<p class="rs-line">${r.label ? `<strong>${esc(r.label)}: </strong>` : ''}${esc(r.items)}</p>`).join('') : s.entries.map(entry).join('')}</section>`).join('')}`;
}

/* ---- editor ---- */
function rsField(label, path, value, attrs = '') { return `<div class="field"><label>${label}</label><input data-p="${path}" value="${esc(value)}" ${attrs}></div>`; }
function rsEndField(i, e, allow) {   // allow: 'PRESENT' (jobs) or 'EXPECTED' (studies)
  const mode = e.end === 'PRESENT' ? 'PRESENT' : e.end.startsWith('EXPECTED ') ? 'EXPECTED' : 'DATE';
  const month = mode === 'EXPECTED' ? e.end.slice(9) : mode === 'DATE' ? e.end : '';
  return `<div class="field"><label>End</label><div class="rs-end"><select data-endmode="${i}"><option value="DATE">Date</option><option value="${allow}" ${mode === allow ? 'selected' : ''}>${allow === 'PRESENT' ? 'Present' : 'Expected'}</option></select>
    <input type="month" data-endmonth="${i}" value="${esc(month)}" ${mode === 'PRESENT' ? 'disabled' : ''}></div></div>`;
}
function rsBullets(i, e, label) {
  return `<div class="field"><label>${label}</label><div class="rs-bl">${e.bullets.map((b, k) => `<div class="rs-b"><span class="dot">•</span><textarea rows="2" data-b="${i}.${k}" placeholder="${e.kind === 'EDU' ? 'Relevant coursework: …' : 'Built … / Led … / Designed …'}">${esc(b)}</textarea>
    ${e.kind === 'EDU' ? '' : `<button type="button" class="btn small" data-polish="${i}.${k}" title="AI rewrites this bullet with an action verb – it never adds facts">${icon('spark').replace('<svg', '<svg width="14" height="14"')}AI</button>`}
    <button type="button" class="x" data-delb="${i}.${k}" title="Remove">×</button></div>`).join('')}
    ${e.bullets.length < 8 ? `<button type="button" class="link-btn" data-addb="${i}">+ Add ${e.kind === 'EDU' ? 'line' : 'bullet'}</button>` : ''}</div></div>`;
}
function rsEntryCard(e, i, n, pos) {
  const head = `<div class="row between rs-card-head"><b>${esc(e.a || 'New entry')}</b><div class="row"><button type="button" class="btn small" data-up="${i}" ${pos === 0 ? 'disabled' : ''}>↑</button><button type="button" class="btn small" data-down="${i}" ${pos === n - 1 ? 'disabled' : ''}>↓</button><button type="button" class="btn small danger" data-dele="${i}">Remove</button></div></div>`;
  let body = '';
  if (e.kind === 'EDU') body = `<div class="form-grid">${rsField('Institution', i + '.a', e.a, 'placeholder="Universiti Malaya"')}${rsField('Location', i + '.c', e.c, 'placeholder="Kuala Lumpur, Malaysia"')}</div>
    ${rsField('Degree and major', i + '.b', e.b, 'placeholder="Bachelor of Computer Science (Software Engineering)"')}
    <div class="form-grid">${rsField('Start', i + '.start', e.start, 'type="month"')}${rsEndField(i, e, 'EXPECTED')}</div>${rsField('GPA (optional)', i + '.d', e.d, 'placeholder="3.72 / 4.00"')}${rsBullets(i, e, 'Details (coursework, awards)')}`;
  else if (e.kind === 'EXP') body = `<div class="form-grid">${rsField('Organisation', i + '.a', e.a, 'placeholder="Grab"')}${rsField('Location', i + '.c', e.c, 'placeholder="Kuala Lumpur"')}</div>
    ${rsField('Role', i + '.b', e.b, 'placeholder="Software Engineering Intern"')}<div class="form-grid">${rsField('Start', i + '.start', e.start, 'type="month"')}${rsEndField(i, e, 'PRESENT')}</div>${rsBullets(i, e, 'What you did')}`;
  else if (e.kind === 'PROJ') body = `<div class="form-grid">${rsField('Project name', i + '.a', e.a, 'placeholder="Campusly"')}${rsField('Date', i + '.start', e.start, 'type="month"')}</div>
    ${rsField('Tech stack', i + '.b', e.b, 'placeholder="Java, JavaScript, Figma"')}${rsField('Link (optional)', i + '.c', e.c, 'placeholder="github.com/you/project"')}${rsBullets(i, e, 'What it does / what you built')}`;
  else body = `<div class="form-grid">${rsField('Group name', i + '.a', e.a, 'placeholder="Languages"')}${rsField('Items (comma separated)', i + '.b', e.b, 'placeholder="Java, Python, SQL"')}</div>`;
  return `<div class="card rs-card">${head}${body}</div>`;
}
function rsEditorHtml() {
  if (RS_TAB === 'contact') {
    const c = RS.contact;
    return `<div class="card rs-card"><div class="form-grid">${rsField('Full name', 'c.fullName', c.fullName)}${rsField('Email', 'c.email', c.email, 'type="email"')}
      ${rsField('Phone', 'c.phone', c.phone, 'placeholder="+60 12-345 6789"')}${rsField('Location', 'c.location', c.location, 'placeholder="Kuala Lumpur, Malaysia"')}
      ${rsField('LinkedIn', 'c.linkedin', c.linkedin, 'placeholder="linkedin.com/in/your-name"')}${rsField('GitHub or portfolio', 'c.website', c.website, 'placeholder="github.com/your-name"')}</div></div>`;
  }
  const k = RS_KINDS.find(x => x.kind === RS_TAB);
  const idx = RS.entries.map((e, i) => e.kind === RS_TAB ? i : -1).filter(i => i >= 0);
  return idx.map((i, pos) => rsEntryCard(RS.entries[i], i, idx.length, pos)).join('') + `<button type="button" class="btn block" data-adde="${RS_TAB}">+ ${k.add}</button>`;
}
function rsChecksHtml() {
  const errs = RS_CHECKS.filter(c => c.severity === 'error').length, warns = RS_CHECKS.length - errs;
  return `<div class="row between"><b>Résumé check</b><span class="small ${errs ? '' : 'muted'}" style="${errs ? 'color:var(--red)' : ''}">${RS_CHECKS.length ? `${errs} to fix · ${warns} suggestion${warns === 1 ? '' : 's'}` : '✓ Looks good'}</span></div>
    ${RS_CHECKS.map(c => `<div class="rs-check ${c.severity}"><b>${c.severity === 'error' ? '!' : 'i'}</b><span><span class="muted small">${esc(c.where)}</span><br>${esc(c.message)}</span></div>`).join('')}`;
}

async function pageResume() {
  const j = await api('resume/getresume');
  RS_CHECKS = j.checks || [];
  RS = j.resume ? { contact: j.resume, entries: j.resume.entries.map(e => ({ ...e, bullets: e.kind === 'SKILL' ? [] : e.bullets.length ? e.bullets : [''] })) }
    : { contact: { fullName: ME.name || '', email: ME.email || '', phone: '', location: '', linkedin: '', website: '' },
        entries: [{ ...rsBlank('EDU'), a: ME.university || '', b: ME.courseYear || '' }, rsBlank('EXP'), { ...rsBlank('SKILL'), a: 'Skills', b: ME.skills || '' }] };
  main().innerHTML = `${head('Résumé builder · Harvard style', 'Your experience. A stronger first impression.', 'One clean A4 page that recruiters and ATS software can read. You write the facts; the AI only polishes wording and never invents anything.',
    '<button class="btn" id="pdf">Download PDF</button><button class="btn primary" id="docx">Download Word</button>')}
  <div class="rs-layout"><div class="rs-editor"><div class="chips" id="rstabs">${[['contact', 'Contact'], ...RS_KINDS.map(k => [k.kind, k.tab])].map(([k, l]) => `<button type="button" class="chip ${RS_TAB === k ? 'active' : ''}" data-tab="${k}">${l}</button>`).join('')}</div>
    <div id="rsed" style="margin-top:14px"></div><div id="err"></div><p class="small muted" id="rssave" style="margin-top:8px">Saved by Java to resumes.txt and resume_entries.txt while you type.</p></div>
    <div class="rs-side"><div class="rs-preview"><div class="paper" id="rspaper"></div></div><div class="card rs-checks" id="rschecks"></div></div></div>`;
  const fit = () => { const p = $('#rspaper'); if (!p) return; p.style.zoom = 1; p.style.zoom = Math.min(1, p.parentElement.clientWidth / p.offsetWidth).toFixed(3); };
  const draw = () => { $('#rspaper').innerHTML = rsPaperHtml(rsView()); fit(); };
  window.onresize = fit;   // the A4 sheet always fits the column (real size again when printed)
  const drawEditor = () => { $('#rsed').innerHTML = rsEditorHtml(); bind(); };
  const drawChecks = () => { $('#rschecks').innerHTML = rsChecksHtml(); };
  const save = () => {
    clearTimeout(RS_TIMER); $('#rssave').textContent = 'Saving…';
    RS_TIMER = setTimeout(async () => {
      try { const r = await api('resume/saveresume', { data: rsData() }); RS_CHECKS = r.checks; drawChecks(); $('#err').innerHTML = ''; if ($('#rssave')) $('#rssave').textContent = `Saved · about ${r.lines} of 58 lines on one A4 page`; }
      catch (err) { showError(err, $('#err')); if ($('#rssave')) $('#rssave').textContent = 'Not saved – see the message above.'; }
    }, 900);
  };
  const changed = (redrawEditor) => { draw(); if (redrawEditor) drawEditor(); save(); };
  const bp = s => s.split('.').map(Number);
  function bind() {
    $$('#rsed [data-p]').forEach(inp => inp.oninput = () => {
      const [i, key] = inp.dataset.p.split('.');
      if (i === 'c') RS.contact[key] = inp.value; else RS.entries[Number(i)][key] = inp.value;
      if (key === 'a') { const h = inp.closest('.rs-card')?.querySelector('.rs-card-head b'); if (h) h.textContent = inp.value || 'New entry'; }
      changed(false);
    });
    $$('#rsed [data-endmode]').forEach(sel => sel.onchange = () => {
      const i = Number(sel.dataset.endmode), month = $(`[data-endmonth="${i}"]`).value;
      RS.entries[i].end = sel.value === 'PRESENT' ? 'PRESENT' : sel.value === 'EXPECTED' ? (month ? 'EXPECTED ' + month : '') : month;
      changed(true);
    });
    $$('#rsed [data-endmonth]').forEach(inp => inp.oninput = () => {
      const i = Number(inp.dataset.endmonth), mode = $(`[data-endmode="${i}"]`).value;
      RS.entries[i].end = inp.value ? (mode === 'EXPECTED' ? 'EXPECTED ' + inp.value : inp.value) : '';
      changed(false);
    });
    $$('#rsed [data-b]').forEach(t => t.oninput = () => { const [i, k] = bp(t.dataset.b); RS.entries[i].bullets[k] = t.value.replace(/\n/g, ' '); changed(false); });
    $$('#rsed [data-addb]').forEach(b => b.onclick = () => { RS.entries[Number(b.dataset.addb)].bullets.push(''); changed(true); });
    $$('#rsed [data-delb]').forEach(b => b.onclick = () => { const [i, k] = bp(b.dataset.delb); RS.entries[i].bullets.splice(k, 1); changed(true); });
    $$('#rsed [data-adde]').forEach(b => b.onclick = () => { RS.entries.push(rsBlank(b.dataset.adde)); changed(true); });
    $$('#rsed [data-dele]').forEach(b => b.onclick = async () => { if (await confirmBox('Remove this entry?', 'It disappears from your résumé.', 'Remove', true)) { RS.entries.splice(Number(b.dataset.dele), 1); changed(true); } });
    const move = (i, dir) => {   // swap with the previous / next entry of the same kind
      const same = RS.entries.map((e, x) => e.kind === RS.entries[i].kind ? x : -1).filter(x => x >= 0), p = same.indexOf(i), o = same[p + dir];
      if (o === undefined) return; [RS.entries[i], RS.entries[o]] = [RS.entries[o], RS.entries[i]]; changed(true);
    };
    $$('#rsed [data-up]').forEach(b => b.onclick = () => move(Number(b.dataset.up), -1));
    $$('#rsed [data-down]').forEach(b => b.onclick = () => move(Number(b.dataset.down), 1));
    $$('#rsed [data-polish]').forEach(b => b.onclick = async () => {
      const [i, k] = bp(b.dataset.polish), e = RS.entries[i], text = (e.bullets[k] || '').trim();
      if (!text) { toast('Write the bullet first – the AI only rewrites what you wrote.'); return; }
      b.disabled = true; b.textContent = '…';
      try {
        const r = (await api('resume/polish', { bullet: text, context: [e.b, e.a].filter(Boolean).join(' at ') })).result;
        modal(`<h2>Polished bullet</h2><p class="small muted">Before</p><div class="rs-before">${esc(text)}</div><p class="small muted" style="margin-top:12px">After ${r.fromAI ? '(AI)' : '(Java tidy-up – AI unavailable)'}</p>
          <textarea id="pol" rows="3" style="width:100%">${esc(r.text)}</textarea>${r.note ? `<div class="warn">${esc(r.note)}</div>` : ''}<p class="small muted">Check that every fact is still true. Nothing was added.</p>
          <div class="actions"><button class="btn" data-close>Keep mine</button><button class="btn primary" id="use">Use this</button></div>`, (m, close) => {
          $('#use', m).onclick = () => { e.bullets[k] = $('#pol', m).value.replace(/\n/g, ' ').trim(); close(); changed(true); };
        });
      } catch (err) { showError(err, $('#err')); }
      finally { b.disabled = false; }
    });
  }
  $$('#rstabs [data-tab]').forEach(b => b.onclick = () => { RS_TAB = b.dataset.tab; $$('#rstabs .chip').forEach(x => x.classList.toggle('active', x === b)); drawEditor(); });
  $('#pdf').onclick = () => {   // the print stylesheet shows only the A4 paper -> "Save as PDF"
    const errs = RS_CHECKS.filter(c => c.severity === 'error');
    if (errs.length) toast(`Heads-up: ${errs.length} thing${errs.length === 1 ? '' : 's'} to fix in the Résumé check.`);
    document.body.classList.add('print-resume'); setTimeout(() => { window.print(); document.body.classList.remove('print-resume'); }, 50);
  };
  $('#docx').onclick = async () => {
    try {
      RX_MOD = RX_MOD || await import('./dist/campusly-react.js?t=' + RX_TS);
      const blob = await RX_MOD.resumeDocxBlob(rsView());
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = ((RS.contact.fullName || 'resume').trim().replace(/[^\w\- ]+/g, '').replace(/\s+/g, '_') || 'resume') + '_Resume.docx';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast('Word file downloaded.');
    } catch (err) { showError({ type: 'LoadError', message: 'Could not build the Word file: ' + err.message }, $('#err')); }
  };
  draw(); drawEditor(); drawChecks();
  if (!j.resume) save();   // first visit: save the prefilled draft so the check runs
}

/* ================= campus assistant ================= */
const CHIPS = ['Scholarships', 'Hostel', 'Exam timetable', 'My deadlines', 'Competitions', 'Find a team', 'Second-hand items'];
function chatBubble(m) { return `<div class="msg ${m.role}">${m.note ? `<span class="note">${esc(m.note)}</span>` : ''}${esc(m.text)}</div>`; }
async function loadChat(box) {
  const j = await api('assistant/history');
  box.innerHTML = j.messages.length ? j.messages.map(chatBubble).join('') : '<div class="msg AI">Hi! Ask me about campus services, competitions, teams, second-hand items or your Spectrum deadlines.</div>';
  box.scrollTop = box.scrollHeight;
}
async function sendChat(box, input) {
  const q = input.value.trim(); if (!q) return;
  input.value = ''; box.insertAdjacentHTML('beforeend', chatBubble({ role: 'USER', text: q }) + '<div class="msg AI" id="typing">…</div>'); box.scrollTop = box.scrollHeight;
  try {
    const r = await api('assistant/ask', { q });
    $('#typing', box).outerHTML = chatBubble({ role: 'AI', text: r.reply, note: r.note || (r.type ? r.type : '') });
  } catch (e) { $('#typing', box).outerHTML = `<div class="msg AI">${errorHtml(e)}</div>`; }
  box.scrollTop = box.scrollHeight;
}
async function pageAssistant() {
  main().innerHTML = `${head('Campus assistant', 'A little guidance, whenever you need it.', AI_ON ? 'Answers come only from Campusly’s own data.' : 'AI key not set – answers show the saved information directly.', '<button class="btn" id="clear">Clear history</button>')}
  <div class="grid main-side"><div class="card chat-page"><div class="chat" id="chat"></div><div class="chat-input"><input id="q" placeholder="Ask about teams, items, deadlines or campus services…" maxlength="300"><button class="btn primary" id="send">Send</button></div></div>
  <div class="card"><h3>What can I help with?</h3><div class="chips" style="margin-top:10px">${CHIPS.map(c => `<button class="chip" data-q="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <p class="small muted" style="margin-top:16px">Suggestions, not decisions. You’re in charge.</p><h3 style="margin-top:16px">A note on privacy</h3><p class="small muted">The assistant never sees emails, student IDs or other people’s deadlines.</p></div></div>`;
  const box = $('#chat'), input = $('#q');
  await loadChat(box);
  $('#send').onclick = () => sendChat(box, input); input.onkeydown = e => { if (e.key === 'Enter') sendChat(box, input); };
  $$('[data-q]').forEach(c => c.onclick = () => { input.value = c.dataset.q === 'My deadlines' ? 'What are my upcoming deadlines?' : c.dataset.q === 'Find a team' ? 'Recommend a team for me' : c.dataset.q === 'Second-hand items' ? 'What second-hand items are for sale?' : c.dataset.q === 'Competitions' ? 'Any upcoming competitions?' : `Tell me about ${c.dataset.q.toLowerCase()}`; sendChat(box, input); });
  $('#clear').onclick = async () => { if (await confirmBox('Clear chat history?', 'Your saved conversation will be deleted.', 'Clear', true)) { await api('assistant/clear', {}); loadChat(box); } };
}
function toggleChatPopup() {
  const old = $('.chatpop'); if (old) { old.remove(); return; }
  const p = document.createElement('div'); p.className = 'chatpop';
  p.innerHTML = `<header><b>${icon('spark').replace('<svg', '<svg width="16" height="16" style="vertical-align:-3px;color:var(--purple)"')} Campus AI</b><div class="row"><a class="small" href="#/assistant" id="full">Open full page</a><button class="link-btn" id="x">✕</button></div></header>
    <div class="chat"></div><div class="chat-input"><input placeholder="Ask a question…" maxlength="300"><button class="btn primary small">Send</button></div>`;
  document.body.appendChild(p);
  const box = $('.chat', p), input = $('input', p);
  loadChat(box).catch(e => { box.innerHTML = errorHtml(e); });
  $('#x', p).onclick = () => p.remove(); $('#full', p).onclick = () => p.remove();
  $('button.primary', p).onclick = () => sendChat(box, input); input.onkeydown = e => { if (e.key === 'Enter') sendChat(box, input); };
  input.focus();
}

/* ================= profile & settings ================= */
async function pageProfile() {
  await loadMe();
  const u = ME;
  main().innerHTML = `${head('', u.profileComplete ? 'Profile & settings' : 'Complete your profile', u.profileComplete ? 'Your student profile' : 'Add your name, student ID, skills and availability to host or join a team.')}
  <div class="card" style="margin-bottom:20px"><div class="row between"><b>Profile ${u.profilePercent}% complete</b><span class="small muted">${esc(u.email)}</span></div><div class="progress"><div style="width:${u.profilePercent}%"></div></div></div>
  <div class="grid main-side"><form class="card" id="f"><div class="form-grid">
    <div class="field"><label>Full name</label><input name="name" value="${esc(u.name)}"></div>
    <div class="field"><label>Student ID · private</label><input name="studentId" value="${esc(u.studentId)}" placeholder="24001234"></div>
    <div class="field"><label>University</label><input name="university" value="${esc(u.university || 'Universiti Malaya')}"></div>
    <div class="field"><label>Faculty</label><input name="faculty" value="${esc(u.faculty)}"></div>
    <div class="field"><label>Course / year</label><input name="courseYear" value="${esc(u.courseYear)}" placeholder="Computer Science · Year 2"></div>
    <div class="field"><label>Availability (what teammates can see)</label><input name="availability" value="${esc(u.availability)}" placeholder="Weekday evenings"></div>
    <div class="field full"><label>Skills (comma separated)</label><input name="skills" value="${esc(u.skills)}" placeholder="UI/UX design, Figma, React"></div>
    <div class="field full"><label>Experience</label><textarea name="experience">${esc(u.experience)}</textarea></div>
    <div class="field full"><label>Honours &amp; awards</label><textarea name="honours">${esc(u.honours)}</textarea></div></div>
    <div id="err"></div><div class="row"><button class="btn primary">Save profile →</button><a class="btn" href="#/resume">Build my résumé</a></div></form>
    <div><form class="card" id="pw"><h3>Change password</h3><div class="field"><label>Current password</label><input type="password" name="current"></div>
      <div class="field"><label>New password</label><input type="password" name="new"></div><div id="perr"></div><button class="btn">Change password</button></form>
      <div class="card"><h3>Make yourself comfortable</h3><p class="small muted">Your student ID is never shown to other students. Your email is only shown to people in your teams.</p><button class="btn danger" id="lo">Log out</button></div></div></div>`;
  $('#f').onsubmit = async e => {
    e.preventDefault();
    try { await api('profile/save', formObj(e.target)); await loadMe(); toast('Profile saved.'); route(); } catch (err) { showError(err, $('#err')); }
  };
  $('#pw').onsubmit = async e => {
    e.preventDefault();
    try { await api('profile/password', formObj(e.target)); e.target.reset(); toast('Password changed.'); $('#perr').innerHTML = ''; } catch (err) { showError(err, $('#perr')); }
  };
  $('#lo').onclick = logout;
}

/* ================= admin ================= */
async function adminOverview() {
  const d = await api('admin/overview');
  const stat = (n, l) => `<div class="card"><div class="price">${n}</div><span class="muted">${l}</span></div>`;
  main().innerHTML = `${head('Admin', 'Overview', 'Everything happening on Campusly.', '<a class="btn primary" href="#/admin/report">Generate report</a>')}
  <div class="grid three">${stat(d.students, 'Students')}${stat(d.openTeams, 'Open teams')}${stat(d.lostOpen, 'Lost & found not returned')}${stat(d.forSale, 'Items for sale')}${stat(d.pendingRequests, 'Pending join requests')}
    ${stat(d.classes, 'Weekly classes in timetables')}${stat(d.unverified, 'Unverified competitions')}${stat(d.aiToday + ' / ' + d.aiTotal, 'AI replies today / total')}</div>`;
}
async function adminPosts() {
  let type = 'ALL';
  main().innerHTML = `${head('Admin', 'Posts', 'View and delete any post.')}<div class="chips" id="types">${['ALL', 'TEAM', 'LOST', 'FOUND', 'SALE'].map(t => `<button class="chip ${t === 'ALL' ? 'active' : ''}" data-t="${t}">${t === 'ALL' ? 'All' : t.charAt(0) + t.slice(1).toLowerCase()}</button>`).join('')}</div><div id="err"></div><div class="card" style="margin-top:16px;padding:8px 12px" id="list"></div>`;
  const load = async (q = '') => {
    const j = await api(`admin/posts?type=${type}&q=${encodeURIComponent(q)}`);
    $('#list').innerHTML = `<table class="table"><tr><th>ID</th><th>Type</th><th>Title</th><th>Posted by</th><th>Date</th><th>Status</th><th></th></tr>${j.posts.map(p => `<tr><td>${p.id}</td><td>${badge(p.type)}</td><td>${esc(p.title)}</td><td>${esc(p.ownerName)}</td><td>${p.createdDate}</td><td>${badge(p.status)}</td><td><button class="btn small danger" data-del="${p.id}" data-title="${esc(p.title)}">Delete</button></td></tr>`).join('')}</table>`;
    $$('[data-del]').forEach(b => b.onclick = async () => {
      if (!await confirmBox(`Delete post ${b.dataset.del} “${b.dataset.title}”?`, 'This cannot be undone.', 'Delete', true)) return;
      try { await api('admin/deletepost', { id: b.dataset.del }); toast('Post deleted.'); load(); } catch (e) { showError(e, $('#err')); }
    });
  };
  $$('#types .chip').forEach(c => c.onclick = () => { $$('#types .chip').forEach(x => x.classList.remove('active')); c.classList.add('active'); type = c.dataset.t; load(); });
  pageSearch = q => load(q);
  load();
}
async function adminUsers() {
  const j = await api('admin/users');
  main().innerHTML = `${head('Admin', 'Users', 'All accounts. Locked accounts can be unlocked here.')}<div id="err"></div><div class="card" style="padding:8px 12px"><table class="table"><tr><th>User ID</th><th>Student ID</th><th>Name</th><th>Email</th><th>Role</th><th>Faculty</th><th>Status</th><th></th></tr>
    ${j.users.map(u => `<tr><td>${u.id}</td><td>${esc(u.studentId || '—')}</td><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${u.role}</td><td>${esc(u.faculty || '—')}</td>
      <td>${u.locked ? '<span class="badge" style="background:var(--red-bg);color:var(--red)">Locked</span> <button class="btn small" data-un="' + u.id + '">Unlock</button>' : badge('FORMED', 'Active')}</td>
      <td>${u.role === 'ADMIN' ? '<button class="btn small" disabled title="The Admin account cannot be deleted.">Delete</button>' : `<button class="btn small danger" data-del="${u.id}">Delete</button>`}</td></tr>`).join('')}</table></div>`;
  $$('[data-un]').forEach(b => b.onclick = async () => { try { await api('admin/unlock', { id: b.dataset.un }); toast('Unlocked.'); route(); } catch (e) { showError(e, $('#err')); } });
  $$('[data-del]').forEach(b => b.onclick = async () => {
    if (!await confirmBox(`Delete user ${b.dataset.del}?`, 'Only the account is deleted; their posts stay.', 'Delete', true)) return;
    try { await api('admin/deleteuser', { id: b.dataset.del }); toast('User deleted.'); route(); } catch (e) { showError(e, $('#err')); }
  });
}
async function adminFaq() {
  const j = await api('admin/faq');
  main().innerHTML = `${head('Admin', 'Campus FAQ', 'The campus assistant answers only from these entries.', '<button class="btn primary" id="add">Add entry</button>')}<div id="err"></div>
  <div class="stack">${j.entries.map((e, i) => `<div class="card"><div class="row between"><div>${tags(e.keywords)}${e.sample ? '<span class="badge applicant">Sample – replace with official UM text</span>' : ''}</div><button class="btn small danger" data-del="${i + 1}">Delete</button></div><p style="margin-top:8px">${esc(e.answer)}</p></div>`).join('')}</div>`;
  $('#add').onclick = () => modal(`<h2>Add FAQ entry</h2><form id="ff"><div class="field"><label>Keywords (comma separated)</label><input name="keywords" placeholder="scholarship, biasiswa"></div>
      <div class="field"><label>Answer (copied from an official UM page)</label><textarea name="answer"></textarea></div><div id="merr"></div><div class="actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">Add entry</button></div></form>`, (m, close) => {
    $('#ff', m).onsubmit = async e => { e.preventDefault(); try { await api('admin/addfaq', formObj(e.target)); close(); toast('Entry added.'); route(); } catch (err) { showError(err, $('#merr', m)); } };
  });
  $$('[data-del]').forEach(b => b.onclick = async () => { if (await confirmBox('Delete this entry?', 'The assistant will no longer use it.', 'Delete', true)) { try { await api('admin/deletefaq', { number: b.dataset.del }); route(); } catch (e) { showError(e, $('#err')); } } });
}
async function adminCompetitions() {
  const j = await api('admin/events');
  let filter = 'ALL';
  const render = () => {
    const list = j.events.filter(e => filter === 'ALL' || (filter === 'VERIFIED') === e.verified);
    $('#list').innerHTML = `<table class="table"><tr><th>Name</th><th>Date</th><th>Organiser</th><th>Added by</th><th>Status</th><th></th></tr>${list.map(e => `<tr style="${e.past ? 'opacity:.5' : ''}"><td>${esc(e.name)} ${e.past ? '<span class="tag grey">Past</span>' : ''}</td><td>${e.date}</td><td>${esc(e.organiser)}</td><td>${esc(e.createdBy)}</td>
      <td>${e.verified ? badge('VERIFIED', 'Verified') : badge('UNVERIFIED', 'Unverified')}</td><td class="row">${e.verified ? '' : `<button class="btn small primary" data-v="${e.id}">Verify</button>`}<button class="btn small" data-e="${e.id}">Edit</button><button class="btn small danger" data-d="${e.id}">Delete</button></td></tr>`).join('')}</table>`;
    $$('[data-v]').forEach(b => b.onclick = () => act('admin/verifyevent', { id: b.dataset.v }));
    $$('[data-d]').forEach(b => b.onclick = async () => { if (await confirmBox('Delete competition?', 'Teams linked to it keep their posts.', 'Delete', true)) act('admin/deleteevent', { id: b.dataset.d }); });
    $$('[data-e]').forEach(b => b.onclick = () => { const e = j.events.find(x => x.id === b.dataset.e); modal(`<h2>Edit competition</h2><form id="ef"><div class="field"><label>Name</label><input name="name" value="${esc(e.name)}"></div>
      <div class="form-grid"><div class="field"><label>Date</label><input type="date" name="date" value="${e.date}"></div><div class="field"><label>Organiser</label><input name="organiser" value="${esc(e.organiser)}"></div></div>
      <div class="field"><label>Link</label><input name="link" value="${esc(e.link)}"></div><div class="field"><label>Details</label><textarea name="details">${esc(e.details)}</textarea></div><div id="merr"></div>
      <div class="actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">Save</button></div></form>`, (m, close) => {
      $('#ef', m).onsubmit = async ev => { ev.preventDefault(); try { await api('admin/editevent', { id: e.id, ...formObj(ev.target) }); close(); toast('Saved.'); route(); } catch (err) { showError(err, $('#merr', m)); } };
    }); });
  };
  const act = async (p, d) => { try { await api(p, d); toast('Done.'); route(); } catch (e) { showError(e, $('#err')); } };
  main().innerHTML = `${head('Admin', 'Competitions', 'Students add competitions when they host a team. Verify the real ones.')}<div class="chips">${['ALL', 'UNVERIFIED', 'VERIFIED'].map(f => `<button class="chip ${f === 'ALL' ? 'active' : ''}" data-f="${f}">${f.charAt(0) + f.slice(1).toLowerCase()}</button>`).join('')}</div>
    <div id="err"></div><div class="card" style="margin-top:16px;padding:8px 12px" id="list"></div>`;
  $$('[data-f]').forEach(c => c.onclick = () => { $$('[data-f]').forEach(x => x.classList.remove('active')); c.classList.add('active'); filter = c.dataset.f; render(); });
  render();
}
async function adminReport() {
  main().innerHTML = `${head('Admin', 'Report', 'Java counts everything and saves the report to data/report.txt.')}<div id="out"><div class="info">Generating…</div></div>`;
  try {
    const j = await api('admin/report', {});
    $('#out').innerHTML = `<div class="success">Report saved to data/report.txt</div><div class="card"><pre class="out">${esc(j.report)}</pre><div class="row" style="margin-top:12px"><a class="btn" download="report.txt" href="data:text/plain;charset=utf-8,${encodeURIComponent(j.report)}">Download</a></div></div>`;
  } catch (e) { $('#out').innerHTML = errorHtml(e); }
}
async function adminAiLog() {
  const j = await api('admin/ailog');
  main().innerHTML = `${head('Admin', 'AI log', 'Every AI reply shown to a user (data/ai_log.txt).')}<div class="card" style="padding:8px 12px">${j.lines.length ? `<table class="table"><tr><th>Time</th><th>User</th><th>Feature</th><th>Reply</th></tr>
    ${j.lines.map(l => { const f = l.split(' | '); return `<tr><td class="small">${esc(f[0])}</td><td>${esc(f[1])}</td><td><span class="tag">${esc(f[2])}</span></td><td class="small">${esc(f.slice(3).join(' | '))}</td></tr>`; }).join('')}</table>` : '<div class="empty">The AI log is empty. AI replies appear here after a key is set in config.txt.</div>'}</div>`;
}

/* ================= start ================= */
route();
