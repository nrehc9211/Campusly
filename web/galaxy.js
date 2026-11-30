/*
 * Campusly galaxy engine (plain JavaScript, canvas 2D, no libraries).
 * Draws the full-screen starfield behind every page and, on the hub page, the seven celestial
 * portals, the central explorer, the 1st-person holographic hand and the cosmic tether beam.
 * It only draws and reports hover / enter events; app.js decides what the portals open.
 */
'use strict';

/* ---------- the seven portals (one per Campusly feature) ---------- */
const DESTINATIONS = [
  {
    id: 'teammates', route: '#/teams', navKey: 'teams', n: '01',
    code: 'UNIVERSE-01 // TEAMMATE FINDER', name: 'Constellation Hall', feature: 'Teammate finder',
    summary: 'Cluster of student stars linked by live light threads to form hackathon & project squads.',
    accent: '#00F0FF', rx: -0.19, ry: -0.17, elevation: 0, iconType: 'constellation', telemetry: 'SCANNING…'
  },
  {
    id: 'lostfound', route: '#/lost', navKey: 'lost', n: '02',
    code: 'UNIVERSE-02 // LOST & FOUND', name: 'The Echo Drift', feature: 'Lost & found',
    summary: 'Drifting zero-gravity debris stream of glowing item silhouettes & alert comets.',
    accent: '#FFB800', rx: 0.33, ry: -0.04, elevation: -8, iconType: 'comets', telemetry: 'SCANNING…'
  },
  {
    id: 'marketplace', route: '#/market', navKey: 'market', n: '03',
    code: 'UNIVERSE-03 // PASS IT ON', name: 'The Merchant Black Hole', feature: 'Secondhand market',
    summary: 'Dark singularity ringed by an accretion disc of textbooks, tech & dorm gear.',
    accent: '#FF5500', rx: 0.32, ry: 0.19, elevation: 6, iconType: 'blackhole', telemetry: 'SCANNING…'
  },
  {
    id: 'semester', route: '#/spectrum', navKey: 'spectrum', n: '04',
    code: 'UNIVERSE-04 // YOUR SEMESTER', name: 'The Orbit System', feature: 'Spectrum courses & deadlines',
    summary: 'Miniature solar system where planetary brightness reflects real-time attendance vitality.',
    accent: '#6366F1', rx: -0.28, ry: 0.22, elevation: 0, iconType: 'solarsystem', telemetry: 'SCANNING…'
  },
  {
    id: 'calendar', route: '#/calendar', navKey: 'calendar', n: 'NAV',
    code: 'NAVIGATION // CHRONO-CRAFT', name: 'Calendar Starship', feature: 'Calendar',
    summary: 'Command vessel parked beside the core to chart weekly warp-jump timetables.',
    accent: '#E2E8F0', rx: -0.11, ry: 0.13, elevation: 0, iconType: 'spaceship', telemetry: 'SCANNING…'
  },
  {
    id: 'resume', route: '#/resume', navKey: 'resume', n: '05',
    code: 'UNIVERSE-05 // RÉSUMÉ GENERATOR', name: 'Career City', feature: 'Résumé builder',
    summary: 'Planetary skyline whose illuminated districts expand as your achievements compile.',
    accent: '#10B981', rx: 0.13, ry: 0.29, elevation: -6, iconType: 'cityplanet', telemetry: 'SCANNING…'
  },
  {
    id: 'ai', route: '#/assistant', navKey: 'assistant', n: '06',
    code: 'UNIVERSE-06 // ASK CAMPUS AI', name: 'The Oracle', feature: 'Campus assistant',
    summary: 'Colossal deity-like eye-nebula hovering above the galactic plane; brightest core entity.',
    accent: '#E0AAFF', rx: 0.0, ry: -0.35, elevation: -28, iconType: 'eyenebula', telemetry: 'SCANNING…'
  }
];

