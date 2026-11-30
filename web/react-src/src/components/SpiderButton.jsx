/* eslint-disable */
// Spider Button — based on Originkit's SpiderButton (given by the user), rebuilt as a normal inline
// button for Campusly so it can be used for every primary action on the page:
//  - the glossy suit-red pill is CSS (the original drew it with one WebGL context per button; with
//    ~20 buttons that would run out of WebGL contexts), the white silk thread and the old cobwebs in
//    its corners are drawn on a 2D canvas;
//  - the canvas reaches MARGIN px past the button, so the web can fly out to the pointer;
//  - the same behaviour as the original: spider-sense squiggles when the pointer comes within SENSE,
//    web lines shoot out at REACH, hold on to the pointer (verlet ropes + a cross-thread net), stretch
//    and snap past RELEASE. The system cursor is kept (the original's "native" pointer mode).
//  - the animation loop only runs while the pointer is near or a web is still out.
import { useEffect, useRef } from 'react';
import './SpiderButton.css';

const MARGIN = 160;      // how far past the button the web can reach (px)
const SENSE = 220;       // spider sense starts
const REACH = 110;       // web fires
const RELEASE = 175;     // web snaps
const MS = 6, NP = 12;   // thick threads, points per thread
const WEB = [0.96, 0.96, 0.97];
const NATIVE_GRIPS = [[0, 0], [5, 7], [-4, 6], [8, 13], [-2, 12], [3, 3], [6, 18], [0, 16]];
const css = (c, a = 1) => `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a})`;

