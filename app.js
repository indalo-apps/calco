/* Calco · Dibuja una foto mirando la cámara. © 2026 Carlos Moreno Otto. Todos los derechos reservados. */
"use strict";
const VERSION = "1.0";
// La más nueva arriba; frases cortas con un emoji delante.
const NOVEDADES = [
  ["1.0", [
    "📷 Primera versión: eliges una foto y sale encima de la cámara, medio transparente, para dibujarla en tu papel mirando la pantalla.",
    "✏️ Tres maneras de verla: la foto tal cual, «A lápiz» o solo los «Contornos», con mandos de detalle y grosor.",
    "▦ Ayudas: cuadrícula, espejo, parpadeo, «Ver mi papel», girar, línea negra o blanca y «Bloquear» para no moverla sin querer."
  ]]
];

/* ===================== UTILIDADES ===================== */
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const num = (v, d, a, b) => (typeof v === "number" && isFinite(v)) ? clamp(v, a, b) : d;
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
};
function verCmp(a, b) { const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; }
let toastT = 0;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2600); }

/* ===================== ICONOS (dibujos propios) ===================== */
const SV = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const IC = {
  foto: SV('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/>'),
  camara: SV('<path d="M4 8h3l2-2.5h6L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>'),
  ajustes: SV('<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.2 6.2l2.1 2.1M17.7 15.7l2.1 2.1M2.5 12h3M18.5 12h3M4.2 17.8l2.1-2.1M17.7 8.3l2.1-2.1"/>'),
  salir: SV('<path d="M15 6l-6 6 6 6"/>'),
  ayuda: SV('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.5v.6"/><path d="M12 17.2v.1"/>'),
  candado: SV('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  abierto: SV('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.6-1.7"/>'),
  rejilla: SV('<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16"/>'),
  espejo: SV('<path d="M12 3v18" stroke-dasharray="2 2.5"/><path d="M9 7L4 17h5zM15 7l5 10h-5z"/>'),
  parpadeo: SV('<path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6S2.5 12 2.5 12z"/><path d="M4 4l16 16"/>'),
  ojo: SV('<path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),
  girar: SV('<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v4.5h-4.5"/>'),
  centrar: SV('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><circle cx="12" cy="12" r="2"/>'),
  linea: SV('<path d="M4 18c4-10 8 2 16-10" stroke-width="3"/>'),
  plegar: SV('<path d="M6 9l6 6 6-6"/>'),
  desplegar: SV('<path d="M6 15l6-6 6 6"/>'),
  movil: SV('<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>'),
  mail: SV('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6l8.5 7 8.5-7"/>'),
  recarga: SV('<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v4.5h-4.5"/>'),
  chispas: SV('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>'),
  papelera: SV('<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>'),
  lapiz: SV('<path d="M4 20l1.2-4.6L16.5 4.1a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8z"/><path d="M14.5 6l3.5 3.5"/>'),
  ejemplo: SV('<path d="M4 20V10l5-4 5 4v10M14 20V12h6v8M3 20h18"/><path d="M8 20v-4h2v4"/>'),
  candadoT: SV('<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16v.1"/>')
};
const ico = k => `<span class="ic" aria-hidden="true">${IC[k] || ""}</span>`;

/* ===================== PREFERENCIAS ===================== */
const MODOS = [["foto", "Foto"], ["lapiz", "A lápiz"], ["contorno", "Contornos"]];
const REJILLAS = [0, 3, 4, 6, 8];
function leePref() {
  const p = store.get("calco-pref", {}) || {};
  const t = (p && typeof p.tr === "object" && p.tr) || {};
  return {
    fs: [0.9, 1, 1.15, 1.3].includes(p.fs) ? p.fs : 1,
    theme: ["auto", "light", "dark"].includes(p.theme) ? p.theme : "auto",
    op: num(p.op, 55, 5, 100),
    modo: MODOS.some(m => m[0] === p.modo) ? p.modo : "lapiz",
    detalle: Math.round(num(p.detalle, 6, 1, 10)),
    grosor: Math.round(num(p.grosor, 2, 1, 5)),
    color: p.color === "blanco" ? "blanco" : "negro",
    grid: REJILLAS.includes(p.grid) ? p.grid : 0,
    espejo: p.espejo === true,
    panel: p.panel !== false,
    tr: { x: num(t.x, 0, -1e4, 1e4), y: num(t.y, 0, -1e4, 1e4), s: num(t.s, 1, 0.05, 20), r: num(t.r, 0, -1e3, 1e3) }
  };
}
let PREF = leePref();
let prefT = 0;
function savePref() { store.set("calco-pref", PREF); }
function guardaPronto() { clearTimeout(prefT); prefT = setTimeout(savePref, 400); }
const FS = [[0.9, "Pequeña"], [1, "Normal"], [1.15, "Grande"], [1.3, "Muy grande"]];
const THEMES = [["auto", "Automático"], ["light", "Claro"], ["dark", "Oscuro"]];
const mqDark = matchMedia("(prefers-color-scheme: dark)");
function applyLook() {
  document.documentElement.style.setProperty("--fs", PREF.fs);
  const dark = PREF.theme === "dark" || (PREF.theme === "auto" && mqDark.matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}
mqDark.addEventListener && mqDark.addEventListener("change", applyLook);
applyLook();

/* ===================== FOTO GUARDADA (IndexedDB) ===================== */
const DB = {
  db: null,
  abrir() { return new Promise(res => { try { const r = indexedDB.open("calco", 1); r.onupgradeneeded = () => r.result.createObjectStore("fotos"); r.onsuccess = () => { this.db = r.result; res(true); }; r.onerror = () => res(false); } catch (e) { res(false); } }); },
  op(modo, fn) { return new Promise(res => { if (!this.db) return res(null); try { const st = this.db.transaction("fotos", modo).objectStore("fotos"); const q = fn(st); q.onsuccess = () => res(q.result == null ? null : q.result); q.onerror = () => res(null); } catch (e) { res(null); } }); },
  get(k) { return this.op("readonly", s => s.get(k)); },
  put(k, v) { return this.op("readwrite", s => s.put(v, k)); },
  del(k) { return this.op("readwrite", s => s.delete(k)); }
};
let ULTIMA = null; // {blob, nombre, fecha}
let ULTIMA_URL = "";

/* ===================== IMAGEN Y CAPA PARA CALCAR ===================== */
const MAXL = 1600;          // lado largo de la foto de trabajo
let BASE = null;            // canvas con la foto reducida
let CAPA = null;            // canvas con lo que se dibuja encima (foto, lápiz o contornos)
let GRIS = null;            // Float32Array con la foto en gris
let NOMBRE = "";
function cargaImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("No se ha podido abrir la imagen")); i.src = src; }); }
function aBase(img) {
  const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
  if (!w0 || !h0) throw new Error("Imagen vacía");
  const k = Math.min(1, MAXL / Math.max(w0, h0));
  const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
  const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
function ponBase(c, nombre) {
  BASE = c; NOMBRE = nombre || "foto"; GRIS = null; CAPA = null;
  const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, n = c.width * c.height, g = new Float32Array(n);
  for (let i = 0, j = 0; i < n; i++, j += 4) g[i] = d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114;
  GRIS = g;
}
// Desenfoque por cajas (tres pasadas ≈ gaussiano)
function caja(a, w, h, r) {
  if (r < 1) return a;
  const t = new Float32Array(w * h), o = new Float32Array(w * h), n = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    const f = y * w; let s = 0;
    for (let x = -r; x <= r; x++) s += a[f + clamp(x, 0, w - 1)];
    for (let x = 0; x < w; x++) { t[f + x] = s / n; s += a[f + Math.min(w - 1, x + r + 1)] - a[f + Math.max(0, x - r)]; }
  }
  for (let x = 0; x < w; x++) {
    let s = 0;
    for (let y = -r; y <= r; y++) s += t[clamp(y, 0, h - 1) * w + x];
    for (let y = 0; y < h; y++) { o[y * w + x] = s / n; s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; }
  }
  return o;
}
function desenfoca(a, w, h, sigma) { const r = Math.max(0, Math.round(sigma * 0.95)); if (r < 1) return a; let b = a; for (let i = 0; i < 3; i++) b = caja(b, w, h, r); return b; }
function dilata(m, w, h, r) {
  if (r < 1) return m;
  const t = new Uint8Array(w * h), o = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) { const f = y * w; for (let x = 0; x < w; x++) { let v = 0; for (let k = Math.max(0, x - r), e = Math.min(w - 1, x + r); k <= e && !v; k++) v = m[f + k]; t[f + x] = v; } }
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { let v = 0; for (let k = Math.max(0, y - r), e = Math.min(h - 1, y + r); k <= e && !v; k++) v = t[k * w + x]; o[y * w + x] = v; }
  return o;
}
// Calcula la capa: la foto, el dibujo a lápiz o los contornos (líneas sobre fondo transparente)
function haceCapa() {
  if (!BASE) { CAPA = null; return; }
  const w = BASE.width, h = BASE.height, n = w * h;
  const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d");
  if (PREF.modo === "foto") { x.drawImage(BASE, 0, 0); CAPA = c; return; }
  const u = Math.max(w, h) / 800, G = GRIS, det = PREF.detalle, gro = PREF.grosor;
  const alfa = new Uint8ClampedArray(n);
  if (PREF.modo === "lapiz") {
    // Sobreexposición del gris con su negativo desenfocado: quedan las líneas, como un dibujo a lápiz
    const inv = new Float32Array(n); for (let i = 0; i < n; i++) inv[i] = 255 - G[i];
    const B = desenfoca(inv, w, h, (1.2 + gro * 1.5) * u);
    const umbral = (10 - det) * 6, gan = 2.4 * 255 / (255 - umbral);
    for (let i = 0; i < n; i++) {
      const v = Math.min(255, G[i] * 255 / (256 - B[i]));
      alfa[i] = (255 - v - umbral) * gan;
    }
  } else {
    // Contornos: gradiente de Sobel sobre la foto suavizada; se quedan los bordes más marcados
    const B = desenfoca(G, w, h, (0.5 + (10 - det) * 0.3) * u);
    const M = new Float32Array(n), D = new Uint8Array(n); let mx = 0;
    for (let y = 1; y < h - 1; y++) for (let x2 = 1; x2 < w - 1; x2++) {
      const i = y * w + x2;
      const gx = B[i - w + 1] + 2 * B[i + 1] + B[i + w + 1] - B[i - w - 1] - 2 * B[i - 1] - B[i + w - 1];
      const gy = B[i + w - 1] + 2 * B[i + w] + B[i + w + 1] - B[i - w - 1] - 2 * B[i - w] - B[i - w + 1];
      const m = Math.sqrt(gx * gx + gy * gy); M[i] = m; if (m > mx) mx = m;
      // Dirección del gradiente en cuatro grupos: 0 horizontal, 1 diagonal /, 2 vertical, 3 diagonal \
      const a = Math.atan2(gy, gx) * 180 / Math.PI, b2 = a < 0 ? a + 180 : a;
      D[i] = b2 < 22.5 || b2 >= 157.5 ? 0 : b2 < 67.5 ? 1 : b2 < 112.5 ? 2 : 3;
    }
    // Adelgazar: solo queda el punto más fuerte a lo ancho de cada borde (líneas de un píxel)
    const F = new Float32Array(n), OFF = [1, w + 1, w, w - 1];
    for (let y = 1; y < h - 1; y++) for (let x2 = 1; x2 < w - 1; x2++) {
      const i = y * w + x2, m = M[i]; if (!m) continue; const o = OFF[D[i]];
      if (m >= M[i + o] && m >= M[i - o]) F[i] = m;
    }
    const NB = 1024, hist = new Uint32Array(NB); if (mx <= 0) mx = 1;
    for (let i = 0; i < n; i++) if (F[i] > 0) hist[Math.min(NB - 1, (F[i] / mx * (NB - 1)) | 0)]++;
    const p = 0.004 + det * 0.0032; let acum = 0, k = NB - 1;
    for (; k > 0; k--) { acum += hist[k]; if (acum >= n * p) break; }
    const alto = Math.max(k / (NB - 1) * mx, 14), bajo = alto * 0.5;
    // Umbral doble: los puntos débiles solo cuentan si siguen a uno fuerte (bordes seguidos, sin motas)
    let E = new Uint8Array(n); const pila = [];
    for (let i = 0; i < n; i++) if (F[i] >= alto) { E[i] = 1; pila.push(i); }
    const VEC = [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1];
    while (pila.length) { const i = pila.pop(); for (const v of VEC) { const j = i + v; if (j > 0 && j < n && !E[j] && F[j] >= bajo) { E[j] = 1; pila.push(j); } } }
    E = dilata(E, w, h, Math.round((gro - 1) * u * 0.8 + (u > 1.4 ? 1 : 0)));
    for (let i = 0; i < n; i++) alfa[i] = E[i] ? 255 : 0;
  }
  const img = x.createImageData(w, h), d = img.data, col = PREF.color === "blanco" ? [255, 255, 255] : [16, 16, 16];
  for (let i = 0, j = 0; i < n; i++, j += 4) { d[j] = col[0]; d[j + 1] = col[1]; d[j + 2] = col[2]; d[j + 3] = alfa[i]; }
  x.putImageData(img, 0, 0); CAPA = c;
}
let capaT = 0;
function rehaceCapa(pronto) { clearTimeout(capaT); const f = () => { haceCapa(); sucio(); }; if (pronto) f(); else capaT = setTimeout(f, 150); }

