// "Get started": drag the star into the black hole (or just click / press Enter).
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export default function BlackHoleStart({ label, onEnter }) {
  const btn = useRef(null), star = useRef(null), hole = useRef(null), drag = useRef(null), moved = useRef(false), timers = useRef([]);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [pull, setPull] = useState(0);              // 0 far away .. 1 at the event horizon
  const [held, setHeld] = useState(false);
  const [burst, setBurst] = useState(null);         // centre of the full-screen collapse
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const middle = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const enter = () => {
    if (burst) return;
    const h = middle(hole.current), s = middle(star.current);
    setHeld(false); setPull(1); setPos(p => ({ x: p.x + h.x - s.x, y: p.y + h.y - s.y }));
    setBurst(h);
    timers.current.push(setTimeout(onEnter, 820));
  };
  const down = e => {
    if (burst || e.button) return;
    e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY }; moved.current = false; setHeld(true);
  };
  const move = e => {
    if (!drag.current) return;
    const x = e.clientX - drag.current.x, y = e.clientY - drag.current.y;
    if (Math.hypot(x, y) > 5) moved.current = true;
    setPos({ x, y });
    const h = middle(hole.current), d = Math.hypot(e.clientX - h.x, e.clientY - h.y);
    setPull(Math.max(0, Math.min(1, 1 - (d - 30) / 190)));
    if (d < 34) { drag.current = null; enter(); }
  };
  const up = () => {
    if (!drag.current) return;
    drag.current = null; setHeld(false); setPos({ x: 0, y: 0 }); setPull(0);
  };
  const click = () => { if (moved.current) { moved.current = false; return; } enter(); };
  return (<>
    <button ref={btn} type="button" className={'bh' + (held ? ' held' : '') + (burst ? ' eaten' : '')} style={{ '--pull': pull }} onClick={click} aria-label={label}>
      <span ref={star} className="bh-star" style={{ transform: `translate(${pos.x}px, ${pos.y}px) scale(${burst ? 0 : 1 - pull * 0.45})` }}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><i /></span>
      <span className="bh-text"><b>{label}</b><small>Drag the star into the black hole, or click</small></span>
      <span ref={hole} className="bh-hole" aria-hidden="true"><i className="disc" /><i className="arc" /><i className="core" /></span>
    </button>
    {burst && createPortal(<div className="bh-burst" style={{ left: burst.x, top: burst.y }} aria-hidden="true" />, document.body)}
  </>);
}