export default function SpiderButton({ children, onClick, type = 'button', size = 'md', block = false, disabled = false, className = '', style, color = '#C8121C', ...rest }) {
  const wrapRef = useRef(null);
  const btnRef = useRef(null);
  const cvRef = useRef(null);

  useEffect(() => {
    const wrap = wrapRef.current, btn = btnRef.current, cv = cvRef.current;
    const hx = cv.getContext('2d');
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let w = 0, h = 0, dpr = 1;
    const pill = { x: 0, y: 0, w: 0, h: 0, r: 0, ls: 0, P: 1 };
    const fit = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = wrap.offsetWidth + MARGIN * 2; h = wrap.offsetHeight + MARGIN * 2;
      cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(h * dpr));
      cv.style.width = w + 'px'; cv.style.height = h + 'px';
      pill.x = MARGIN; pill.y = MARGIN; pill.w = btn.offsetWidth; pill.h = btn.offsetHeight;
      pill.r = pill.h / 2; pill.ls = Math.max(0, pill.w - pill.h); pill.P = 2 * pill.ls + 2 * Math.PI * pill.r || 1;
      drawStatic(0);
    };
    // a point on the pill's edge, by perimeter distance s from the top-left
    const at = s => {
      const { x, y, w: W, h: H, r, ls, P } = pill;
      s = ((s % P) + P) % P;
      if (s < ls) return { x: x + r + s, y, nx: 0, ny: -1 };
      s -= ls;
      if (s < Math.PI * r) { const a = -Math.PI / 2 + s / r; return { x: x + W - r + Math.cos(a) * r, y: y + r + Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a) }; }
      s -= Math.PI * r;
      if (s < ls) return { x: x + W - r - s, y: y + H, nx: 0, ny: 1 };
      s -= ls;
      const a = Math.PI / 2 + s / r;
      return { x: x + r + Math.cos(a) * r, y: y + r + Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a) };
    };
    const nearest = (qx, qy) => {
      const { x, w: W, r, ls } = pill; const cy = pill.y + r;
      const cx = Math.max(x + r, Math.min(x + W - r, qx));
      const dist = Math.hypot(qx - cx, qy - cy) - r;
      let s;
      if (qx > x + W - r) s = ls + (Math.atan2(qy - cy, qx - cx) + Math.PI / 2) * r;
      else if (qx < x + r) { let a = Math.atan2(qy - cy, qx - cx); if (a < -Math.PI / 2) a += Math.PI * 2; s = 2 * ls + Math.PI * r + (a - Math.PI / 2) * r; }
      else s = qy < cy ? qx - (x + r) : ls + Math.PI * r + (x + W - r - qx);
      return { s, dist };
    };
    const loopDiff = (a, b) => { const P = pill.P; let d = (b - a) % P; if (d > P / 2) d -= P; if (d < -P / 2) d += P; return d; };
    const hash = (k, salt) => { const v = Math.sin((k + salt * 17.3) * 12.9898) * 43758.5453; return v - Math.floor(v); };
    const capS = a => { const { r, ls } = pill; if (Math.cos(a) >= 0) return ls + (a + Math.PI / 2) * r; const b = a < Math.PI / 2 ? a + Math.PI * 2 : a; return 2 * ls + Math.PI * r + (b - Math.PI / 2) * r; };
    const pillPath = () => {
      const { x, y, w: W, h: H, r } = pill;
      hx.beginPath(); hx.moveTo(x + r, y); hx.lineTo(x + W - r, y); hx.arc(x + W - r, y + r, r, -Math.PI / 2, Math.PI / 2);
      hx.lineTo(x + r, y + H); hx.arc(x + r, y + r, r, Math.PI / 2, (Math.PI * 3) / 2); hx.closePath();
    };
    // the white silk thread inside the edge and the old cobwebs in the inner corners
    const drawCobwebs = tingle => {
      hx.save(); pillPath(); hx.clip(); hx.lineCap = 'round'; hx.lineJoin = 'round';
      const n = Math.max(24, Math.round(pill.P / 5));
      for (const [phase, alpha, width] of [[0, 0.85, 0.9], [Math.PI, 0.5, 0.6]]) {
        hx.strokeStyle = css(WEB, alpha); hx.lineWidth = width; hx.beginPath();
        for (let k = 0; k <= n; k++) {
          const sk = (k / n) * pill.P, q = at(sk);
          const inset = 2.6 + 0.7 * Math.sin(sk * 0.21 + phase) + 0.35 * Math.sin(sk * 0.053 + phase * 0.5);
          const X = q.x - q.nx * inset, Y = q.y - q.ny * inset;
          if (k === 0) hx.moveTo(X, Y); else hx.lineTo(X, Y);
        }
        hx.closePath(); hx.stroke();
      }
      const k = Math.min(30, pill.h * 1.05);
      const webs = [{ s: capS(-Math.PI * 0.75), size: k }, { s: capS(Math.PI * 0.22), size: k * 0.9 }];
      hx.lineWidth = 0.7;
      webs.forEach((c, salt) => {
        const q = at(c.s);
        hx.strokeStyle = css(WEB, Math.min(1, 0.62 + 0.38 * tingle));
        hx.beginPath();
        const na = Math.atan2(-q.ny, -q.nx), hubX = q.x - q.nx * 0.5, hubY = q.y - q.ny * 0.5, m = 6, spokes = [];
        for (let i = 0; i < m; i++) {
          const a = na + ((i / (m - 1)) * 2 - 1) * 1.2 + (hash(i, salt) - 0.5) * 0.2;
          const L = c.size * (0.7 + 0.45 * hash(i, salt + 3));
          spokes.push([Math.cos(a) * L, Math.sin(a) * L]);
          hx.moveTo(hubX, hubY); hx.lineTo(hubX + Math.cos(a) * L, hubY + Math.sin(a) * L);
        }
        [0.35, 0.6, 0.85].forEach((f, ri) => {
          for (let i = 0; i < m - 1; i++) {
            const ax = hubX + spokes[i][0] * f, ay = hubY + spokes[i][1] * f, bx = hubX + spokes[i + 1][0] * f, by = hubY + spokes[i + 1][1] * f;
            if (hash(i * 5 + ri, salt + 11) < 0.16) { const len = c.size * 0.18; hx.moveTo(ax, ay); hx.quadraticCurveTo(ax + (bx - ax) * 0.2, ay + len * 0.6, ax + (bx - ax) * 0.1, ay + len); continue; }
            hx.moveTo(ax, ay); hx.quadraticCurveTo(hubX + ((ax + bx) / 2 - hubX) * 0.8, hubY + ((ay + by) / 2 - hubY) * 0.8, bx, by);
          }
        });
        hx.stroke();
      });
      hx.restore();
    };
    const drawStatic = tingle => {
      hx.setTransform(dpr, 0, 0, dpr, 0, 0); hx.clearRect(0, 0, w, h);
      if (pill.w > 0) drawCobwebs(tingle);
    };

    // ---- pointer (window-wide: the canvas itself ignores the mouse) ----
    const ptr = { x: -9999, y: -9999, cx: -9999, cy: -9999, inside: false };
    const toLocal = () => {
      const r = wrap.getBoundingClientRect();
      const k = r.width / Math.max(1, wrap.offsetWidth) || 1;
      ptr.x = (ptr.cx - r.left) / k + MARGIN; ptr.y = (ptr.cy - r.top) / k + MARGIN;
    };
    const onMove = e => { ptr.cx = e.clientX; ptr.cy = e.clientY; ptr.inside = true; wake(); };
    const onLeave = () => { ptr.inside = false; wake(); };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    window.addEventListener('scroll', () => wake(), { passive: true });

    // ---- web state ----
    let mode = 'idle', grow = 0, seekF = 0, list = [], webs = [], fireS = 0, raf = 0, prev = -1, t0 = -1;
    const gripAt = g => ({ x: ptr.x + g[0], y: ptr.y + g[1] });
    const spawn = () => {
      list = [];
      const total = MS * 2 - 1, root = at(fireS);
      for (let k = 0; k < total; k++) {
        const hair = k % 2 === 1, mi = Math.floor(k / 2);
        const g = NATIVE_GRIPS[mi % NATIVE_GRIPS.length];
        list.push({ x: new Float32Array(NP).fill(root.x), y: new Float32Array(NP).fill(root.y), px: new Float32Array(NP).fill(root.x), py: new Float32Array(NP).fill(root.y),
          spread: (k / (total - 1)) * 2 - 1 + (Math.random() - 0.5) * 0.15, s: fireS, slack: 1.02 + Math.random() * (hair ? 0.2 : 0.12),
          width: hair ? 0.5 : 0.8 + Math.random() * 0.45, grip: g, ex: root.x, ey: root.y, follow: 9 + Math.random() * 8, seg: 0, phase: Math.random() * 10, hair });
      }
      webs = [];
      for (let k = 0; k < list.length - 1; k++) {
        const count = 2 + Math.floor(Math.random() * 3);
        for (let c = 0; c < count; c++) { const i = 3 + Math.floor(Math.random() * (NP - 5)); const j = Math.max(2, Math.min(NP - 2, i + Math.round((Math.random() - 0.5) * 3))); webs.push([k, k + 1, i, j, (Math.random() - 0.5) * 5]); }
      }
      grow = 0; mode = 'seek';
    };
    const snap = () => { if (mode !== 'idle' && mode !== 'snap') mode = 'snap'; };

    const step = now => {
      const dt = prev < 0 ? 0 : Math.min(0.033, (now - prev) / 1000); prev = now; if (t0 < 0) t0 = now;
      const time = (now - t0) / 1000;
      toLocal();
      const present = ptr.inside && !btn.disabled && !reduced && document.contains(btn) && !btn.closest('[inert]');
      const near = nearest(ptr.x, ptr.y); fireS = near.s;
      const D = Math.max(0, near.dist);
      if (mode === 'idle' && present && D < SENSE) spawn();
      else if (mode === 'snap' && present && D < SENSE && list.every(st => st.seg < 0.5)) spawn();
      else if (mode === 'seek' && (!present || D > SENSE + 25)) snap();
      else if (mode === 'seek' && D < REACH) { mode = 'grow'; grow = 0; }
      else if ((mode === 'grow' || mode === 'hold') && (!present || D > RELEASE)) snap();
      const holding = mode === 'hold' || mode === 'grow', seeking = mode === 'seek';
      const fT = seeking ? Math.max(0, Math.min(1, (SENSE - D) / (SENSE - REACH))) : holding ? 1 : 0;
      seekF += (fT - seekF) * Math.min(1, dt * 5);
      const stretch = holding ? Math.min(1, D / RELEASE) : 0;
      if (mode === 'grow') { grow = Math.min(1, grow + dt / 0.14); if (grow >= 1) mode = 'hold'; }

      const taut = st => 1 + (st.slack - 1) * 0.25;
      const spreadPx = Math.max(12, Math.min(pill.w * 0.3, D * 0.4 + 12)) * (seeking ? 0.65 : 1);
      let alive = 0;
      for (const st of list) {
        st.s += loopDiff(st.s, fireS + st.spread * spreadPx) * Math.min(1, dt * (mode === 'snap' ? 1.5 : 6));
        const root = at(st.s), rx = root.x - root.nx * 2.6, ry = root.y - root.ny * 2.6;
        let pinTip = false; const gp = gripAt(st.grip);
        if (seeking) { st.ex = rx; st.ey = ry; pinTip = true; st.seg = 0.01; }
        else if (mode === 'grow') { const e = 1 - Math.pow(1 - grow, 3); st.ex = rx + (gp.x - rx) * e; st.ey = ry + (gp.y - ry) * e; pinTip = true; st.seg = (Math.hypot(st.ex - rx, st.ey - ry) * taut(st)) / (NP - 1); }
        else if (holding) { const k = 1 - Math.exp(-dt * st.follow * 1.4); st.ex += (gp.x - st.ex) * k; st.ey += (gp.y - st.ey) * k; pinTip = true; st.seg = (Math.hypot(st.ex - rx, st.ey - ry) * taut(st)) / (NP - 1); }
        else { st.seg *= Math.exp(-dt * 5.5); if (st.seg * (NP - 1) > 1.5) alive++; }
        const damp = mode === 'snap' ? 0.86 : 0.92;
        for (let i = 1; i < NP; i++) {
          const vx = (st.x[i] - st.px[i]) * damp, vy = (st.y[i] - st.py[i]) * damp;
          st.px[i] = st.x[i]; st.py[i] = st.y[i];
          const mid = Math.sin((i / (NP - 1)) * Math.PI);
          st.x[i] += vx + Math.sin(time * 1.6 + st.phase + i * 0.55) * 5 * mid * dt * dt;
          st.y[i] += vy + (65 + Math.cos(time * 1.3 + st.phase * 1.3 + i * 0.45) * 5 * mid) * dt * dt;
        }
        st.x[0] = st.px[0] = rx; st.y[0] = st.py[0] = ry;
        if (pinTip) { st.x[NP - 1] = st.ex; st.y[NP - 1] = st.ey; }
        const len = Math.max(0.01, st.seg);
        for (let it = 0; it < 12; it++) {
          for (let i = 0; i < NP - 1; i++) {
            const dx = st.x[i + 1] - st.x[i], dy = st.y[i + 1] - st.y[i], d = Math.hypot(dx, dy) || 0.0001, diff = (d - len) / d;
            const a = i === 0 ? 0 : 0.5, b = pinTip && i + 1 === NP - 1 ? 0 : i === 0 ? 1 : 0.5, m = a + b || 1;
            st.x[i] += dx * diff * (a / m); st.y[i] += dy * diff * (a / m); st.x[i + 1] -= dx * diff * (b / m); st.y[i + 1] -= dy * diff * (b / m);
          }
        }
        for (let i = 1; i < NP - 1; i++) { st.x[i] += ((st.x[i - 1] + st.x[i + 1]) / 2 - st.x[i]) * 0.22; st.y[i] += ((st.y[i - 1] + st.y[i + 1]) / 2 - st.y[i]) * 0.22; }
      }
      if (mode === 'snap' && alive === 0) { mode = 'idle'; list = []; webs = []; }

      // ---- draw ----
      const tingle = seeking ? seekF : 0;
      drawStatic(tingle);
      hx.lineCap = 'round'; hx.lineJoin = 'round';
      if (tingle > 0.02) {
        const cx = pill.x + pill.w / 2, cy = pill.y + pill.h / 2, toward = Math.atan2(ptr.y - cy, ptr.x - cx);
        hx.strokeStyle = css(WEB, Math.min(1, 0.25 + 0.85 * tingle)); hx.lineWidth = 2;
        for (let k = 0; k < 7; k++) {
          const a = toward + ((k / 6) * 2 - 1) * 1.22, ca = Math.cos(a), sa = Math.sin(a);
          const flick = 0.75 + 0.25 * Math.sin(time * 31 + k * 2.3), len = (8 + 16 * tingle) * flick;
          const bx = cx + ca * (pill.w / 2 + 9), by = cy + sa * (pill.h / 2 + 9);
          hx.beginPath(); hx.moveTo(bx, by);
          for (let z = 1; z <= 4; z++) { const t = (z / 4) * len, side = (z % 2 ? 1 : -1) * 3 * (z < 4 ? 1 : 0); hx.lineTo(bx + ca * t - sa * side, by + sa * t + ca * side); }
          hx.stroke();
        }
      }
      if (list.length && !seeking) {
        const thin = 1 - 0.5 * stretch;
        hx.strokeStyle = css(WEB, 0.95);
        for (const st of list) {
          hx.lineWidth = (st.hair ? 0.7 : 1.5 * st.width) * thin;
          hx.beginPath(); hx.moveTo(st.x[0], st.y[0]);
          for (let i = 1; i < NP - 1; i++) hx.quadraticCurveTo(st.x[i], st.y[i], (st.x[i] + st.x[i + 1]) / 2, (st.y[i] + st.y[i + 1]) / 2);
          hx.lineTo(st.x[NP - 1], st.y[NP - 1]); hx.stroke();
        }
        if (holding) {
          hx.strokeStyle = css(WEB, 0.7); hx.lineWidth = 0.6;
          for (const [a, b, i, j, kink] of webs) {
            const A = list[a], B = list[b]; if (!A || !B) continue;
            hx.beginPath(); hx.moveTo(A.x[i], A.y[i]);
            hx.quadraticCurveTo((A.x[i] + B.x[j]) / 2 + kink * 0.3, (A.y[i] + B.y[j]) / 2 + Math.abs(kink) * 0.8, B.x[j], B.y[j]); hx.stroke();
          }
        }
      }
      // keep running while something is happening or the pointer is within the sense range
      return mode !== 'idle' || (present && D < SENSE + 40);
    };
    const tick = now => { raf = 0; if (step(now)) raf = requestAnimationFrame(tick); else { prev = -1; drawStatic(0); } };
    function wake() { if (!raf && !reduced) raf = requestAnimationFrame(tick); }

    const ro = new ResizeObserver(fit); ro.observe(wrap); fit();
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <span ref={wrapRef} className={`spider spider-${size}${block ? ' block' : ''} ${className}`} style={style}>
      <button ref={btnRef} type={type} className="spider-pill" onClick={onClick} disabled={disabled} style={{ '--suit': color }} {...rest}>
        {children}
      </button>
      <canvas ref={cvRef} className="spider-web" aria-hidden="true" style={{ left: -MARGIN, top: -MARGIN }} />
    </span>
  );
}