/* ===================== EJEMPLO (una calle dibujada aquí mismo) ===================== */
function ejemplo() {
  const c = document.createElement("canvas"); c.width = 1200; c.height = 900; const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, "#f2f2f2"); g.addColorStop(1, "#d6d6d6"); x.fillStyle = g; x.fillRect(0, 0, 1200, 900);
  x.fillStyle = "#9a9a9a"; x.beginPath(); x.moveTo(0, 900); x.lineTo(500, 600); x.lineTo(700, 600); x.lineTo(1200, 900); x.fill();
  x.fillStyle = "#c4c4c4"; x.fillRect(0, 600, 1200, 8);
  const casa = (x0, y0, w, h, tono, ventanas) => {
    x.fillStyle = tono; x.fillRect(x0, y0, w, h);
    x.fillStyle = "#6b6b6b"; x.beginPath(); x.moveTo(x0 - 14, y0); x.lineTo(x0 + w / 2, y0 - 60); x.lineTo(x0 + w + 14, y0); x.fill();
    x.fillStyle = "#4a4a4a";
    for (let f = 0; f < ventanas[0]; f++) for (let k = 0; k < ventanas[1]; k++) x.fillRect(x0 + 24 + k * ((w - 48) / ventanas[1]), y0 + 30 + f * 80, (w - 48) / ventanas[1] - 26, 48);
  };
  casa(40, 300, 300, 300, "#b8b8b8", [3, 3]);
  casa(870, 340, 290, 260, "#c9c9c9", [3, 3]);
  // Iglesia con torre y cúpula
  x.fillStyle = "#adadad"; x.fillRect(420, 330, 360, 270);
  x.fillStyle = "#bdbdbd"; x.fillRect(540, 170, 120, 430);
  x.fillStyle = "#8c8c8c"; x.beginPath(); x.arc(600, 170, 60, Math.PI, 0); x.fill();
  x.strokeStyle = "#555"; x.lineWidth = 8; x.beginPath(); x.moveTo(600, 110); x.lineTo(600, 60); x.moveTo(582, 78); x.lineTo(618, 78); x.stroke();
  x.fillStyle = "#4a4a4a"; x.beginPath(); x.moveTo(570, 600); x.lineTo(570, 500); x.arc(600, 500, 30, Math.PI, 0); x.lineTo(630, 600); x.fill();
  x.beginPath(); x.arc(600, 260, 26, 0, Math.PI * 2); x.fill();
  // Árbol
  x.fillStyle = "#5c5c5c"; x.fillRect(372, 470, 20, 130);
  x.fillStyle = "#7a7a7a"; [[382, 430, 62], [340, 470, 44], [424, 468, 46]].forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, Math.PI * 2); x.fill(); });
  return c;
}