const Galaxy = (() => {
  const canvas = document.getElementById('sky');
  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const S = {
    mode: 'ambient',            // 'ambient' (starfield only) | 'hub' (portals + explorer + tether)
    pov: '3rd',                 // '3rd' | '1st'
    hoveredId: null, selectedId: null,
    accent: '#00F0FF',
    mouse: { x: window.innerWidth * 0.62, y: window.innerHeight * 0.45 },
    tip: { x: 0, y: 0 }
  };
  let W = 0, H = 0, DPR = 1, time = 0, hits = [];
  const alerts = {};              // portal id -> number of red meteors that circle it
  let listeners = [], enterCb = null, target = null, burstTimer = null;

  /* ---------- scene data ---------- */
  const tints = ['#FFFFFF', '#00F0FF', '#E0AAFF', '#FFB800', '#818CF8'];
  const spiralStars = Array.from({ length: 1600 }, (_, i) => {
    const arm = i % 3, d = Math.pow(Math.random(), 0.72);
    return {
      radius: 32 + d * 410,
      angle: (arm * Math.PI * 2) / 3 + d * 3.8 + (Math.random() - 0.5) * 0.55,
      size: Math.random() * 1.85 + 0.4, alpha: Math.random() * 0.65 + 0.18,
      color: i % 5 === 0 ? tints[i % tints.length] : '#FFFFFF'
    };
  });
  const bgStars = Array.from({ length: 420 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.2 + 0.25, phase: Math.random() * Math.PI * 2 }));
  const streamParticles = Array.from({ length: 28 }, (_, i) => ({ offset: i / 28, speed: 0.008 + (i % 4) * 0.0025, spread: ((i % 5) - 2) * 3.5, size: 1.5 + (i % 3) * 0.8 }));

  const byId = id => DESTINATIONS.find(d => d.id === id) || null;
  const activeId = () => S.hoveredId || S.selectedId;

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  /* ---------- 1st-person hand overlay (DOM + SVG) ---------- */
  const layer = document.createElement('div');
  layer.id = 'hand-layer'; layer.hidden = true;
  layer.innerHTML = '<div class="reticle"><div class="ring"><i></i></div><div class="burst"><b></b><b class="w"></b></div></div><svg id="hand" viewBox="0 0 400 400" fill="none" aria-hidden="true"></svg>';
  document.body.appendChild(layer);
  const reticle = layer.querySelector('.reticle'), ring = layer.querySelector('.ring'), burst = layer.querySelector('.burst'), handSvg = layer.querySelector('#hand');
  let handKey = '';

  function handMarkup(accent, active, locked) {
    return `<defs><linearGradient id="cyberHandGrad" x1="130" y1="55" x2="360" y2="395" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.9"/><stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.24"/><stop offset="100%" stop-color="#050510" stop-opacity="0"/></linearGradient></defs>
      <path d="M276 400 L214 244 L296 218 L386 400 Z" fill="url(#cyberHandGrad)" stroke="${accent}" stroke-width="1.2"/>
      <ellipse cx="256" cy="236" rx="44" ry="10" transform="rotate(-17 256 236)" stroke="${accent}" stroke-width="1.3" stroke-dasharray="4 3"/>
      <path d="M214 244 L182 182 L212 152 L272 162 L296 218 Z" fill="url(#cyberHandGrad)" stroke="${accent}" stroke-width="1.2"/>
      <path d="${active ? 'M192 170 L130 62 L148 54 L212 155 Z' : 'M192 170 L156 100 L174 93 L212 155 Z'}" fill="url(#cyberHandGrad)" stroke="#FFFFFF" stroke-width="1.6"/>
      <circle cx="${active ? 138 : 164}" cy="${active ? 58 : 96}" r="${active ? (locked ? 9 : 6.5) : 3.5}" fill="${active ? accent : '#FFFFFF'}"/>
      ${active ? `<circle cx="138" cy="58" r="${locked ? 16 : 12}" stroke="#FFFFFF" stroke-width="1" stroke-dasharray="3 3"/>` : ''}
      <path d="M214 154 L198 112 L216 108 L234 156 Z" fill="url(#cyberHandGrad)" stroke="rgba(255,255,255,0.45)" stroke-width="1"/>
      <path d="M236 157 L226 122 L244 119 L255 160 Z" fill="url(#cyberHandGrad)" stroke="rgba(255,255,255,0.38)" stroke-width="1"/>
      <path d="M258 161 L252 134 L268 132 L274 166 Z" fill="url(#cyberHandGrad)" stroke="rgba(255,255,255,0.32)" stroke-width="1"/>
      <path d="M185 198 L146 175 L155 160 L195 178 Z" fill="url(#cyberHandGrad)" stroke="rgba(255,255,255,0.48)" stroke-width="1"/>`;
  }
  function syncHand() {
    const show = S.mode === 'hub' && S.pov === '1st';
    layer.hidden = !show;
    document.body.classList.toggle('pov-first', show);
    if (!show) return;
    const a = byId(activeId());
    const accent = a ? a.accent : '#00F0FF', locked = !!byId(S.selectedId);
    const key = accent + (a ? 1 : 0) + locked;
    if (key !== handKey) { handKey = key; handSvg.innerHTML = handMarkup(accent, !!a, locked); }
    ring.classList.toggle('on', !!a);
    ring.style.setProperty('--c', accent);
    moveHand();
  }
  function moveHand() {
    reticle.style.left = S.mouse.x + 'px'; reticle.style.top = S.mouse.y + 'px';
    const dx = S.mouse.x - W * 0.5, dy = S.mouse.y - H * 0.5;
    handSvg.style.transform = `translate(${dx * 0.15}px, ${dy * 0.11}px) rotate(${dx * -0.014}deg)`;
  }

  /* ---------- state changes ---------- */
  function emit() { listeners.forEach(fn => fn(S)); syncHand(); }
  function set(patch) {
    let changed = false;
    for (const k in patch) if (S[k] !== patch[k]) { S[k] = patch[k]; changed = true; }
    if (changed) emit();
  }
  function select(id) {
    set({ selectedId: id });
    const n = byId(id);
    if (n) {
      burst.style.setProperty('--c', n.accent); burst.classList.remove('on'); void burst.offsetWidth; burst.classList.add('on');
      clearTimeout(burstTimer); burstTimer = setTimeout(() => burst.classList.remove('on'), 600);
    }
  }
  function enter(id) { const n = byId(id); if (n && enterCb) enterCb(n); }

  /* ---------- pointer / keyboard on the hub ---------- */
  function hitAt(x, y) { return hits.find(n => Math.hypot(x - n.x, y - n.y) <= n.hitRadius) || null; }
  const inUi = e => e.target.closest && e.target.closest('.hub-ui');
  function onMove(e) {
    if (inUi(e)) return;
    S.mouse = { x: e.clientX, y: e.clientY };
    const h = hitAt(e.clientX, e.clientY);
    document.body.classList.toggle('hub-hover', !!h);
    if (S.pov === '1st') moveHand();
    set({ hoveredId: h ? h.id : null });
  }
  function onClick(e) {
    if (inUi(e)) return;
    S.mouse = { x: e.clientX, y: e.clientY };
    const h = hitAt(e.clientX, e.clientY);
    if (h) enter(h.id);                       // one click opens the portal
  }
  function onKey(e) {
    if (e.key === 'Enter' && S.hoveredId && !/INPUT|TEXTAREA|SELECT|BUTTON|A/.test(document.activeElement.tagName)) enter(S.hoveredId);
  }
  function attach(el) {
    detach(); target = el;
    el.addEventListener('mousemove', onMove); el.addEventListener('click', onClick); document.addEventListener('keydown', onKey);
  }
  function detach() {
    if (target) { target.removeEventListener('mousemove', onMove); target.removeEventListener('click', onClick); }
    document.removeEventListener('keydown', onKey); target = null;
    document.body.classList.remove('hub-hover');
    S.hoveredId = null; S.selectedId = null;
  }

  /* ---------- drawing ---------- */
  function drawGlyph(node) {
    if (node.iconType === 'constellation') {
      ctx.strokeStyle = '#00F0FF'; ctx.lineWidth = 1.3; ctx.beginPath();
      ctx.moveTo(-12, -7); ctx.lineTo(10, -10); ctx.lineTo(12, 8); ctx.lineTo(-9, 10); ctx.closePath(); ctx.stroke();
      [[-12, -7], [10, -10], [12, 8], [-9, 10], [0, 0]].forEach(([px, py]) => { ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(px, py, 2.5, 0, Math.PI * 2); ctx.fill(); });
    } else if (node.iconType === 'comets') {
      [[-14, 9, 11, -7], [-8, 15, 15, 2]].forEach(([x1, y1, x2, y2], idx) => {
        ctx.strokeStyle = '#FFB800'; ctx.lineWidth = idx === 0 ? 1.8 : 1.1; ctx.beginPath(); ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo((x1 + x2) / 2, y1 - 5, x2, y2); ctx.stroke();
        ctx.fillStyle = idx === 0 ? '#FFB800' : '#FFFFFF'; ctx.beginPath(); ctx.arc(x2, y2, idx === 0 ? 4 : 2.5, 0, Math.PI * 2); ctx.fill();
      });
    } else if (node.iconType === 'blackhole') {
      ctx.strokeStyle = '#FF5500'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.ellipse(0, 0, 21, 7.5, -0.25, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#050510'; ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.1; ctx.stroke();
    } else if (node.iconType === 'solarsystem') {
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
      [11, 17].forEach((or, idx) => {
        ctx.strokeStyle = 'rgba(99,102,241,0.75)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, or, 0, Math.PI * 2); ctx.stroke();
        const a = time * (2.4 - idx * 0.7) + idx;
        ctx.fillStyle = idx === 0 ? '#818CF8' : '#00F0FF'; ctx.beginPath(); ctx.arc(Math.cos(a) * or, Math.sin(a) * or, 2.8, 0, Math.PI * 2); ctx.fill();
      });
    } else if (node.iconType === 'spaceship') {
      ctx.fillStyle = '#F8FAFC'; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(9, 9); ctx.lineTo(0, 5); ctx.lineTo(-9, 9); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#00F0FF'; ctx.beginPath(); ctx.arc(0, -2, 2.4, 0, Math.PI * 2); ctx.fill();
    } else if (node.iconType === 'cityplanet') {
      ctx.fillStyle = '#064E3B'; ctx.beginPath(); ctx.arc(0, 0, 12.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#10B981'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#6EE7B7';
      [[-5, -4], [3, -5], [-3, 3], [4, 2], [0, -1]].forEach(([lx, ly]) => ctx.fillRect(lx, ly, 2.4, 2.4));
    } else if (node.iconType === 'eyenebula') {
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.moveTo(-28, 0);
      ctx.quadraticCurveTo(0, -15, 28, 0); ctx.quadraticCurveTo(0, 15, -28, 0); ctx.stroke();
      ctx.fillStyle = '#E0AAFF'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
    }
  }

  /** Red meteors with fading tails that circle a portal: one for every course with low attendance. */
  function drawMeteors(x, y, count) {
    for (let m = 0; m < count; m++) {
      const head = time * 2.6 + m * Math.PI * 2 / count, rx = 40 + m % 4 * 6, ry = 24 + m % 4 * 5, tilt = -0.35 + m % 4 * 0.4;
      for (let k = 22; k >= 0; k--) {
        const a = head - k * 0.055, ex = Math.cos(a) * rx, ey = Math.sin(a) * ry;
        const px = x + ex * Math.cos(tilt) - ey * Math.sin(tilt), py = y + ex * Math.sin(tilt) + ey * Math.cos(tilt);
        ctx.globalAlpha = Math.pow(1 - k / 23, 1.6); ctx.fillStyle = k === 0 ? '#FFE1E1' : '#FF3347';
        if (k === 0) { ctx.shadowColor = '#FF3347'; ctx.shadowBlur = 16; }
        ctx.beginPath(); ctx.arc(px, py, k === 0 ? 3.6 : 2.8 * (1 - k / 26), 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawExplorer(cx, cy, act) {
    const turnDir = act ? Math.sign(act.x - cx) || 1 : 0;
    let ox = cx, oy = cy - 22;
    const ped = ctx.createRadialGradient(cx, cy + 16, 2, cx, cy + 16, 48);
    ped.addColorStop(0, act ? `${act.accent}88` : 'rgba(255,255,255,0.45)'); ped.addColorStop(1, 'rgba(5,5,16,0)');
    ctx.fillStyle = ped; ctx.beginPath(); ctx.ellipse(cx, cy + 16, 48, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(cx, cy + 15);
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(-12, -52); ctx.lineTo(12, -52); ctx.lineTo(20 - turnDir * 4, -2); ctx.lineTo(-20 - turnDir * 4, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (act) {
      const ax = turnDir * 24, ay = -44;
      ctx.strokeStyle = act.accent; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(turnDir * 9, -46); ctx.lineTo(ax, ay); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(ax, ay, 3, 0, Math.PI * 2); ctx.fill();
      ox = cx + ax; oy = cy + 15 + ay;
    }
    ctx.fillStyle = '#070B19'; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, -64, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = act ? act.accent : '#00F0FF'; ctx.beginPath(); ctx.ellipse(turnDir * 3.5, -64, 5.5, 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return { ox, oy };
  }

  function drawTether(ox, oy, t, locked) {
    const dx = t.x - ox, dy = t.y - oy, dist = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
    const px = -Math.sin(ang), py = Math.cos(ang);
    const arc = Math.min(55, dist * 0.14) * (t.x >= ox ? -1 : 1);
    const mx = (ox + t.x) / 2 + px * arc, my = (oy + t.y) / 2 + py * arc;
    const bez = (u, a, c, b) => (1 - u) * (1 - u) * a + 2 * (1 - u) * u * c + u * u * b;
    const g = ctx.createLinearGradient(ox, oy, t.x, t.y);
    g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.45, t.accent); g.addColorStop(1, t.accent);
    ctx.save();
    ctx.strokeStyle = g; ctx.lineWidth = 10; ctx.globalAlpha = 0.16; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.quadraticCurveTo(mx, my, t.x, t.y); ctx.stroke();
    ctx.globalAlpha = 0.92; ctx.lineWidth = 1.8; ctx.shadowColor = t.accent; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.moveTo(ox, oy); ctx.quadraticCurveTo(mx, my, t.x, t.y); ctx.stroke(); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#FFFFFF'; ctx.globalAlpha = 0.42; ctx.lineWidth = 0.9; ctx.beginPath();
    for (let s = 0; s <= 48; s++) {
      const u = s / 48, env = Math.sin(u * Math.PI), wave = Math.sin(u * 14 - time * 7) * 11 * env;
      const x = bez(u, ox, mx, t.x) + px * wave, y = bez(u, oy, my, t.y) + py * wave;
      if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    streamParticles.forEach((sp, idx) => {
      const u = (sp.offset + time * sp.speed * 18) % 1, env = Math.sin(u * Math.PI);
      ctx.fillStyle = idx % 3 === 0 ? '#FFFFFF' : t.accent; ctx.globalAlpha = 0.85 * env + 0.15;
      ctx.beginPath(); ctx.arc(bez(u, ox, mx, t.x) + px * sp.spread * env, bez(u, oy, my, t.y) + py * sp.spread * env, sp.size, 0, Math.PI * 2); ctx.fill();
    });
    [0.28, 0.55, 0.8].forEach((u, idx) => {
      ctx.save(); ctx.translate(bez(u, ox, mx, t.x), bez(u, oy, my, t.y)); ctx.rotate(Math.PI / 4 + time * (idx % 2 === 0 ? 1 : -1));
      ctx.strokeStyle = idx === 1 ? '#FFFFFF' : t.accent; ctx.globalAlpha = 0.85; ctx.lineWidth = 1.1; ctx.strokeRect(-4, -4, 8, 8); ctx.restore();
    });
    ctx.globalAlpha = 0.9; ctx.font = '10px ui-monospace, Menlo, Consolas, monospace'; ctx.fillStyle = t.accent;
    ctx.fillText(`LINK // ${Math.round(dist)} AU • CONNECTED`, mx + 10, my - 8);
    ctx.restore();
  }

  function render() {
    // CAMPUSLY: the React public pages (body.space) draw their own space; skip this canvas there
    if (document.body.classList.contains('space')) { canvas.style.display = 'none'; requestAnimationFrame(render); return; }
    if (canvas.style.display) canvas.style.display = '';
    time += reduceMotion ? 0.002 : 0.01;
    const hub = S.mode === 'hub';
    const cx = W / 2, cy = H * (hub ? 0.555 : 0.5), tilt = 0.54;
    const act = byId(activeId());
    ctx.clearRect(0, 0, W, H);   // transparent: the Welcome-style starfield (#app-bg) shows through

    bgStars.forEach(st => {
      ctx.fillStyle = `rgba(255,255,255,${0.22 + 0.35 * Math.sin(time * 2.2 + st.phase)})`;
      ctx.beginPath(); ctx.arc(st.x * W, st.y * H, st.r, 0, Math.PI * 2); ctx.fill();
    });

    const disc = document.body.classList.contains('hub-disc-on');   // the WebGL galaxy replaces the spiral
    const glowR = Math.min(W, H) * 0.45;
    const accent = hub ? (act ? act.accent : null) : S.accent;
    const core = ctx.createRadialGradient(cx, cy, 8, cx, cy, glowR);
    core.addColorStop(0, hub ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.12)');
    core.addColorStop(0.28, accent ? `${accent}${hub ? '24' : '1A'}` : 'rgba(0,240,255,0.11)');
    core.addColorStop(0.65, 'rgba(99,102,241,0.05)'); core.addColorStop(1, 'rgba(5,5,16,0)');
    ctx.fillStyle = disc ? 'transparent' : core; ctx.beginPath(); ctx.ellipse(cx, cy, Math.min(W, H) * 0.48, Math.min(W, H) * 0.48 * tilt, 0, 0, Math.PI * 2); ctx.fill();

    const dim = hub ? 1 : 0.8, spin = hub ? 0.14 : 0.06;
    if (!disc) spiralStars.forEach(p => {
      const th = p.angle + time * spin;
      ctx.fillStyle = p.color; ctx.globalAlpha = p.alpha * dim;
      ctx.beginPath(); ctx.arc(cx + Math.cos(th) * p.radius * (hub ? 1 : 1.5), cy + Math.sin(th) * p.radius * (hub ? 1 : 1.5) * tilt, p.size, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;

    if (!hub) { hits = []; requestAnimationFrame(render); return; }

    [110, 215, 325].forEach((r, idx) => {
      ctx.strokeStyle = idx === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.08)'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.ellipse(cx, cy, r, r * tilt, 0, 0, Math.PI * 2); ctx.stroke();
    });

    const narrow = W < 900, spread = W < 760 ? 1.3 : 1;   // narrow screens: wider spread, labels under the portals
    const nodes = DESTINATIONS.map(d => ({
      ...d, x: Math.max(52, Math.min(W - 52, cx + d.rx * W * spread)), y: cy + d.ry * H + d.elevation + Math.sin(time * 1.8 + d.rx * 10) * 4, isCurrent: act && act.id === d.id
    }));

    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 0.7; ctx.beginPath();
    nodes.forEach((n, i) => { if (i === 0) ctx.moveTo(n.x, n.y); else ctx.lineTo(n.x, n.y); });
    ctx.closePath(); ctx.stroke();

    let ox = cx, oy = cy - 22;
    if (S.pov === '3rd') {
      const o = drawExplorer(cx, cy, nodes.find(n => n.isCurrent)); ox = o.ox; oy = o.oy;
    } else {
      const hs = W < 640 ? 320 : 420, dx = S.mouse.x - W * 0.5, dy = S.mouse.y - H * 0.5;
      S.tip = { x: W - hs + ((act ? 138 : 164) / 400) * hs + dx * 0.15, y: H - hs + ((act ? 58 : 96) / 400) * hs + dy * 0.11 };
      ox = S.tip.x; oy = S.tip.y;
    }

    const tn = nodes.find(n => n.isCurrent);
    if (tn) drawTether(ox, oy, tn, S.selectedId === tn.id);

    const hitList = [];
    nodes.forEach(node => {
      const scale = node.isCurrent ? 1.48 : 1;
      hitList.push({ id: node.id, x: node.x, y: node.y, hitRadius: Math.max(38, 44 / (W < 760 ? 1 : 1)) * scale });
      const hr = (node.id === 'ai' ? 68 : 46) * scale;
      const halo = ctx.createRadialGradient(node.x, node.y, 2, node.x, node.y, hr);
      halo.addColorStop(0, node.accent); halo.addColorStop(1, 'rgba(5,5,16,0)');
      ctx.globalAlpha = node.isCurrent ? 0.72 : node.id === 'ai' ? 0.45 : 0.28; ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(node.x, node.y, hr, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;

      ctx.save(); ctx.translate(node.x, node.y); ctx.scale(scale, scale);
      if (disc) { ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 8; }
      drawGlyph(node);
      if (node.isCurrent) {
        ctx.strokeStyle = node.accent; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.stroke();
        ctx.save(); ctx.rotate(time * 1.5); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1; ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
      ctx.restore();

      if (alerts[node.id]) drawMeteors(node.x, node.y, alerts[node.id]);
      ctx.font = `${node.isCurrent ? 'bold ' : ''}10px ui-monospace, Menlo, Consolas, monospace`;
      ctx.fillStyle = node.isCurrent ? node.accent : 'rgba(255,255,255,0.9)';
      const label = node.isCurrent && !narrow ? node.code : node.name.toUpperCase();
      ctx.textAlign = narrow ? 'center' : 'left';
      const half = ctx.measureText(label).width / 2 + 6;
      if (narrow) ctx.fillText(label, Math.max(half, Math.min(W - half, node.x)), node.y + 38 * scale);
      else ctx.fillText(label, node.x + (node.id === 'ai' ? 36 : 24) * scale, node.y + 4);
      ctx.textAlign = 'left';
    });
    hits = hitList;
    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);

  return {
    state: S, byId, activeId,
    setMode(m) { set({ mode: m }); },
    setPov(p) { set({ pov: p }); },
    setAccent(a) { S.accent = a; },
    hover(id) { set({ hoveredId: id }); },
    setAlert(id, n) { alerts[id] = n; },
    select, enter, attach, detach,
    onChange(fn) { listeners = [fn]; },
    onEnter(fn) { enterCb = fn; }
  };
})();
