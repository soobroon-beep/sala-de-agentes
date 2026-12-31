import {taller, motor, estado, avanza, IDS} from './motor.js';
/* el mismo archivo sirve de dos formas: como hilo aparte (lo normal) o dentro de la página (respaldo) */
if (typeof document === 'undefined') {
  let da = null; const antes = [];
  self.onmessage = e => { const m = e.data; if (m.a !== 'arranca') { if (da) da(m); else antes.push(m); return; } try { da = taller({...m, envia: x => self.postMessage(x)}); self.postMessage({a: 'listo'}); antes.forEach(da); } catch (x) { self.postMessage({a: 'off', nunca: String(x && x.message || x)}); } };
} else window.NovaBots3D = {taller, motor, estado, avanza, IDS};