/* ===================== PORTADA ===================== */
const DIBUJO_COLOCAR = `<svg class="dibujo" viewBox="0 0 360 170" role="img" aria-label="Dibujo: el móvil apoyado en un vaso, con la cámara mirando hacia abajo, a unos 30 centímetros de la hoja; la mano dibuja debajo.">
  <g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M10 150h320"/>
    <path d="M60 150l14-8h170l14 8" stroke-width="3"/>
    <path d="M232 150V84h40v66" />
    <path d="M226 84h52"/>
    <rect x="96" y="70" width="190" height="12" rx="4" stroke-width="3"/>
    <circle cx="124" cy="88" r="4"/>
    <path d="M124 92L96 140M124 92l40 48" stroke-dasharray="4 5" stroke-width="1.8"/>
    <path d="M300 82v68M294 88l6-6 6 6M294 144l6 6 6-6" stroke-width="1.8"/>
    <path d="M140 132l26-22 8 6-24 22-12 2z"/>
  </g>
  <text x="308" y="121" font-size="13" fill="currentColor" font-family="inherit">≈30 cm</text>
</svg>`;
const PASOS = `<ol class="steps-list">
  <li><span>Fija el papel a la mesa con cinta de carrocero, para que no se mueva.</span></li>
  <li><span>Apoya el móvil sobre un vaso, unos libros o un trípode, con la cámara de atrás mirando a la hoja, a unos 25 o 35 cm. Que quede quieto.</span></li>
  <li><span>Elige la foto. Con un dedo la mueves; con dos, la haces más grande o más pequeña y la giras, hasta que encaje en tu hoja.</span></li>
  <li><span>Toca <b>Bloquear</b> y dibuja mirando la pantalla: verás tu mano y el lápiz debajo de la foto.</span></li>
</ol>`;
const CONSEJOS = `<ul class="consejos">
  <li>Mucha luz, que venga de lado y no deje la sombra del móvil sobre la hoja.</li>
  <li>Empieza por las líneas principales con un lápiz suave y apretando poco; los detalles y la tinta, después y ya sin la app.</li>
  <li>Si se mueve el móvil, desbloquea y vuelve a encajar la foto con los dedos.</li>
  <li>«Ver mi papel» (mantenlo pulsado) o «Parpadeo» te dejan ver lo que llevas hecho.</li>
</ul>`;
function vistaPortada() {
  return `<div class="cab"><img class="logo" src="icon-192.png" alt="" width="48" height="48"><h1 id="titulo" tabindex="-1">Calco</h1>
    <button class="btn" id="p-ajustes">${IC.ajustes}Ajustes</button></div>
  <p class="sub">Dibuja una foto en tu papel mirando la cámara: la foto sale encima, medio transparente, y tú sigues sus líneas con el lápiz.</p>
  ${installBannerHTML()}
  <div class="card"><div class="acciones">
    <button class="btn primary big block" id="p-foto">${IC.foto}Elegir una foto</button>
    ${ULTIMA && ULTIMA_URL ? `<button class="btn ultima block" id="p-ultima"><img src="${ULTIMA_URL}" alt=""><span>Seguir con la última foto<small>${esc(ULTIMA.nombre || "Foto")} · con su tamaño y sitio</small></span></button>` : ""}
    <button class="btn block" id="p-ejemplo">${IC.ejemplo}Probar con un ejemplo</button>
  </div>
  <input type="file" id="p-file" accept="image/*" hidden></div>
  <div class="card"><h2 style="margin-top:0">Cómo se coloca</h2>${DIBUJO_COLOCAR}${PASOS}
  <h3>Consejos</h3>${CONSEJOS}</div>
  <p class="foot">Versión ${VERSION} · © 2026 Carlos Moreno Otto · La foto no sale de tu móvil.</p>`;
}
function render(foco) {
  $("#app").innerHTML = vistaPortada();
  if (foco) { const t = $("#titulo"); t && t.focus({ preventScroll: true }); }
}

