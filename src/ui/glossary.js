// 遊び方と用語集：左の一覧を選ぶと、右に動く図と説明。押しても一覧は作り直さない
import { GLOSSARY } from './glossary-data.js';
import { openDialog } from './dialog.js';
export const items = () => GLOSSARY.flatMap((g) => g.items);
export function openGlossary(first = 'cycle', onClose) {
  const body = (el) => {
    el.innerHTML = `<div class="gl"><nav>${items().map((it) => `<button data-act="gl:${it.id}" data-gl="${it.id}">${it.name}</button>`).join('')}</nav><section><canvas></canvas><h3></h3><div data-t></div></section></div>`;
    const cv = el.querySelector('canvas'), c = cv.getContext('2d'); let now = null;
    const show = (id) => { now = items().find((x) => x.id === id) ?? items()[0]; el.querySelector('h3').textContent = now.name; el.querySelector('[data-t]').innerHTML = now.text.map((t) => `<p>${t}</p>`).join(''); for (const b of el.querySelectorAll('[data-gl]')) b.toggleAttribute('aria-current', b.dataset.gl === now.id); };
    const tick = () => { if (!cv.isConnected) return; const k = Math.min(2, devicePixelRatio || 1), W = Math.round(cv.clientWidth * k), H = Math.round(cv.clientHeight * k); if (W && (cv.width !== W || cv.height !== H)) { cv.width = W; cv.height = H; } const z = Math.min(W / 640, H / 250); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#8fdfe6'); g.addColorStop(1, '#3fb4c8'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.setTransform(z, 0, 0, z, (W - 640 * z) / 2, (H - 250 * z) / 2); now.draw(c, performance.now() / 1000); requestAnimationFrame(tick); };
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-gl]'); if (b) show(b.dataset.gl); }); show(first); requestAnimationFrame(tick);
  };
  return openDialog({ title: '遊び方と用語集', kind: 'glossary', body, onClose });
}
