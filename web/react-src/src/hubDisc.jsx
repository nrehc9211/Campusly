// Entry point of dist/hub-disc.js: pieces of the Welcome page used after login.
import { createRoot } from 'react-dom/client';
import AccretionDisc from './components/AccretionDisc.jsx';
import MarbleSprite from './components/MarbleSprite.jsx';

const mount = (el, node) => { const root = createRoot(el); root.render(node); return { unmount() { root.unmount(); } }; };
/** The galaxy behind every logged-in page. */
export const mountDisc = el => mount(el, <AccretionDisc baseColor="#1900FF" accentColor="#A0C0FF" density={30} dotSize={127} speed={100} distance={250} tilt={24} core={7} arms={4} />);
/** A little planet: the AI assistant (orange) or a team (its eyes follow the cursor). */
export const mountPlanet = (el, color) => mount(el, <MarbleSprite spriteColor={color || '#FF5A1F'} scale={128} />);