/* ===================== PANTALLA DE CALCAR ===================== */
const cv = $("#lienzo"), ctx = cv.getContext("2d"), video = $("#cam"), CAL = $("#calco");
let W = 0, H = 0, DPR = 1, STREAM = null, camOK = false, enCalco = false, bloqueado = false, verPapel = false;
let parpadeo = false, faseOculta = false, parpT = 0, wakeLock = null, pidePinta = false;
function fit() { if (!BASE) return 1; return Math.min(W / BASE.width, H / BASE.height) * 0.9; }
function mide() {
  DPR = Math.min(window.devicePixelRatio || 1, 3); W = CAL.clientWidth || innerWidth; H = CAL.clientHeight || innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); sucio();
}
function sucio() { if (pidePinta) return; pidePinta = true; requestAnimationFrame(() => { pidePinta = false; pinta(); }); }
function pinta() {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
  if (!CAPA || !enCalco) return;
  const vis = !verPapel && !(parpadeo && faseOculta);
  if (!vis) return;
  const t = PREF.tr, k = fit() * t.s, w = CAPA.width, h = CAPA.height;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.translate(W / 2 + t.x, H / 2 + t.y); ctx.rotate(t.r); ctx.scale(PREF.espejo ? -k : k, k);
  ctx.globalAlpha = PREF.op / 100; ctx.imageSmoothingQuality = "high";
  ctx.drawImage(CAPA, -w / 2, -h / 2);
  ctx.globalAlpha = 1;
  if (PREF.grid) {
    // Cuadrícula de casillas cuadradas, con trazo doble (claro y oscuro) para verse sobre cualquier fondo
    const paso = Math.max(w, h) / PREF.grid, x0 = -w / 2, y0 = -h / 2;
    ctx.beginPath();
    for (let xx = 0; xx <= w + 0.5; xx += paso) { ctx.moveTo(x0 + xx, y0); ctx.lineTo(x0 + xx, y0 + h); }
    for (let yy = 0; yy <= h + 0.5; yy += paso) { ctx.moveTo(x0, y0 + yy); ctx.lineTo(x0 + w, y0 + yy); }
    ctx.rect(x0, y0, w, h);
    ctx.lineWidth = 3.2 / k; ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.stroke();
    ctx.lineWidth = 1.4 / k; ctx.strokeStyle = "rgba(0,0,0,.9)"; ctx.stroke();
  }
}
function panelHTML() {
  if (!PREF.panel) return `<div class="c-mini"><button class="cbtn" id="c-mostrar" aria-expanded="false">${ico("desplegar")}Mostrar controles</button></div>`;
  const lin = PREF.modo !== "foto";
  return `<div class="c-fila"><label for="c-op">Transparencia</label><input type="range" id="c-op" min="5" max="100" step="1" value="${PREF.op}" aria-valuetext="Se ve la foto al ${PREF.op} %"><output id="c-op-v" for="c-op">${PREF.op} %</output></div>
  <div class="c-seg" role="group" aria-label="Cómo se ve la foto">${MODOS.map(m => `<button data-modo="${m[0]}" aria-pressed="${PREF.modo === m[0]}">${m[1]}</button>`).join("")}</div>
  ${lin ? `<div class="c-doble">
    <div class="c-fila"><label for="c-det">Detalle</label><input type="range" id="c-det" min="1" max="10" step="1" value="${PREF.detalle}"><output id="c-det-v" for="c-det">${PREF.detalle}</output></div>
    <div class="c-fila"><label for="c-gro">Grosor</label><input type="range" id="c-gro" min="1" max="5" step="1" value="${PREF.grosor}"><output id="c-gro-v" for="c-gro">${PREF.grosor}</output></div></div>` : ""}
  <div class="c-herr" role="toolbar" aria-label="Ayudas">
    <button class="cbtn" id="c-papel">${ico("ojo")}Ver mi papel</button>
    <button class="cbtn" id="c-parp" aria-pressed="${parpadeo}">${ico("parpadeo")}Parpadeo</button>
    <button class="cbtn" id="c-grid" aria-pressed="${PREF.grid > 0}">${ico("rejilla")}${PREF.grid ? `Cuadrícula ${PREF.grid} × ${PREF.grid}` : "Cuadrícula"}</button>
    <button class="cbtn" id="c-esp" aria-pressed="${PREF.espejo}">${ico("espejo")}Espejo</button>
    ${lin ? `<button class="cbtn" id="c-color">${ico("linea")}Línea ${PREF.color === "blanco" ? "blanca" : "negra"}</button>` : ""}
    <button class="cbtn" id="c-girar">${ico("girar")}Girar 90°</button>
    <button class="cbtn" id="c-centrar">${ico("centrar")}Centrar</button>
    <button class="cbtn" id="c-otra">${ico("foto")}Otra foto</button>
    <button class="cbtn" id="c-ocultar" aria-expanded="true">${ico("plegar")}Ocultar controles</button>
  </div>`;
}
function pintaPanel(focoId) {
  const p = $("#c-panel"); p.innerHTML = panelHTML(); p.classList.toggle("plegado", !PREF.panel);
  if (focoId) { const e = document.getElementById(focoId) || p.querySelector(`[data-modo="${focoId}"]`); e && e.focus({ preventScroll: true }); }
}
function estado(msg) { $("#c-estado").textContent = msg || ""; }
async function abreCalco() {
  if (!BASE) return;
  enCalco = true; bloqueado = false; verPapel = false;
  document.body.classList.add("calcando"); CAL.hidden = false; CAL.classList.remove("bloqueado");
  $("#c-desbloq").hidden = true;
  if (!history.state || !history.state.calco) history.pushState({ calco: 1 }, "");
  mide(); haceCapa(); pintaPanel(); sucio();
  $("#c-salir").focus({ preventScroll: true });
  await enciendeCam(); pideWake();
}
function cierraCalco(desdeHistoria) {
  if (!enCalco) return;
  enCalco = false; paraCam(); sueltaWake(); paraParpadeo(); savePref();
  CAL.hidden = true; document.body.classList.remove("calcando"); $("#c-aviso").hidden = true; estado("");
  if (!desdeHistoria && history.state && history.state.calco) history.back();
  render(); const b = $("#p-ultima") || $("#p-foto"); b && b.focus();
}
async function enciendeCam() {
  paraCam(); camOK = false; CAL.classList.remove("sin-cam");
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { falloCam("Este navegador no deja usar la cámara."); return; }
  estado("Encendiendo la cámara…");
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
    if (!enCalco) { s.getTracks().forEach(t => t.stop()); return; }
    STREAM = s; video.srcObject = s; try { await video.play(); } catch (e) {}
    camOK = true; $("#c-aviso").hidden = true; estado("");
    if (!store.get("calco-visto", 0)) { store.set("calco-visto", 1); toast("Mueve la foto con un dedo; con dos, cambia el tamaño y gírala."); }
  } catch (e) {
    const n = e && e.name;
    falloCam(n === "NotAllowedError" || n === "SecurityError" ? "No hay permiso para usar la cámara." : n === "NotFoundError" || n === "OverconstrainedError" ? "No se encuentra ninguna cámara." : n === "NotReadableError" ? "La cámara la está usando otra app." : "No se ha podido encender la cámara.");
  }
}
function falloCam(msg) {
  estado(""); CAL.classList.add("sin-cam");
  const a = $("#c-aviso");
  a.innerHTML = `<p><b>${esc(msg)}</b></p><p>Para dar permiso en el iPhone o el iPad: Ajustes › Apps › Safari › Cámara › Permitir (si la tienes instalada, vuelve a abrirla después). En Android, toca el candado de la barra de la dirección.</p><p>Mientras tanto puedes encajar la foto sobre un fondo blanco.</p>
    <div class="fila"><button class="cbtn" id="c-reint">${ico("camara")}Reintentar</button><button class="cbtn" id="c-sincam">Seguir sin cámara</button></div>`;
  a.hidden = false;
}
function paraCam() { if (STREAM) { STREAM.getTracks().forEach(t => t.stop()); STREAM = null; } video.srcObject = null; camOK = false; }
async function pideWake() { try { if ("wakeLock" in navigator && enCalco && document.visibilityState === "visible") { wakeLock = await navigator.wakeLock.request("screen"); } } catch (e) { wakeLock = null; } }
function sueltaWake() { try { wakeLock && wakeLock.release(); } catch (e) {} wakeLock = null; }
function paraParpadeo() { parpadeo = false; faseOculta = false; clearTimeout(parpT); }
function cicloParpadeo() { if (!parpadeo) return; faseOculta = !faseOculta; sucio(); parpT = setTimeout(cicloParpadeo, faseOculta ? 600 : 1300); }
function bloquea(si) {
  bloqueado = si; CAL.classList.toggle("bloqueado", si); $("#c-desbloq").hidden = !si;
  punteros.clear(); gesto = null;
  if (si) { $("#c-desbloq").focus({ preventScroll: true }); toast("Bloqueada: la foto ya no se mueve."); }
  else { $("#c-bloq").focus({ preventScroll: true }); toast("Desbloqueada."); }
}

/* ----- Gestos: un dedo mueve; dos cambian el tamaño y giran ----- */
const punteros = new Map(); let gesto = null;
function iniGesto() { gesto = { tr: Object.assign({}, PREF.tr), p: [...punteros.values()].map(o => ({ x: o.x, y: o.y })) }; }
function aplicaGesto() {
  const p = [...punteros.values()], g = gesto; if (!g || !p.length) return;
  const t = g.tr;
  if (p.length === 1 && g.p.length === 1) { PREF.tr.x = t.x + p[0].x - g.p[0].x; PREF.tr.y = t.y + p[0].y - g.p[0].y; }
  else if (p.length >= 2 && g.p.length >= 2) {
    const a0 = g.p[0], b0 = g.p[1], a = p[0], b = p[1];
    const c0x = (a0.x + b0.x) / 2, c0y = (a0.y + b0.y) / 2, cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
    const d0 = Math.hypot(b0.x - a0.x, b0.y - a0.y) || 1, d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const dr = Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(b0.y - a0.y, b0.x - a0.x);
    const s = clamp(t.s * d / d0, 0.05, 20), k = s / t.s;
    const ox = W / 2 + t.x - c0x, oy = H / 2 + t.y - c0y, cs = Math.cos(dr), sn = Math.sin(dr);
    PREF.tr = { x: cx + k * (ox * cs - oy * sn) - W / 2, y: cy + k * (ox * sn + oy * cs) - H / 2, s, r: t.r + dr };
  }
  sucio(); guardaPronto();
}
cv.addEventListener("pointerdown", e => {
  if (bloqueado || !enCalco) return;
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  punteros.set(e.pointerId, { x: e.clientX, y: e.clientY }); iniGesto();
});
cv.addEventListener("pointermove", e => { if (!punteros.has(e.pointerId)) return; punteros.set(e.pointerId, { x: e.clientX, y: e.clientY }); aplicaGesto(); });
const finPuntero = e => { if (!punteros.has(e.pointerId)) return; punteros.delete(e.pointerId); iniGesto(); };
cv.addEventListener("pointerup", finPuntero); cv.addEventListener("pointercancel", finPuntero); cv.addEventListener("lostpointercapture", finPuntero);
cv.addEventListener("wheel", e => {
  if (bloqueado || !enCalco) return; e.preventDefault();
  const t = PREF.tr, s = clamp(t.s * Math.exp(-e.deltaY * 0.0015), 0.05, 20), k = s / t.s;
  const ox = W / 2 + t.x - e.clientX, oy = H / 2 + t.y - e.clientY;
  PREF.tr = { x: e.clientX + ox * k - W / 2, y: e.clientY + oy * k - H / 2, s, r: t.r }; sucio(); guardaPronto();
}, { passive: false });
cv.addEventListener("keydown", e => {
  if (bloqueado) return;
  const t = PREF.tr, paso = e.shiftKey ? 40 : 8; let hecho = true;
  switch (e.key) {
    case "ArrowLeft": t.x -= paso; break; case "ArrowRight": t.x += paso; break;
    case "ArrowUp": t.y -= paso; break; case "ArrowDown": t.y += paso; break;
    case "+": case "=": t.s = clamp(t.s * 1.05, 0.05, 20); break;
    case "-": case "_": t.s = clamp(t.s / 1.05, 0.05, 20); break;
    case "]": t.r += Math.PI / 90; break; case "[": t.r -= Math.PI / 90; break;
    default: hecho = false;
  }
  if (hecho) { e.preventDefault(); sucio(); guardaPronto(); }
});
// Gestos del sistema (zoom de Safari) fuera de la pantalla de calcar
document.addEventListener("gesturestart", e => { if (enCalco) e.preventDefault(); });

/* ----- Controles de la pantalla de calcar ----- */
CAL.addEventListener("input", e => {
  const el = e.target;
  if (el.id === "c-op") { PREF.op = +el.value; $("#c-op-v").textContent = PREF.op + " %"; el.setAttribute("aria-valuetext", `Se ve la foto al ${PREF.op} %`); sucio(); guardaPronto(); }
  else if (el.id === "c-det") { PREF.detalle = +el.value; $("#c-det-v").textContent = PREF.detalle; rehaceCapa(); guardaPronto(); }
  else if (el.id === "c-gro") { PREF.grosor = +el.value; $("#c-gro-v").textContent = PREF.grosor; rehaceCapa(); guardaPronto(); }
});
CAL.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.modo) { PREF.modo = b.dataset.modo; savePref(); rehaceCapa(true); pintaPanel(b.dataset.modo); estado(""); return; }
  switch (b.id) {
    case "c-salir": cierraCalco(); break;
    case "c-ayuda": abreAyuda(); break;
    case "c-bloq": bloquea(true); break;
    case "c-parp": parpadeo = !parpadeo; faseOculta = false; clearTimeout(parpT); if (parpadeo) parpT = setTimeout(cicloParpadeo, 1300); b.setAttribute("aria-pressed", String(parpadeo)); sucio(); break;
    case "c-grid": { const i = REJILLAS.indexOf(PREF.grid); PREF.grid = REJILLAS[(i + 1) % REJILLAS.length]; savePref(); pintaPanel("c-grid"); sucio(); break; }
    case "c-esp": PREF.espejo = !PREF.espejo; savePref(); b.setAttribute("aria-pressed", String(PREF.espejo)); sucio(); break;
    case "c-color": PREF.color = PREF.color === "blanco" ? "negro" : "blanco"; savePref(); rehaceCapa(true); pintaPanel("c-color"); break;
    case "c-girar": PREF.tr.r = Math.round((PREF.tr.r + Math.PI / 2) / (Math.PI / 2)) * (Math.PI / 2); savePref(); sucio(); break;
    case "c-centrar": PREF.tr = { x: 0, y: 0, s: 1, r: 0 }; savePref(); sucio(); toast("Foto centrada."); break;
    case "c-otra": $("#c-file").click(); break;
    case "c-ocultar": PREF.panel = false; savePref(); pintaPanel("c-mostrar"); break;
    case "c-mostrar": PREF.panel = true; savePref(); pintaPanel("c-ocultar"); break;
    case "c-reint": enciendeCam(); break;
    case "c-sincam": $("#c-aviso").hidden = true; cv.focus(); break;
  }
});
// «Ver mi papel»: mientras se mantiene pulsado, se esconde la foto
const papelOn = e => { const b = e.target.closest && e.target.closest("#c-papel"); if (!b) return; verPapel = true; b.setAttribute("aria-pressed", "true"); sucio(); };
const papelOff = () => { if (!verPapel) return; verPapel = false; const b = $("#c-papel"); b && b.setAttribute("aria-pressed", "false"); sucio(); };
CAL.addEventListener("pointerdown", papelOn); addEventListener("pointerup", papelOff); addEventListener("pointercancel", papelOff);
CAL.addEventListener("keydown", e => { if ((e.key === " " || e.key === "Enter") && e.target.id === "c-papel") { e.preventDefault(); if (!e.repeat) papelOn(e); } });
CAL.addEventListener("keyup", e => { if ((e.key === " " || e.key === "Enter") && e.target.id === "c-papel") papelOff(); });
CAL.addEventListener("contextmenu", e => e.preventDefault());
// Desbloquear: mantener pulsado 0,8 s (o Intro con el teclado)
let desbT = 0;
const db = $("#c-desbloq");
db.addEventListener("pointerdown", e => { e.preventDefault(); db.classList.add("pulsando"); clearTimeout(desbT); desbT = setTimeout(() => { db.classList.remove("pulsando"); bloquea(false); }, 800); });
const desbNo = () => { clearTimeout(desbT); db.classList.remove("pulsando"); };
db.addEventListener("pointerup", desbNo); db.addEventListener("pointerleave", desbNo); db.addEventListener("pointercancel", desbNo);
db.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); bloquea(false); } });
db.addEventListener("click", e => { if (e.detail === 0) return; if (!bloqueado) return; estado("Mantén pulsado el botón para desbloquear."); setTimeout(() => estado(""), 2200); });
addEventListener("resize", () => { if (enCalco) mide(); });
addEventListener("popstate", () => { if (enCalco) cierraCalco(true); });
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  if (!$("#sheet").hidden) { closeSheet(); return; }
  if (enCalco && !bloqueado) cierraCalco();
});
document.addEventListener("visibilitychange", () => {
  if (!enCalco) return;
  if (document.visibilityState === "hidden") { paraCam(); sueltaWake(); savePref(); }
  else { enciendeCam(); pideWake(); }
});

/* ===================== ABRIR UNA FOTO ===================== */
const inputCalco = document.createElement("input"); inputCalco.type = "file"; inputCalco.accept = "image/*"; inputCalco.id = "c-file"; inputCalco.hidden = true; CAL.appendChild(inputCalco);
async function abreArchivo(file, desdeCalco) {
  if (!file) return;
  if (!/^image\//.test(file.type || "image/") ) { toast("Ese archivo no es una imagen."); return; }
  let url = "";
  try {
    url = URL.createObjectURL(file);
    const img = await cargaImg(url), c = aBase(img);
    ponBase(c, (file.name || "foto").replace(/\.[^.]+$/, "").slice(0, 60));
    PREF.tr = { x: 0, y: 0, s: 1, r: 0 }; savePref();
    guardaUltima();
    if (desdeCalco) { haceCapa(); sucio(); toast("Foto cambiada."); } else abreCalco();
  } catch (e) { toast("No se ha podido abrir esa imagen. Prueba con otra (JPEG o PNG)."); }
  finally { if (url) URL.revokeObjectURL(url); }
}
function guardaUltima() {
  if (!BASE) return;
  BASE.toBlob(b => {
    if (!b) return;
    ULTIMA = { blob: b, nombre: NOMBRE, fecha: Date.now() };
    if (ULTIMA_URL) URL.revokeObjectURL(ULTIMA_URL); ULTIMA_URL = URL.createObjectURL(b);
    DB.put("ultima", ULTIMA);
  }, "image/jpeg", 0.9);
}
inputCalco.addEventListener("change", () => { const f = inputCalco.files && inputCalco.files[0]; inputCalco.value = ""; abreArchivo(f, true); });
$("#app").addEventListener("change", e => { if (e.target.id === "p-file") { const f = e.target.files && e.target.files[0]; e.target.value = ""; abreArchivo(f, false); } });
$("#app").addEventListener("click", async e => {
  const b = e.target.closest("button,a"); if (!b) return;
  switch (b.id) {
    case "p-foto": $("#p-file").click(); break;
    case "p-ejemplo": ponBase(ejemplo(), "Ejemplo: una calle"); PREF.tr = { x: 0, y: 0, s: 1, r: 0 }; savePref(); abreCalco(); break;
    case "p-ultima": if (!ULTIMA) break; try { const img = await cargaImg(ULTIMA_URL); ponBase(aBase(img), ULTIMA.nombre); abreCalco(); } catch (_) { toast("No se ha podido abrir la última foto."); } break;
    case "p-ajustes": abreAjustes(); break;
    case "ib-how": openInstall(); break;
    case "ib-x": store.set("calco-install-hide", 1); render(); break;
  }
});

/* ===================== VENTANAS ===================== */
let lastFocus = null;
function openSheet(title, body, foot) {
  const s = $("#sheet");
  if (s.hidden) lastFocus = document.activeElement;
  s.innerHTML = `<div class="sheet-bg" data-close="1"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sh-t">
    <div class="sheet-cab"><div class="grab" aria-hidden="true"></div><button class="xbtn" data-close="1" aria-label="Cerrar">✕</button><h2 id="sh-t">${title}</h2></div>
    <div class="sheet-body">${body}</div>
    <div class="sheet-foot">${foot || `<button class="btn primary block" data-close="1">Entendido</button>`}</div></div></div>`;
  s.hidden = false; setTimeout(() => { const b = s.querySelector(".xbtn"); b && b.focus(); }, 30);
}
function closeSheet() { const s = $("#sheet"); s.hidden = true; s.innerHTML = ""; if (lastFocus && document.contains(lastFocus)) lastFocus.focus(); }
function abreAyuda() { openSheet("Cómo se coloca", DIBUJO_COLOCAR + PASOS + "<h3>Consejos</h3>" + CONSEJOS + `<p class="hint">Con el teclado: flechas para mover la foto, <span class="kbd">+</span> y <span class="kbd">−</span> para el tamaño, <span class="kbd">[</span> y <span class="kbd">]</span> para girar.</p>`); }
function vistaAjustes() {
  return `<div class="set">
  <h2>Apariencia</h2>
  <p class="hint" id="fs-l">Tamaño de la letra</p>
  <div class="seg" role="group" aria-labelledby="fs-l">${FS.map(f => `<button data-fsz="${f[0]}" aria-pressed="${PREF.fs === f[0]}">${f[1]}</button>`).join("")}</div>
  <p class="hint" id="th-l" style="margin-top:14px">Tema (la pantalla de calcar siempre es oscura)</p>
  <div class="seg" role="group" aria-labelledby="th-l">${THEMES.map(t => `<button data-theme-set="${t[0]}" aria-pressed="${PREF.theme === t[0]}">${t[1]}</button>`).join("")}</div>
  <h2>Instalar en el móvil</h2>
  <p class="hint">${isStandalone() ? "✓ Ya la estás usando como app instalada." : "Tenla en la pantalla de inicio, como una app. Así se abre a pantalla completa, que es lo mejor para calcar."}</p>
  ${isStandalone() ? "" : `<button class="btn" id="set-install">${IC.movil}Cómo añadirla a la pantalla de inicio</button>`}
  <h2>Acerca de</h2>
  <div class="about"><img src="icon-192.png" alt="" width="56" height="56"><div><b>Calco</b><br><span class="hint" style="margin:0">Versión ${VERSION} · Carlos Moreno Otto</span></div></div>
  <p class="hint">© 2026 Carlos Moreno Otto. Todos los derechos reservados. Uso personal gratuito.</p>
  <p class="hint">La idea es la de la cámara lúcida, el prisma que William Hyde Wollaston patentó en 1806 para ver a la vez el modelo y el papel. El código, los dibujos y el ejemplo son propios; no usa librerías ni tipos de letra de terceros.</p>
  <a class="btn" href="https://github.com/indalo-apps/calco/issues" target="_blank" rel="noopener">${IC.mail}Contacto y sugerencias</a> <button class="btn" id="set-priv">${IC.candado}Privacidad</button>
  <h2>Aviso</h2>
  <p class="hint">Calco es una ayuda para dibujar. «A lápiz» y «Contornos» se calculan solos a partir de la foto y pueden perder o inventar líneas: mira también la foto. Calca solo fotos tuyas o que tengas permiso para usar.</p>
  <h2>Versión</h2>
  <p class="hint">Versión ${VERSION}. Se actualiza sola cuando hay una versión nueva, sin cortar un calco a medias.</p>
  <button class="btn" id="set-upd">${IC.recarga}Buscar actualizaciones</button> <button class="btn" id="set-nov">${IC.chispas}Ver novedades</button>
  <p class="estado" id="upd-msg" role="status"></p>
  <h2>Datos</h2>
  <p class="hint">${ULTIMA ? "En este móvil está guardada tu última foto, para seguir otro día con ella." : "No hay ninguna foto guardada."}</p>
  ${ULTIMA ? `<button class="btn danger" id="set-borra">${IC.papelera}Borrar la foto guardada</button>` : ""}
  </div>`;
}
function abreAjustes() { openSheet("Ajustes", vistaAjustes()); }
function openPrivacy() {
  openSheet("Privacidad", `<p>Calco no recoge ningún dato. No hay cuentas, ni analítica, ni publicidad, ni envío de nada a nadie.</p>
  <p>La imagen de la cámara se ve solo en tu pantalla: no se graba ni se envía. La app pide la cámara al abrir la pantalla de calcar y la apaga al salir.</p>
  <p>La última foto que eliges se guarda <b>solo en este móvil</b> (reducida), para poder seguir otro día. Puedes borrarla en Ajustes › Datos.</p>`);
}
$("#sheet").addEventListener("click", e => {
  if (e.target.closest("[data-close]") && (e.target.dataset.close || e.target.closest("button[data-close]"))) { closeSheet(); return; }
  if (e.target.closest("#inst-now")) installNow();
  const c = e.target.closest("#inst-copy"); if (c) { const u = location.origin + location.pathname; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => { c.textContent = "✓ Enlace copiado"; }).catch(() => { c.textContent = u; }); }
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if (d.fsz) { PREF.fs = +d.fsz; savePref(); applyLook(); $("#sheet .sheet-body").innerHTML = vistaAjustes(); $(`[data-fsz="${d.fsz}"]`).focus(); return; }
  if (d.themeSet) { PREF.theme = d.themeSet; savePref(); applyLook(); $("#sheet .sheet-body").innerHTML = vistaAjustes(); $(`[data-theme-set="${d.themeSet}"]`).focus(); return; }
  switch (b.id) {
    case "set-install": openInstall(); break;
    case "set-priv": openPrivacy(); break;
    case "set-nov": verNovedades(null); break;
    case "set-borra": DB.del("ultima"); ULTIMA = null; if (ULTIMA_URL) URL.revokeObjectURL(ULTIMA_URL); ULTIMA_URL = ""; $("#sheet .sheet-body").innerHTML = vistaAjustes(); render(); toast("Foto guardada borrada."); $("#set-upd").focus(); break;
    case "set-upd": { const m = $("#upd-msg"); b.disabled = true; m.textContent = "Comprobando…";
      buscarVersion(true).then(v => { b.disabled = false;
        if (!EN_WEB) m.textContent = "Solo se puede comprobar en la app publicada.";
        else if (v == null) m.textContent = "No se ha podido comprobar. ¿Tienes conexión a internet?";
        else if (verCmp(v, VERSION) > 0) m.textContent = `Hay una versión nueva (${v}). Se instalará en un momento.`;
        else m.textContent = `✓ Tienes la última versión (${VERSION}).`; }); break; }
  }
});
// Foco atrapado dentro de la ventana
document.addEventListener("keydown", e => {
  if (e.key !== "Tab" || $("#sheet").hidden) return;
  const f = [...$("#sheet").querySelectorAll("button,a[href],input,select,textarea,[tabindex]:not([tabindex='-1'])")].filter(x => !x.disabled && x.offsetParent !== null);
  if (!f.length) return; const a = f[0], z = f[f.length - 1];
  if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
});

/* ===================== INSTALAR EN LA PANTALLA DE INICIO ===================== */
const UA = navigator.userAgent;
const IS_IOS = /iPhone|iPad|iPod/.test(UA) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const IS_ANDROID = /Android/.test(UA);
const IN_APP = /FBAN|FBAV|Instagram|Line\/|; wv\)|GSA\//.test(UA);
const IOS_OTHER = IS_IOS && /CriOS|FxiOS|EdgiOS/.test(UA);
const IS_IPAD = /iPad/.test(UA) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
let deferredPrompt = null;
function iosVersion() { const sv = UA.match(/Version\/(\d+)(?:\.(\d+))?.*Safari/); if (sv && !IOS_OTHER) return [+sv[1], +(sv[2] || 0)]; const os = UA.match(/OS (\d+)_(\d+)/); return os ? [+os[1], +os[2]] : [0, 0]; }
function isStandalone() { return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; }
addEventListener("beforeinstallprompt", ev => { ev.preventDefault(); deferredPrompt = ev; if (!enCalco && $("#sheet").hidden) render(); });
addEventListener("appinstalled", () => { deferredPrompt = null; store.set("calco-install-hide", 1); closeSheet(); render(); });
function installBannerHTML() {
  if (isStandalone() || store.get("calco-install-hide", 0)) return "";
  if (!IS_IOS && !IS_ANDROID && !deferredPrompt) return "";
  return `<div class="install-banner"><img src="icon-192.png" alt=""><div><b>Instálala en tu móvil</b>Tenla en la pantalla de inicio y se abrirá a pantalla completa.</div>
    <button class="btn primary" id="ib-how">${deferredPrompt ? "Instalar" : "Ver cómo"}</button><button class="x" id="ib-x" aria-label="No mostrar más el aviso de instalar">×</button></div>`;
}
async function installNow() { if (!deferredPrompt) return; deferredPrompt.prompt(); try { await deferredPrompt.userChoice; } catch (e) {} deferredPrompt = null; }
const SHARE_SVG = SV('<path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/>');
const DOTS_SVG = SV('<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>');
const MENU3_SVG = SV('<path d="M5 7h14M5 12h14M5 17h10"/>');
const HDOTS_SVG = SV('<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>');
const PLUS_SVG = SV('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>');
function openInstall() {
  if (deferredPrompt && !IS_IOS) { installNow(); return; }
  let body;
  if (IN_APP) {
    body = `<p>Has abierto el enlace dentro de otra app. Para instalarla, ábrela primero en el navegador:</p>
      <ol class="steps-list"><li><span>Toca el menú ${DOTS_SVG} o el botón ${SHARE_SVG} de esta pantalla.</span></li>
      <li><span>Elige <b>«Abrir en ${IS_IOS ? "Safari" : "Chrome"}»</b> (o «Abrir en el navegador»).</span></li>
      <li><span>Allí, ve a <b>Ajustes → Cómo añadirla a la pantalla de inicio</b>.</span></li></ol>`;
  } else if (IS_IOS) {
    const [maj, min] = iosVersion(), dev = IS_IPAD ? "iPad" : "iPhone";
    const ver = maj ? `<p class="hintbox">Tu ${dev} tiene <b>iOS ${maj}${min ? "." + min : ""}</b>. Estos son los pasos para esa versión.</p>` : "";
    const end = `<li><span>Si aparece <b>«Abrir como app web»</b>, déjalo activado y pulsa <span class="kbd">Añadir</span> (arriba a la derecha).</span></li>
      <li><span>Listo: el icono <b>Calco</b> aparecerá en tu pantalla de inicio. Ábrela siempre desde ahí.</span></li>`;
    if (maj && (maj < 16 || (maj === 16 && min < 4)) && IOS_OTHER) {
      body = ver + `<p>En esta versión de iOS solo se puede instalar desde <b>Safari</b>:</p>
        <ol class="steps-list"><li><span>Copia el enlace y ábrelo en <b>Safari</b>. <button class="btn" id="inst-copy" style="margin-top:6px">Copiar enlace</button></span></li>
        <li><span>Toca el botón <b>Compartir</b> ${SHARE_SVG} de la barra de abajo.</span></li>
        <li><span>Elige <b>«Añadir a pantalla de inicio»</b> ${PLUS_SVG}.</span></li>${end}</ol>`;
    } else if (IOS_OTHER) {
      body = ver + `<p>Desde este navegador (o desde Safari):</p>
        <ol class="steps-list"><li><span>Toca el botón <b>Compartir</b> ${SHARE_SVG}, en la barra de direcciones o en el menú del navegador.</span></li>
        <li><span>Elige <b>«Añadir a pantalla de inicio»</b> ${PLUS_SVG}. Si no está, toca <b>«Más»</b> o baja en la lista.</span></li>${end}</ol>`;
    } else if (maj >= 26) {
      body = ver + `<ol class="steps-list">
        <li><span>${maj >= 27 && !IS_IPAD ? `Toca el botón ${MENU3_SVG} de tres rayas que está a la izquierda, dentro de la barra de la dirección (abajo).` : `Toca el botón ${HDOTS_SVG} que está a la derecha de la barra de la dirección${IS_IPAD ? " (arriba)" : " (abajo)"}.`}</span></li>
        <li><span>Toca <b>«Compartir»</b> ${SHARE_SVG}.</span></li>
        <li><span>Toca <b>«Ver más»</b> si hace falta, baja en la lista y elige <b>«Añadir a pantalla de inicio»</b> ${PLUS_SVG}.</span></li>${end}</ol>`;
    } else {
      body = ver + `<ol class="steps-list">
        <li><span>Toca el botón <b>Compartir</b> ${SHARE_SVG}${IS_IPAD ? ", arriba a la derecha." : ", en el centro de la barra de abajo. Si no ves la barra, desliza un poco la página hacia arriba."}</span></li>
        <li><span>Baja en la lista y elige <b>«Añadir a pantalla de inicio»</b> ${PLUS_SVG}.</span></li>${end}</ol>`;
    }
  } else if (IS_ANDROID) {
    body = `<p>En el móvil Android, con Chrome:</p><ol class="steps-list">
      <li><span>Toca el menú ${DOTS_SVG} (arriba a la derecha).</span></li>
      <li><span>Elige <b>«Añadir a pantalla de inicio»</b> o <b>«Instalar aplicación»</b>.</span></li>
      <li><span>Pulsa <span class="kbd">Instalar</span>. El icono aparecerá en tu pantalla de inicio.</span></li></ol>`;
  } else {
    body = `<p>Está pensada para el móvil o el iPad: abre este mismo enlace allí y sigue los pasos que salen.</p>
      <ol class="steps-list"><li><span>En el ordenador también se puede instalar con Chrome o Edge: busca el icono de instalar ${PLUS_SVG} a la derecha de la barra de direcciones.</span></li></ol>`;
  }
  openSheet("Instalar la app", `<div class="about"><img src="icon-192.png" alt="" width="56" height="56"><span class="hint" style="margin:0">Gratis, sin tienda y sin registrarse</span></div>${body}
    <p class="hint">Una vez instalada se abre a pantalla completa, funciona sin conexión y se actualiza sola.</p>`,
    deferredPrompt ? `<button class="btn primary block" id="inst-now">Instalar ahora</button>` : null);
}

/* ===================== ACTUALIZACIÓN AUTOMÁTICA ===================== */
const NOV_ICO = { "📷": "camara", "✏": "lapiz", "▦": "rejilla", "🩹": "recarga", "✨": "chispas", "🔒": "candado" };
const novLi = t => { const m = /^(\S+)\s+([\s\S]*)$/.exec(t); const k = m && NOV_ICO[m[1].replace(/\uFE0F/g, "")]; return k ? `<li>${ico(k)}<span>${m[2]}</span></li>` : `<li><span>${t}</span></li>`; };
function verNovedades(desde) {
  const todas = NOVEDADES.filter(([v]) => !desde || verCmp(v, desde) > 0); if (!todas.length) return;
  openSheet(desde ? "¡La app se ha actualizado!" : "Novedades", `<div class="nov">${todas.slice(0, 4).map(([v, items]) => `<h3>Versión ${v}</h3><ul>${items.map(novLi).join("")}</ul>`).join("")}</div>`);
}
const EN_WEB = /\.github\.io$/.test(location.hostname) || location.hostname === "localhost";
let actPendiente = false;
// Nunca se recarga calcando, con una ventana abierta ni con el cursor en un campo
function seguroRecargar() {
  if (enCalco) return false;
  if (!$("#sheet").hidden) return false;
  const a = document.activeElement; if (a && /^(TEXTAREA|INPUT)$/.test(a.tagName)) return false;
  return true;
}
function actualizar() {
  if (!seguroRecargar()) { actPendiente = true; return; }
  savePref(); $("#barra-act").hidden = false;
  setTimeout(() => location.replace(location.pathname + "?u=" + Date.now()), 900);
}
let lastCheck = 0;
async function buscarVersion(force) {
  if (!EN_WEB) return null;
  if (!force && Date.now() - lastCheck < 4000) return null;
  lastCheck = Date.now();
  try {
    let v = null;
    try { const j = await (await fetch("version.json?v=" + Date.now(), { cache: "no-store" })).json(); v = (j && typeof j.version === "string" && j.version) || null; } catch (_) {}
    if (!v) { const txt = await (await fetch(location.pathname + "?v=" + Date.now(), { cache: "no-store" })).text(); const m = txt.match(/name="app-version" content="([^"]+)"/); v = m && m[1]; }
    if (v && verCmp(v, VERSION) > 0) { actualizar(); return v; } return v ? VERSION : null;
  } catch (e) { return null; }
}
setInterval(() => { if (actPendiente && seguroRecargar()) { actPendiente = false; actualizar(); } }, 3000);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") buscarVersion(); else savePref(); });
setInterval(buscarVersion, 90 * 1000);
addEventListener("focus", () => buscarVersion());
addEventListener("pageshow", () => buscarVersion());
addEventListener("pagehide", savePref);

/* ===================== ARRANQUE ===================== */
$("#c-salir .ic").innerHTML = IC.salir; $("#c-ayuda .ic").innerHTML = IC.ayuda; $("#c-bloq .ic").innerHTML = IC.candado; $("#c-desbloq .ic").innerHTML = IC.abierto;
if (/[?&]u=/.test(location.search)) history.replaceState(null, "", location.pathname);
if (history.state && history.state.calco) history.replaceState(null, "");
render();
(function () { const vista = store.get("calco-version", null); store.set("calco-version", VERSION); if (vista && verCmp(VERSION, vista) > 0) setTimeout(() => verNovedades(vista), 600); })();
if (/[?&]instalar\b/.test(location.search) && !isStandalone()) { history.replaceState(null, "", location.pathname); setTimeout(openInstall, 400); }
DB.abrir().then(() => DB.get("ultima")).then(u => {
  if (u && u.blob instanceof Blob) { ULTIMA = u; ULTIMA_URL = URL.createObjectURL(u.blob); if (!enCalco && $("#sheet").hidden) render(); }
});
buscarVersion();
if (EN_WEB && "serviceWorker" in navigator) { addEventListener("load", () => navigator.serviceWorker.register("sw.js").then(r => r.update()).catch(() => {})); }
