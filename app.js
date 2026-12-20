/* Calco · Dibuja una foto mirando la cámara. © 2026 Carlos Moreno Otto. Todos los derechos reservados. */
"use strict";
const VERSION = "2.0";
// La más nueva arriba; frases cortas con un emoji delante.
const NOVEDADES = [
  ["2.0", [
    "✏️ Líneas más limpias con fotos de verdad: sin las rayitas del suelo, las hojas o el ruido, y rectas más rectas.",
    "▦ Línea doble (oscura con borde claro), que se ve sobre el papel y sobre tu mano.",
    "📷 Modo «Manchas» (la foto en 2 a 5 tonos) y «Por etapas»: encaje, contornos, detalle y sombras.",
    "🔒 Bloqueada, siguen a mano la opacidad, «Ver papel» y el parpadeo.",
    "✨ Tus últimas seis fotos, cada una con su sitio y sus ajustes; marcas en las esquinas; recortar con la forma de tu hoja; elegir cámara, zoom y linterna si el móvil lo permite; guardar o imprimir las líneas.",
    "🩹 Arreglos: letra de los botones, girar la pantalla, botón «atrás», cámara que se corta y todas las ayudas a la vista."
  ]],
  ["1.0", [
    "📷 Primera versión: eliges una foto y sale encima de la cámara, medio transparente, para dibujarla en tu papel mirando la pantalla.",
    "✏️ Tres maneras de verla: la foto tal cual, «A lápiz» o solo los «Contornos», con mandos de detalle y grosor.",
    "▦ Ayudas: cuadrícula, espejo, parpadeo, «Ver mi papel», girar, línea negra o blanca y «Bloquear» para no moverla sin querer."
  ]]
];

/* ===================== UTILIDADES ===================== */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const num = (v, d, a, b) => (typeof v === "number" && isFinite(v)) ? clamp(v, a, b) : d;
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
};
function verCmp(a, b) { const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; }
let toastT = 0;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2800); }
// Huella de esta versión del código (para pedir el trabajador y sus archivos de la misma versión)
const HUELLA = ((document.currentScript && document.currentScript.src || "").match(/[?&]r=([^&]+)/) || [])[1] || "0";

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
  lineaNegra: SV('<path d="M4 18c4-10 8 2 16-10" stroke-width="3"/>'),
  lineaBlanca: SV('<path d="M4 18c4-10 8 2 16-10" stroke-width="4.5"/><path d="M4 18c4-10 8 2 16-10" stroke-width="2" stroke="var(--tile-bg,#0c1214)"/>'),
  lineaDoble: SV('<path d="M4 18c4-10 8 2 16-10" stroke-width="5" stroke-opacity=".45"/><path d="M4 18c4-10 8 2 16-10" stroke-width="2"/>'),
  marcas: SV('<path d="M3 6h6M6 3v6M15 6h6M18 3v6M3 18h6M6 15v6M15 18h6M18 15v6"/>'),
  mas: SV('<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>'),
  plegar: SV('<path d="M6 9l6 6 6-6"/>'),
  desplegar: SV('<path d="M6 15l6-6 6 6"/>'),
  movil: SV('<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>'),
  mail: SV('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6l8.5 7 8.5-7"/>'),
  recarga: SV('<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v4.5h-4.5"/>'),
  chispas: SV('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>'),
  papelera: SV('<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>'),
  lapiz: SV('<path d="M4 20l1.2-4.6L16.5 4.1a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8z"/><path d="M14.5 6l3.5 3.5"/>'),
  ejemplo: SV('<path d="M4 20V10l5-4 5 4v10M14 20V12h6v8M3 20h18"/><path d="M8 20v-4h2v4"/>'),
  recorte: SV('<path d="M6 2v16h16"/><path d="M2 6h16v16"/>'),
  guardar: SV('<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/>'),
  imprimir: SV('<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>'),
  linterna: SV('<path d="M8 3h8v4l-2 4v10h-4V11L8 7z"/><path d="M12 14v2"/>'),
  x: SV('<path d="M6 6l12 12M18 6L6 18"/>')
};
const ico = k => `<span class="ic" aria-hidden="true">${IC[k] || ""}</span>`;

/* ===================== PREFERENCIAS ===================== */
const MODOS = [["foto", "Foto"], ["lapiz", "A lápiz"], ["contorno", "Contornos"], ["manchas", "Manchas"]];
const REJILLAS = [0, 3, 4, 6, 8];
const COLORES = [["doble", "doble"], ["negro", "negra"], ["blanco", "blanca"]];
const PARAMS = {
  lapiz: [["detalle", "Detalle", 1, 10], ["grosor", "Grosor", 1, 5]],
  contorno: [["detalle", "Detalle", 1, 10], ["grosor", "Grosor", 1, 5]],
  manchas: [["tonos", "Tonos", 2, 5], ["suave", "Suavizado", 1, 5]]
};
const ETAPAS = [
  ["encaje", "Encaje", "Solo las líneas grandes, para situar las cosas.", { modo: "contorno", detalle: 2, grosor: 3 }],
  ["contornos", "Contornos", "Las formas principales.", { modo: "contorno", detalle: 5, grosor: 2 }],
  ["detalle", "Detalle", "Ventanas, rejas y adornos, con línea fina.", { modo: "contorno", detalle: 9, grosor: 1 }],
  ["sombras", "Sombras", "La foto en tres tonos, para sombrear.", { modo: "manchas", tonos: 3, suave: 3 }]
];
const HOJAS = [["toda", "Toda la foto", 0], ["vertical", "Vertical (A4, A5)", 1 / Math.SQRT2], ["apaisada", "Apaisada (A4, A5)", Math.SQRT2], ["cuadrada", "Cuadrada", 1]];
const MAX_FOTOS = 6;
const PREF0 = store.get("calco-pref", {}) || {};
function leePref() {
  const p = PREF0;
  return {
    fs: [0.9, 1, 1.15, 1.3].includes(p.fs) ? p.fs : 1,
    theme: ["auto", "light", "dark"].includes(p.theme) ? p.theme : "auto",
    op: num(p.op, 55, 5, 100),
    color: COLORES.some(c => c[0] === p.color2) ? p.color2 : "doble",
    grid: REJILLAS.includes(p.grid) ? p.grid : 0,
    espejo: p.espejo === true,
    marcas: p.marcas === true,
    panel: p.panel !== false,
    cam: typeof p.cam === "string" ? p.cam : "",
    zoom: num(p.zoom, 0, 0, 100),
    ejemplo: (p.ejemplo && typeof p.ejemplo === "object") ? p.ejemplo : null
  };
}
let PREF = leePref();
function savePref() { const o = Object.assign({}, PREF, { color2: PREF.color }); delete o.color; store.set("calco-pref", o); }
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

/* ===================== FOTOS GUARDADAS (IndexedDB) ===================== */
const DB = {
  db: null,
  abrir() { return new Promise(res => { try { const r = indexedDB.open("calco", 1); r.onupgradeneeded = () => r.result.createObjectStore("fotos"); r.onsuccess = () => { this.db = r.result; res(true); }; r.onerror = () => res(false); } catch (e) { res(false); } }); },
  op(modo, fn) { return new Promise(res => { if (!this.db) return res(null); try { const st = this.db.transaction("fotos", modo).objectStore("fotos"); const q = fn(st); q.onsuccess = () => res(q.result == null ? null : q.result); q.onerror = () => res(null); } catch (e) { res(null); } }); },
  put(k, v) { return this.op("readwrite", s => s.put(v, k)); },
  del(k) { return this.op("readwrite", s => s.delete(k)); },
  todas() { return new Promise(res => { if (!this.db) return res([]); const out = []; try { const q = this.db.transaction("fotos", "readonly").objectStore("fotos").openCursor(); q.onsuccess = () => { const c = q.result; if (c) { out.push([c.key, c.value]); c.continue(); } else res(out); }; q.onerror = () => res(out); } catch (e) { res(out); } }); }
};
let FOTOS = [];            // las fotos guardadas, la más reciente primero
const MINI = new Map();    // id → dirección de la miniatura
function nuevaFicha(id, nombre, blob) { return { id, nombre, fecha: Date.now(), blob, tr: null, modo: "contorno", detalle: 5, grosor: 2, tonos: 3, suave: 3, recorte: null, hoja: "toda" }; }
function limpiaFicha(f) {
  const d = nuevaFicha(f.id, f.nombre, f.blob); const t = f.tr && typeof f.tr === "object" ? f.tr : null;
  return Object.assign(d, {
    fecha: num(f.fecha, Date.now(), 0, 1e15),
    tr: t ? { x: num(t.x, 0, -1e4, 1e4), y: num(t.y, 0, -1e4, 1e4), s: num(t.s, 1, 0.05, 20), r: num(t.r, 0, -1e3, 1e3) } : null,
    modo: MODOS.some(m => m[0] === f.modo) ? f.modo : d.modo,
    detalle: Math.round(num(f.detalle, d.detalle, 1, 10)), grosor: Math.round(num(f.grosor, d.grosor, 1, 5)),
    tonos: Math.round(num(f.tonos, 3, 2, 5)), suave: Math.round(num(f.suave, 3, 1, 5)),
    recorte: f.recorte && typeof f.recorte === "object" ? { x: num(f.recorte.x, 0, 0, 1), y: num(f.recorte.y, 0, 0, 1), w: num(f.recorte.w, 1, 0.02, 1), h: num(f.recorte.h, 1, 0.02, 1) } : null,
    hoja: HOJAS.some(h => h[0] === f.hoja) ? f.hoja : "toda"
  });
}
async function cargaFotos() {
  await DB.abrir();
  const todas = await DB.todas();
  for (const [k, v] of todas) {
    if (k === "ultima" && v && v.blob instanceof Blob) {
      // De la 1.0: una sola foto, con el sitio y los ajustes en las preferencias
      const f = limpiaFicha(Object.assign({}, PREF0, { id: "f" + (v.fecha || Date.now()), nombre: v.nombre || "Foto", fecha: v.fecha, blob: v.blob, tr: PREF0.tr }));
      await DB.put(f.id, f); await DB.del("ultima"); FOTOS.push(f);
    } else if (v && v.blob instanceof Blob && typeof v.id === "string") FOTOS.push(limpiaFicha(v));
  }
  FOTOS.sort((a, b) => b.fecha - a.fecha);
}
function miniatura(f) { if (!MINI.has(f.id)) MINI.set(f.id, URL.createObjectURL(f.blob)); return MINI.get(f.id); }
function olvidaMini(id) { const u = MINI.get(id); if (u) { URL.revokeObjectURL(u); MINI.delete(id); } }
async function borraFoto(id) { FOTOS = FOTOS.filter(f => f.id !== id); olvidaMini(id); await DB.del(id); }
let guardaT = 0;
// Guarda la foto en curso (su sitio y sus ajustes) y las preferencias, poco después del último cambio
function guardaPronto() { clearTimeout(guardaT); guardaT = setTimeout(guardaYa, 400); }
function guardaYa() {
  clearTimeout(guardaT); savePref();
  if (!A) return;
  if (A.id === "ejemplo") { const o = Object.assign({}, A); delete o.blob; PREF.ejemplo = o; savePref(); }
  else if (A.blob) DB.put(A.id, A);
}

/* ===================== IMAGEN Y CAPA PARA CALCAR ===================== */
const MAXL = 1600;          // lado largo de la foto de trabajo
let A = null;               // la foto en curso (su ficha)
let ORIG = null;            // la foto entera reducida
let BASE = null;            // lo que se calca: la foto, o su recorte
let GRIS = null;            // Float32Array con BASE en gris
let BASE_ID = "", baseN = 0;
let CAPA = null, CAPA_N = 0;  // lo que se dibuja encima (foto, lápiz, contornos o manchas) y cuántas veces se ha hecho
let RES = null;             // lo último calculado
function cargaImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("No se ha podido abrir la imagen")); i.src = src; }); }
function aCanvas(img) {
  const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
  if (!w0 || !h0) throw new Error("Imagen vacía");
  const k = Math.min(1, MAXL / Math.max(w0, h0));
  const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
  const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
function construyeBase() {
  let c = ORIG; const r = A.recorte;
  if (r) {
    const sx = Math.round(r.x * ORIG.width), sy = Math.round(r.y * ORIG.height), sw = Math.max(1, Math.round(r.w * ORIG.width)), sh = Math.max(1, Math.round(r.h * ORIG.height));
    c = document.createElement("canvas"); c.width = sw; c.height = sh; c.getContext("2d").drawImage(ORIG, sx, sy, sw, sh, 0, 0, sw, sh);
  }
  BASE = c; CAPA = null; RES = null; BASE_ID = A.id + "#" + (++baseN);
  const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, n = c.width * c.height, g = new Float32Array(n);
  for (let i = 0, j = 0; i < n; i++, j += 4) g[i] = d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114;
  GRIS = g; mandaFoto();
}

/* ----- Las líneas se calculan en segundo plano (trabajo.js) para no parar la pantalla ----- */
let OBR = null, pidN = 0, calcT = 0;
function iniObrero() {
  try { OBR = new Worker("trabajo.js?r=" + HUELLA); OBR.onmessage = recibe; OBR.onerror = () => { OBR = null; mandaFoto(); rehaceCapa(); }; } catch (e) { OBR = null; }
}
function mandaFoto() {
  if (!GRIS) return;
  if (OBR) OBR.postMessage({ tipo: "foto", id: BASE_ID, G: GRIS.buffer.slice(0), w: BASE.width, h: BASE.height });
  else if (window.LINEAS) LINEAS.pon(BASE_ID, GRIS, BASE.width, BASE.height);
}
function rehaceCapa() {
  if (!BASE) return;
  const pid = ++pidN;
  if (A.modo === "foto") { clearTimeout(calcT); RES = null; CAPA = BASE; CAPA_N++; estado(""); sucio(); return; }
  const o = { modo: A.modo, detalle: A.detalle, grosor: A.grosor, tonos: A.tonos, suave: A.suave };
  clearTimeout(calcT); calcT = setTimeout(() => { if (pid === pidN) estado("Calculando las líneas…"); }, 250);
  if (OBR) OBR.postMessage({ tipo: "capa", pid, id: BASE_ID, o });
  else setTimeout(() => { if (pid !== pidN || !window.LINEAS) return; if (LINEAS.id() !== BASE_ID) mandaFoto(); recibe({ data: Object.assign({ pid }, LINEAS.calcula(o)) }); }, 0);
}
function recibe(e) {
  const m = e.data; if (!m || m.pid !== pidN) return;
  if (m.falta) { mandaFoto(); rehaceCapa(); return; }
  clearTimeout(calcT); estado(""); RES = m; CAPA = compone(RES, PREF.color); CAPA_N++; sucio();
}
// Pinta lo calculado: líneas (negra, blanca, doble o gris para imprimir) o manchas de gris
function compone(r, color) {
  const { w, h } = r, n = w * h, c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d"), img = x.createImageData(w, h), d = img.data;
  if (r.nivel) {
    const t = r.tonos, m = Math.max(1, t - 2), G = [], AL = [];
    for (let q = 0; q < t; q++) { G[q] = q === t - 1 ? 255 : 20 + q * 100 / m; AL[q] = q === t - 1 ? 0 : 230 - q * 80 / m; }
    for (let i = 0, j = 0; i < n; i++, j += 4) { const q = r.nivel[i]; d[j] = d[j + 1] = d[j + 2] = G[q]; d[j + 3] = AL[q]; }
  } else {
    const a = r.alfa, hl = r.halo;
    for (let i = 0, j = 0; i < n; i++, j += 4) {
      if (color === "doble") {
        const aa = a[i] / 255, ah = hl[i] / 255 * 0.85, out = aa + ah * (1 - aa);
        d[j] = d[j + 1] = d[j + 2] = out ? (16 * aa + 255 * ah * (1 - aa)) / out : 0; d[j + 3] = out * 255;
      } else { d[j] = d[j + 1] = d[j + 2] = color === "blanco" ? 255 : color === "gris" ? 130 : 16; d[j + 3] = a[i]; }
    }
  }
  x.putImageData(img, 0, 0); return c;
}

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
  x.fillStyle = "#adadad"; x.fillRect(420, 330, 360, 270);
  x.fillStyle = "#bdbdbd"; x.fillRect(540, 170, 120, 430);
  x.fillStyle = "#8c8c8c"; x.beginPath(); x.arc(600, 170, 60, Math.PI, 0); x.fill();
  x.strokeStyle = "#555"; x.lineWidth = 8; x.beginPath(); x.moveTo(600, 110); x.lineTo(600, 60); x.moveTo(582, 78); x.lineTo(618, 78); x.stroke();
  x.fillStyle = "#4a4a4a"; x.beginPath(); x.moveTo(570, 600); x.lineTo(570, 500); x.arc(600, 500, 30, Math.PI, 0); x.lineTo(630, 600); x.fill();
  x.beginPath(); x.arc(600, 260, 26, 0, Math.PI * 2); x.fill();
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
  <li><span>Toca <b>Bloquear</b> y dibuja mirando la pantalla: verás tu mano y el lápiz debajo de la foto. Bloqueada, sigues teniendo la opacidad, «Ver papel» y el parpadeo.</span></li>
</ol>`;
const CONSEJOS = `<ul class="consejos">
  <li>Mucha luz, que venga de lado y no deje la sombra del móvil sobre la hoja.</li>
  <li>Activa <b>Marcas</b> y marca a lápiz las cuatro cruces en tu papel: si el móvil se mueve, desbloquea y vuelve a encajarlas.</li>
  <li>Ve <b>por etapas</b> (en «Más»): primero el encaje con las líneas grandes, luego contornos, detalle y sombras.</li>
  <li>«Ver papel» (mantenlo pulsado) o «Parpadeo» te dejan ver lo que llevas hecho.</li>
</ul>`;
const fecha = t => new Date(t).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
const nombreModo = m => (MODOS.find(x => x[0] === m) || MODOS[0])[1];
function vistaPortada() {
  const lista = FOTOS.length ? `<h2 class="h-fotos">Tus fotos</h2><ul class="fotos">${FOTOS.map(f => `<li>
      <button class="btn ultima" data-abre="${esc(f.id)}"><img src="${miniatura(f)}" alt=""><span>${esc(f.nombre)}<small>${fecha(f.fecha)} · ${esc(nombreModo(f.modo))}${f.recorte ? " · recortada" : ""} · con su sitio</small></span></button>
      <button class="btn borra" data-borra="${esc(f.id)}" aria-label="Borrar ${esc(f.nombre)}">${IC.x}</button></li>`).join("")}</ul>` : "";
  return `<div class="cab"><img class="logo" src="icon-192.png" alt="" width="48" height="48"><h1 id="titulo" tabindex="-1">Calco</h1>
    <button class="btn" id="p-ajustes">${IC.ajustes}Ajustes</button></div>
  <p class="sub">Dibuja una foto en tu papel mirando la cámara: la foto sale encima, medio transparente, y tú sigues sus líneas con el lápiz.</p>
  ${installBannerHTML()}
  <div class="card"><div class="acciones">
    <button class="btn primary big block" id="p-foto">${IC.foto}Elegir una foto</button>
    ${lista}
    <button class="btn block" id="p-ejemplo">${IC.ejemplo}Probar con un ejemplo</button>
  </div>
  <input type="file" id="p-file" accept="image/*" hidden></div>
  <div class="card"><h2 style="margin-top:0">Cómo se coloca</h2>${DIBUJO_COLOCAR}${PASOS}
  <h3>Consejos</h3>${CONSEJOS}</div>
  <p class="foot">Versión ${VERSION} · © 2026 Carlos Moreno Otto · Las fotos no salen de tu móvil.</p>`;
}
function render(foco) {
  $("#app").innerHTML = vistaPortada();
  if (foco) { const t = $("#titulo"); t && t.focus({ preventScroll: true }); }
}

/* ===================== PANTALLA DE CALCAR ===================== */
const cv = $("#lienzo"), ctx = cv.getContext("2d"), video = $("#cam"), CAL = $("#calco");
let W = 0, H = 0, DPR = 1, ANG = 0, STREAM = null, camOK = false, enCalco = false, bloqueado = false, verPapel = false;
let parpadeo = false, faseOculta = false, parpT = 0, wakeLock = null, pidePinta = false, CAPS = {}, CAMS = [], linterna = false;
function fit() { if (!BASE) return 1; return Math.min(W / BASE.width, H / BASE.height) * 0.9; }
function angulo() { const o = screen.orientation; return o && typeof o.angle === "number" ? o.angle : (typeof window.orientation === "number" ? window.orientation : 0); }
// Mide la pantalla. Si cambia (al girarla), la foto conserva su tamaño y su sitio sobre el papel.
function mide(compensa) {
  const oW = W, oFit = fit(), oAng = ANG;
  DPR = Math.min(window.devicePixelRatio || 1, 3); W = CAL.clientWidth || innerWidth; H = CAL.clientHeight || innerHeight; ANG = angulo();
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  if (compensa && oW && A && A.tr && BASE) {
    const t = A.tr; t.s = clamp(t.s * oFit / fit(), 0.05, 20);
    const d = ((ANG - oAng) % 360 + 360) % 360;
    if (d) {
      // Al girar la pantalla, la imagen de la cámara gira con ella: la foto gira lo mismo alrededor del centro
      const th = -d * Math.PI / 180, c = Math.cos(th), s = Math.sin(th), x = t.x, y = t.y;
      t.x = x * c - y * s; t.y = x * s + y * c; t.r += th;
      toast("Has girado la pantalla: comprueba que la foto sigue encajada.");
    }
    guardaPronto();
  }
  sucio();
}
function sucio() { if (pidePinta) return; pidePinta = true; requestAnimationFrame(() => { pidePinta = false; pinta(); }); }
function pinta() {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
  if (!CAPA || !enCalco || !A || !A.tr) return;
  const vis = !verPapel && !(parpadeo && faseOculta);
  if (!vis) return;
  const t = A.tr, k = fit() * t.s, w = CAPA.width, h = CAPA.height;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.translate(W / 2 + t.x, H / 2 + t.y); ctx.rotate(t.r); ctx.scale(PREF.espejo ? -k : k, k);
  ctx.globalAlpha = PREF.op / 100; ctx.imageSmoothingQuality = "high";
  ctx.drawImage(CAPA, -w / 2, -h / 2);
  ctx.globalAlpha = 1;
  const x0 = -w / 2, y0 = -h / 2;
  const doble = () => { ctx.lineWidth = 3.4 / k; ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.stroke(); ctx.lineWidth = 1.5 / k; ctx.strokeStyle = "rgba(0,0,0,.9)"; ctx.stroke(); };
  if (PREF.grid) {
    // Cuadrícula de casillas cuadradas, con trazo doble (claro y oscuro) para verse sobre cualquier fondo
    const paso = Math.max(w, h) / PREF.grid;
    ctx.beginPath();
    for (let xx = 0; xx <= w + 0.5; xx += paso) { ctx.moveTo(x0 + xx, y0); ctx.lineTo(x0 + xx, y0 + h); }
    for (let yy = 0; yy <= h + 0.5; yy += paso) { ctx.moveTo(x0, y0 + yy); ctx.lineTo(x0 + w, y0 + yy); }
    ctx.rect(x0, y0, w, h); doble();
  }
  if (PREF.marcas) {
    // Cruces en las cuatro esquinas, para marcarlas a lápiz en el papel y volver a encajar la foto
    const L = Math.min(w, h) * 0.06; ctx.beginPath();
    for (const [cx, cy] of [[x0, y0], [-x0, y0], [x0, -y0], [-x0, -y0]]) { ctx.moveTo(cx - L, cy); ctx.lineTo(cx + L, cy); ctx.moveTo(cx, cy - L); ctx.lineTo(cx, cy + L); }
    ctx.lineWidth = 5 / k; ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.stroke(); ctx.lineWidth = 2.2 / k; ctx.strokeStyle = "#000"; ctx.stroke();
  }
}
// El hueco que dejan libre la barra de arriba y el panel
function zona() {
  let x0 = 0, y0 = 0, x1 = W, y1 = H;
  const tp = $(".c-top").getBoundingClientRect(); if (tp.height && !bloqueado) y0 = tp.bottom;
  const p = (bloqueado ? $("#c-tira") : $("#c-panel")).getBoundingClientRect();
  if (p.width && p.height) { if (p.left > W * 0.3 && p.top < 10) x1 = p.left; else y1 = Math.min(y1, p.top); }
  return { x0, y0, x1: Math.max(x0 + 50, x1), y1: Math.max(y0 + 50, y1) };
}
// Ajusta la foto al hueco libre, centrada, con el giro que tenga
function coloca() {
  if (!BASE) return;
  const z = zona(), r = A.tr ? A.tr.r : 0, c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r));
  const bw = BASE.width * c + BASE.height * s, bh = BASE.width * s + BASE.height * c;
  const k = Math.min((z.x1 - z.x0) / bw, (z.y1 - z.y0) / bh) * 0.94;
  A.tr = { x: (z.x0 + z.x1) / 2 - W / 2, y: (z.y0 + z.y1) / 2 - H / 2, s: clamp(k / fit(), 0.05, 20), r };
  sucio(); guardaPronto();
}
const tile = (acc, icono, texto, extra = "") => `<button class="cbtn tile" data-acc="${acc}" ${extra}>${ico(icono)}<span>${texto}</span></button>`;
function panelHTML() {
  if (!PREF.panel) return `<div class="c-mini"><button class="cbtn" data-acc="mostrar" id="c-mostrar" aria-expanded="false">${ico("desplegar")}Mostrar controles</button></div>`;
  const lin = A.modo === "lapiz" || A.modo === "contorno", ps = PARAMS[A.modo] || [];
  const col = PREF.color, icCol = col === "doble" ? "lineaDoble" : col === "blanco" ? "lineaBlanca" : "lineaNegra";
  const zoom = CAPS.zoom && CAPS.zoom.max > CAPS.zoom.min ? `<div class="c-fila"><label for="c-zoom">Zoom</label><input type="range" id="c-zoom" min="${CAPS.zoom.min}" max="${CAPS.zoom.max}" step="${CAPS.zoom.step || 0.1}" value="${PREF.zoom || CAPS.zoom.min}"><output id="c-zoom-v" for="c-zoom">${(+(PREF.zoom || CAPS.zoom.min)).toFixed(1).replace(".", ",")}×</output></div>` : "";
  return `<div class="c-fila"><label for="c-op">Opacidad</label><input type="range" id="c-op" data-op min="5" max="100" step="1" value="${PREF.op}" aria-valuetext="Se ve la foto al ${PREF.op} %"><output class="op-v" for="c-op">${PREF.op} %</output>
    <button class="cbtn solo" data-acc="ocultar" id="c-ocultar" aria-expanded="true" aria-label="Ocultar controles">${ico("plegar")}</button></div>
  <div class="c-seg" role="group" aria-label="Cómo se ve la foto">${MODOS.map(m => `<button data-modo="${m[0]}" aria-pressed="${A.modo === m[0]}">${m[1]}</button>`).join("")}</div>
  ${ps.length ? `<div class="c-params">${ps.map(([k, l, a, b]) => `<div class="c-par" role="group" aria-labelledby="l-${k}"><span class="c-par-l" id="l-${k}">${l}</span>
    <button class="cbtn solo" data-campo="${k}" data-d="-1" aria-label="Menos ${l.toLowerCase()}" ${A[k] <= a ? "disabled" : ""}>−</button>
    <output id="v-${k}" aria-live="polite">${A[k]}</output>
    <button class="cbtn solo" data-campo="${k}" data-d="1" aria-label="Más ${l.toLowerCase()}" ${A[k] >= b ? "disabled" : ""}>+</button></div>`).join("")}</div>` : ""}
  ${zoom}
  <div class="c-herr" role="toolbar" aria-label="Ayudas">
    ${tile("papel", "ojo", "Ver papel", 'data-papel aria-pressed="false" title="Mantén pulsado para ver tu papel"')}
    ${tile("parp", "parpadeo", "Parpadeo", `aria-pressed="${parpadeo}"`)}
    ${tile("grid", "rejilla", PREF.grid ? `Cuadrícula ${PREF.grid}×${PREF.grid}` : "Cuadrícula", `aria-pressed="${PREF.grid > 0}"`)}
    ${tile("marcas", "marcas", "Marcas", `aria-pressed="${PREF.marcas}"`)}
    ${tile("espejo", "espejo", "Espejo", `aria-pressed="${PREF.espejo}"`)}
    ${lin ? tile("color", icCol, "Línea", `aria-label="Línea ${COLORES.find(c => c[0] === col)[1]}"`) : ""}
    ${tile("girar", "girar", "Girar 90°")}
    ${tile("centrar", "centrar", "Centrar")}
    ${tile("otra", "foto", "Otra foto")}
    ${tile("mas", "mas", "Más")}
  </div>`;
}
function pintaPanel(foco) {
  const p = $("#c-panel"); p.innerHTML = panelHTML(); p.classList.toggle("plegado", !PREF.panel);
  if (foco) { const e = p.querySelector(foco); e && e.focus({ preventScroll: true }); }
}
function estado(msg) { $("#c-estado").textContent = msg || ""; }
function colorBarra(oscuro) { $$('meta[name="theme-color"]').forEach(m => { if (!m.dataset.orig) m.dataset.orig = m.content; m.content = oscuro ? "#000000" : m.dataset.orig; }); }
async function abreCalco() {
  if (!BASE) return;
  enCalco = true; bloqueado = false; verPapel = false;
  document.body.classList.add("calcando"); CAL.hidden = false; CAL.classList.remove("bloqueado"); colorBarra(true);
  if (!history.state || !history.state.calco) history.pushState({ calco: 1 }, "");
  mide(false); pintaPanel();
  if (!A.tr) { A.tr = { x: 0, y: 0, s: 1, r: 0 }; coloca(); }
  rehaceCapa(); sucio();
  $("#c-salir").focus({ preventScroll: true });
  await enciendeCam(); pideWake();
}
function cierraCalco(desdeHistoria) {
  if (!enCalco) return;
  enCalco = false; paraCam(); sueltaWake(); paraParpadeo(); guardaYa(); colorBarra(false);
  CAL.hidden = true; document.body.classList.remove("calcando"); $("#c-aviso").hidden = true; estado("");
  if (!desdeHistoria && history.state && history.state.calco) history.back();
  render(); const b = $(`[data-abre="${A && A.id}"]`) || $("#p-foto"); b && b.focus();
}

/* ----- Cámara ----- */
let encendiendo = false, reintentos = 0;
async function enciendeCam() {
  if (encendiendo) return; encendiendo = true;
  paraCam(); camOK = false; CAL.classList.remove("sin-cam");
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { falloCam("Este navegador no deja usar la cámara."); return; }
    estado("Encendiendo la cámara…");
    const tam = { width: { ideal: 1920 }, height: { ideal: 1080 } };
    let s;
    try { s = await navigator.mediaDevices.getUserMedia({ audio: false, video: Object.assign(PREF.cam ? { deviceId: { exact: PREF.cam } } : { facingMode: { ideal: "environment" } }, tam) }); }
    catch (e) {
      if (!PREF.cam || !/Overconstrained|NotFound/.test(e && e.name)) throw e;
      PREF.cam = ""; savePref(); s = await navigator.mediaDevices.getUserMedia({ audio: false, video: Object.assign({ facingMode: { ideal: "environment" } }, tam) });
    }
    if (!enCalco) { s.getTracks().forEach(t => t.stop()); return; }
    STREAM = s; video.srcObject = s; try { await video.play(); } catch (e) {}
    const tr = s.getVideoTracks()[0];
    if (tr) tr.addEventListener("ended", camCortada);
    const antes = !!(CAPS.zoom); CAPS = (tr && tr.getCapabilities) ? (tr.getCapabilities() || {}) : {}; linterna = false;
    if (PREF.zoom && CAPS.zoom) aplicaCam({ zoom: clamp(PREF.zoom, CAPS.zoom.min, CAPS.zoom.max) });
    try { CAMS = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === "videoinput" && d.deviceId); } catch (e) { CAMS = []; }
    if (antes !== !!CAPS.zoom && !bloqueado) pintaPanel();
    camOK = true; reintentos = 0; $("#c-aviso").hidden = true; estado("");
    if (!store.get("calco-visto", 0)) { store.set("calco-visto", 1); toast("Mueve la foto con un dedo; con dos, cambia el tamaño y gírala."); }
  } catch (e) {
    const n = e && e.name;
    falloCam(n === "NotAllowedError" || n === "SecurityError" ? "No hay permiso para usar la cámara." : n === "NotFoundError" || n === "OverconstrainedError" ? "No se encuentra ninguna cámara." : n === "NotReadableError" ? "La cámara la está usando otra app." : "No se ha podido encender la cámara.");
  } finally { encendiendo = false; }
}
// El sistema puede cortar la cámara (una llamada, hacer una foto con «Otra foto»): se vuelve a encender sola
function camCortada() {
  if (!enCalco || document.visibilityState !== "visible") return;
  if (++reintentos > 3) { falloCam("La cámara se ha cortado."); return; }
  estado("Volviendo a encender la cámara…"); setTimeout(enciendeCam, 400);
}
setInterval(() => {
  if (!enCalco || !STREAM || encendiendo || document.visibilityState !== "visible") return;
  const t = STREAM.getVideoTracks()[0]; if (!t || t.readyState === "ended") camCortada();
}, 2500);
function aplicaCam(c) { const t = STREAM && STREAM.getVideoTracks()[0]; if (!t || !t.applyConstraints) return Promise.resolve(false); return t.applyConstraints({ advanced: [c] }).then(() => true, () => false); }
function falloCam(msg) {
  estado(""); CAL.classList.add("sin-cam");
  const a = $("#c-aviso");
  a.innerHTML = `<p><b>${esc(msg)}</b></p><p>Para dar permiso en el iPhone o el iPad: Ajustes › Apps › Safari › Cámara › Permitir (si la tienes instalada, vuelve a abrirla después). En Android, toca el candado de la barra de la dirección.</p><p>Mientras tanto puedes encajar la foto sobre un fondo blanco.</p>
    <div class="fila"><button class="cbtn" data-acc="reint">${ico("camara")}Reintentar</button><button class="cbtn" data-acc="sincam">Seguir sin cámara</button></div>`;
  a.hidden = false;
}
function paraCam() { if (STREAM) { STREAM.getTracks().forEach(t => { t.removeEventListener("ended", camCortada); t.stop(); }); STREAM = null; } video.srcObject = null; camOK = false; }
async function pideWake() { try { if ("wakeLock" in navigator && enCalco && document.visibilityState === "visible") { wakeLock = await navigator.wakeLock.request("screen"); } } catch (e) { wakeLock = null; } }
function sueltaWake() { try { wakeLock && wakeLock.release(); } catch (e) {} wakeLock = null; }
function paraParpadeo() { parpadeo = false; faseOculta = false; clearTimeout(parpT); }
function cicloParpadeo() { if (!parpadeo) return; faseOculta = !faseOculta; sucio(); parpT = setTimeout(cicloParpadeo, faseOculta ? 600 : 1300); }
function marcaPulsados() {
  $$('[data-acc="parp"]').forEach(b => b.setAttribute("aria-pressed", String(parpadeo)));
  $$("[data-op]").forEach(i => { i.value = PREF.op; i.setAttribute("aria-valuetext", `Se ve la foto al ${PREF.op} %`); });
  $$(".op-v").forEach(o => { o.textContent = PREF.op + " %"; });
}
function bloquea(si) {
  bloqueado = si; CAL.classList.toggle("bloqueado", si); $("#c-tira").hidden = !si;
  punteros.clear(); gesto = null; marcaPulsados();
  if (si) { $("#c-desbloq").focus({ preventScroll: true }); toast("Bloqueada: la foto ya no se mueve."); }
  else { pintaPanel(); $("#c-bloq").focus({ preventScroll: true }); toast("Desbloqueada."); }
}

/* ----- Gestos: un dedo mueve; dos cambian el tamaño y giran ----- */
const punteros = new Map(); let gesto = null;
function iniGesto() { gesto = { tr: Object.assign({}, A.tr), p: [...punteros.values()].map(o => ({ x: o.x, y: o.y })) }; }
function aplicaGesto() {
  const p = [...punteros.values()], g = gesto; if (!g || !p.length) return;
  const t = g.tr;
  if (p.length === 1 && g.p.length === 1) { A.tr.x = t.x + p[0].x - g.p[0].x; A.tr.y = t.y + p[0].y - g.p[0].y; }
  else if (p.length >= 2 && g.p.length >= 2) {
    const a0 = g.p[0], b0 = g.p[1], a = p[0], b = p[1];
    const c0x = (a0.x + b0.x) / 2, c0y = (a0.y + b0.y) / 2, cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
    const d0 = Math.hypot(b0.x - a0.x, b0.y - a0.y) || 1, d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const dr = Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(b0.y - a0.y, b0.x - a0.x);
    const s = clamp(t.s * d / d0, 0.05, 20), k = s / t.s;
    const ox = W / 2 + t.x - c0x, oy = H / 2 + t.y - c0y, cs = Math.cos(dr), sn = Math.sin(dr);
    A.tr = { x: cx + k * (ox * cs - oy * sn) - W / 2, y: cy + k * (ox * sn + oy * cs) - H / 2, s, r: t.r + dr };
  }
  sucio(); guardaPronto();
}
cv.addEventListener("pointerdown", e => {
  if (bloqueado || !enCalco || !A || !A.tr) return;
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  punteros.set(e.pointerId, { x: e.clientX, y: e.clientY }); iniGesto();
});
cv.addEventListener("pointermove", e => { if (!punteros.has(e.pointerId)) return; punteros.set(e.pointerId, { x: e.clientX, y: e.clientY }); aplicaGesto(); });
const finPuntero = e => { if (!punteros.has(e.pointerId)) return; punteros.delete(e.pointerId); iniGesto(); };
cv.addEventListener("pointerup", finPuntero); cv.addEventListener("pointercancel", finPuntero); cv.addEventListener("lostpointercapture", finPuntero);
cv.addEventListener("wheel", e => {
  if (bloqueado || !enCalco || !A || !A.tr) return; e.preventDefault();
  const t = A.tr, s = clamp(t.s * Math.exp(-e.deltaY * 0.0015), 0.05, 20), k = s / t.s;
  const ox = W / 2 + t.x - e.clientX, oy = H / 2 + t.y - e.clientY;
  A.tr = { x: e.clientX + ox * k - W / 2, y: e.clientY + oy * k - H / 2, s, r: t.r }; sucio(); guardaPronto();
}, { passive: false });
cv.addEventListener("keydown", e => {
  if (bloqueado || !A || !A.tr) return;
  const t = A.tr, paso = e.shiftKey ? 40 : 8; let hecho = true;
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
document.addEventListener("gesturestart", e => { if (enCalco) e.preventDefault(); });

/* ----- Controles de la pantalla de calcar ----- */
let zoomT = 0;
CAL.addEventListener("input", e => {
  const el = e.target;
  if (el.hasAttribute("data-op")) { PREF.op = +el.value; marcaPulsados(); sucio(); guardaPronto(); }
  else if (el.id === "c-zoom") { PREF.zoom = +el.value; $("#c-zoom-v").textContent = PREF.zoom.toFixed(1).replace(".", ",") + "×"; clearTimeout(zoomT); zoomT = setTimeout(() => aplicaCam({ zoom: PREF.zoom }), 60); guardaPronto(); }
});
function cambiaModo(o, foco) {
  Object.assign(A, o); guardaPronto(); rehaceCapa(); if (!bloqueado) pintaPanel(foco);
}
function accion(acc, b) {
  switch (acc) {
    case "salir": cierraCalco(); break;
    case "ayuda": abreAyuda(); break;
    case "bloq": bloquea(true); break;
    case "parp": parpadeo = !parpadeo; faseOculta = false; clearTimeout(parpT); if (parpadeo) parpT = setTimeout(cicloParpadeo, 1300); marcaPulsados(); sucio(); break;
    case "grid": { const i = REJILLAS.indexOf(PREF.grid); PREF.grid = REJILLAS[(i + 1) % REJILLAS.length]; savePref(); pintaPanel('[data-acc="grid"]'); sucio(); break; }
    case "marcas": PREF.marcas = !PREF.marcas; savePref(); pintaPanel('[data-acc="marcas"]'); sucio();
      if (PREF.marcas && !store.get("calco-marcas-visto", 0)) { store.set("calco-marcas-visto", 1); toast("Marca a lápiz las cuatro cruces en tu papel: si el móvil se mueve, vuelve a encajarlas."); } break;
    case "espejo": PREF.espejo = !PREF.espejo; savePref(); pintaPanel('[data-acc="espejo"]'); sucio(); break;
    case "color": { const i = COLORES.findIndex(c => c[0] === PREF.color); PREF.color = COLORES[(i + 1) % COLORES.length][0]; savePref(); if (RES) { CAPA = compone(RES, PREF.color); CAPA_N++; sucio(); } pintaPanel('[data-acc="color"]'); toast("Línea " + COLORES.find(c => c[0] === PREF.color)[1] + "."); break; }
    case "girar": A.tr.r = Math.round((A.tr.r + Math.PI / 2) / (Math.PI / 2)) * (Math.PI / 2); coloca(); break;
    case "centrar": A.tr.r = 0; coloca(); toast("Foto centrada."); break;
    case "otra": $("#c-file").click(); break;
    case "mas": abreMas(); break;
    case "ocultar": PREF.panel = false; savePref(); pintaPanel("#c-mostrar"); break;
    case "mostrar": PREF.panel = true; savePref(); pintaPanel("#c-ocultar"); break;
    case "reint": reintentos = 0; enciendeCam(); break;
    case "sincam": $("#c-aviso").hidden = true; cv.focus(); break;
    case "recortar": abreRecorte(); break;
    case "guardar-img": guardaLineas(false); break;
    case "imprimir": guardaLineas(true); break;
    case "linterna": aplicaCam({ torch: !linterna }).then(ok => { if (ok) { linterna = !linterna; b && b.setAttribute("aria-pressed", String(linterna)); } else toast("Este móvil no deja encender la linterna desde el navegador."); }); break;
    default:
      if (acc && acc.startsWith("etapa-")) { const e = ETAPAS.find(x => "etapa-" + x[0] === acc); if (e) { closeSheet(); cambiaModo(Object.assign({}, e[3])); toast(`Etapa: ${e[1]}. ${e[2]}`); } }
      else if (acc && acc.startsWith("cam-")) { PREF.cam = b.dataset.cam || ""; PREF.zoom = 0; savePref(); closeSheet(); reintentos = 0; enciendeCam(); }
  }
}
CAL.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || b.disabled) return;
  if (b.dataset.modo) { cambiaModo({ modo: b.dataset.modo }, `[data-modo="${b.dataset.modo}"]`); estado(""); return; }
  if (b.dataset.campo) {
    const k = b.dataset.campo, p = PARAMS[A.modo].find(x => x[0] === k); if (!p) return;
    const v = clamp(A[k] + (+b.dataset.d), p[2], p[3]); if (v === A[k]) return;
    cambiaModo({ [k]: v }, `[data-campo="${k}"][data-d="${b.dataset.d}"]`);
    const f = $(`[data-campo="${k}"][data-d="${b.dataset.d}"]`); if (f && f.disabled) { const o = $(`[data-campo="${k}"][data-d="${-b.dataset.d}"]`); o && o.focus(); }
    return;
  }
  const acc = b.dataset.acc || ({ "c-salir": "salir", "c-ayuda": "ayuda", "c-bloq": "bloq" })[b.id];
  if (acc) accion(acc, b);
});
// «Ver papel»: mientras se mantiene pulsado, se esconde la foto
const papelOn = e => { const b = e.target.closest && e.target.closest("[data-papel]"); if (!b) return; verPapel = true; b.setAttribute("aria-pressed", "true"); sucio(); };
const papelOff = () => { if (!verPapel) return; verPapel = false; $$("[data-papel]").forEach(b => b.setAttribute("aria-pressed", "false")); sucio(); };
CAL.addEventListener("pointerdown", papelOn); addEventListener("pointerup", papelOff); addEventListener("pointercancel", papelOff);
CAL.addEventListener("keydown", e => { if ((e.key === " " || e.key === "Enter") && e.target.hasAttribute && e.target.hasAttribute("data-papel")) { e.preventDefault(); if (!e.repeat) papelOn(e); } });
CAL.addEventListener("keyup", e => { if ((e.key === " " || e.key === "Enter") && e.target.hasAttribute && e.target.hasAttribute("data-papel")) papelOff(); });
CAL.addEventListener("contextmenu", e => e.preventDefault());
// Desbloquear: mantener pulsado 0,8 s (o Intro con el teclado)
let desbT = 0;
const db = $("#c-desbloq");
db.addEventListener("pointerdown", e => { e.preventDefault(); db.classList.add("pulsando"); clearTimeout(desbT); desbT = setTimeout(() => { db.classList.remove("pulsando"); bloquea(false); }, 800); });
const desbNo = () => { clearTimeout(desbT); db.classList.remove("pulsando"); };
db.addEventListener("pointerup", desbNo); db.addEventListener("pointerleave", desbNo); db.addEventListener("pointercancel", desbNo);
db.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); bloquea(false); } });
db.addEventListener("click", e => { if (e.detail === 0) return; if (!bloqueado) return; estado("Mantén pulsado el botón para desbloquear."); setTimeout(() => estado(""), 2200); });
addEventListener("resize", () => { if (enCalco) mide(true); });
if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener("change", () => { if (enCalco) setTimeout(() => mide(true), 50); });
// «Atrás»: cierra primero la ventana abierta; bloqueada, no sale de la pantalla de calcar
addEventListener("popstate", e => {
  const st = e.state || {};
  if (!$("#sheet").hidden && !st.sheet) closeSheet(true);
  if (enCalco && !st.calco) {
    if (bloqueado) { history.pushState({ calco: 1 }, ""); estado("Bloqueada: mantén pulsado el botón de abajo para desbloquear y salir."); setTimeout(() => estado(""), 2600); }
    else cierraCalco(true);
  }
});
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  if (!$("#sheet").hidden) { closeSheet(); return; }
  if (enCalco && !bloqueado) cierraCalco();
});
document.addEventListener("visibilitychange", () => {
  if (!enCalco) return;
  if (document.visibilityState === "hidden") { paraCam(); sueltaWake(); guardaYa(); }
  else { reintentos = 0; enciendeCam(); pideWake(); }
});

/* ===================== ABRIR UNA FOTO ===================== */
const inputCalco = document.createElement("input"); inputCalco.type = "file"; inputCalco.accept = "image/*"; inputCalco.id = "c-file"; inputCalco.hidden = true; CAL.appendChild(inputCalco);
const aBlob = (c, tipo, q) => new Promise(res => c.toBlob(res, tipo, q));
async function abreArchivo(file, desdeCalco) {
  if (!file) return;
  if (!/^image\//.test(file.type || "image/")) { toast("Ese archivo no es una imagen."); return; }
  let url = "";
  try {
    url = URL.createObjectURL(file);
    const img = await cargaImg(url); ORIG = aCanvas(img);
    const blob = await aBlob(ORIG, "image/jpeg", 0.9);
    const f = nuevaFicha("f" + Date.now(), (file.name || "foto").replace(/\.[^.]+$/, "").slice(0, 60) || "Foto", blob);
    guardaYa(); A = f; FOTOS.unshift(f);
    while (FOTOS.length > MAX_FOTOS) await borraFoto(FOTOS[FOTOS.length - 1].id);
    if (blob) DB.put(f.id, f);
    construyeBase();
    if (desdeCalco) { A.tr = { x: 0, y: 0, s: 1, r: 0 }; pintaPanel(); coloca(); rehaceCapa(); toast("Foto cambiada."); } else abreCalco();
  } catch (e) { toast("No se ha podido abrir esa imagen. Prueba con otra (JPEG, PNG o SVG)."); }
  finally { if (url) URL.revokeObjectURL(url); }
}
async function abreGuardada(id) {
  const f = FOTOS.find(x => x.id === id); if (!f) return;
  try {
    const img = await cargaImg(miniatura(f)); ORIG = aCanvas(img); A = f; A.fecha = Date.now();
    FOTOS.sort((a, b) => b.fecha - a.fecha); construyeBase(); guardaYa(); abreCalco();
  } catch (_) { toast("No se ha podido abrir esa foto."); }
}
function abreEjemplo() {
  guardaYa(); ORIG = ejemplo();
  A = limpiaFicha(Object.assign({}, PREF.ejemplo || {}, { id: "ejemplo", nombre: "Ejemplo: una calle", blob: null }));
  construyeBase(); abreCalco();
}
inputCalco.addEventListener("change", () => { const f = inputCalco.files && inputCalco.files[0]; inputCalco.value = ""; abreArchivo(f, true); });
$("#app").addEventListener("change", e => { if (e.target.id === "p-file") { const f = e.target.files && e.target.files[0]; e.target.value = ""; abreArchivo(f, false); } });
$("#app").addEventListener("click", async e => {
  const b = e.target.closest("button,a"); if (!b) return;
  if (b.dataset.abre) { abreGuardada(b.dataset.abre); return; }
  if (b.dataset.borra) { const f = FOTOS.find(x => x.id === b.dataset.borra); await borraFoto(b.dataset.borra); render(); toast(`Foto «${f ? f.nombre : ""}» borrada.`); ($(".fotos [data-abre]") || $("#p-foto")).focus(); return; }
  switch (b.id) {
    case "p-foto": $("#p-file").click(); break;
    case "p-ejemplo": abreEjemplo(); break;
    case "p-ajustes": abreAjustes(); break;
    case "ib-how": openInstall(); break;
    case "ib-x": store.set("calco-install-hide", 1); render(); $("#p-foto").focus(); break;
  }
});

/* ===================== GUARDAR O IMPRIMIR LAS LÍNEAS ===================== */
async function guardaLineas(imprimir) {
  if (!BASE) return;
  const c = document.createElement("canvas"); c.width = BASE.width; c.height = BASE.height; const x = c.getContext("2d");
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
  x.drawImage(A.modo === "foto" || !RES ? BASE : compone(RES, imprimir ? "gris" : "negro"), 0, 0);
  const nombre = (A.nombre || "calco").replace(/[^\p{L}\p{N} ._-]/gu, "").trim() || "calco";
  if (imprimir) {
    const url = c.toDataURL("image/png"), apais = c.width > c.height;
    const fr = document.createElement("iframe"); fr.style.cssText = "position:fixed;width:0;height:0;border:0;left:-9999px"; fr.setAttribute("aria-hidden", "true");
    fr.srcdoc = `<!doctype html><html><head><title>${esc(nombre)}</title><style>@page{size:A4 ${apais ? "landscape" : "portrait"};margin:10mm}html,body{margin:0;height:100%}body{display:flex;align-items:center;justify-content:center}img{max-width:100%;max-height:100%}</style></head><body><img src="${url}" alt=""></body></html>`;
    fr.onload = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { toast("No se ha podido abrir la impresión. Usa «Guardar imagen» e imprímela desde Fotos."); } setTimeout(() => fr.remove(), 60000); };
    document.body.appendChild(fr); closeSheet(); return;
  }
  const blob = await aBlob(c, "image/png"); if (!blob) { toast("No se ha podido preparar la imagen."); return; }
  const file = new File([blob], nombre + " - lineas.png", { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: nombre }); closeSheet(); return; } catch (e) { if (e && e.name === "AbortError") return; } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  closeSheet(); toast("Imagen guardada en Descargas.");
}

/* ===================== VENTANAS ===================== */
let lastFocus = null;
function openSheet(title, body, foot) {
  const s = $("#sheet");
  if (s.hidden) { lastFocus = document.activeElement; history.pushState({ calco: enCalco ? 1 : 0, sheet: 1 }, ""); }
  s.innerHTML = `<div class="sheet-bg" data-close="1"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sh-t">
    <div class="sheet-cab"><div class="grab" aria-hidden="true"></div><button class="xbtn" data-close="1" aria-label="Cerrar">✕</button><h2 id="sh-t">${title}</h2></div>
    <div class="sheet-body">${body}</div>
    <div class="sheet-foot">${foot || `<button class="btn primary block" data-close="1">Entendido</button>`}</div></div></div>`;
  s.hidden = false; setTimeout(() => { const b = s.querySelector(".xbtn"); b && b.focus(); }, 30);
}
function closeSheet(desdeHistoria) {
  const s = $("#sheet"); if (s.hidden) return;
  s.hidden = true; s.innerHTML = ""; RC = null;
  if (!desdeHistoria && history.state && history.state.sheet) history.back();
  if (lastFocus && document.contains(lastFocus) && lastFocus.offsetParent !== null) lastFocus.focus();
}
function abreAyuda() { openSheet("Cómo se coloca", DIBUJO_COLOCAR + PASOS + "<h3>Consejos</h3>" + CONSEJOS + `<p class="hint">Con el teclado: flechas para mover la foto, <span class="kbd">+</span> y <span class="kbd">−</span> para el tamaño, <span class="kbd">[</span> y <span class="kbd">]</span> para girar.</p>`); }
function abreMas() {
  const camaras = CAMS.length > 1 ? `<div class="seg col" role="group" aria-label="Cámara">${CAMS.map((c, i) => `<button data-acc="cam-${i}" data-cam="${esc(c.deviceId)}" aria-pressed="${(PREF.cam || (STREAM && STREAM.getVideoTracks()[0] && STREAM.getVideoTracks()[0].getSettings && STREAM.getVideoTracks()[0].getSettings().deviceId)) === c.deviceId}">${esc(c.label || "Cámara " + (i + 1))}</button>`).join("")}</div>` : `<p class="hint">${camOK ? "Este móvil solo deja usar una cámara desde el navegador." : "La cámara está apagada."}</p>`;
  const torch = CAPS.torch ? `<button class="btn" data-acc="linterna" aria-pressed="${linterna}">${IC.linterna}Linterna</button>` : "";
  openSheet("Más", `<h3>Por etapas</h3><p class="hint">De lo grande a lo pequeño: cada botón cambia el modo y el detalle de un toque.</p>
    <div class="etapas">${ETAPAS.map(([k, t, d]) => `<button class="btn" data-acc="etapa-${k}"><span><b>${t}</b><small>${d}</small></span></button>`).join("")}</div>
    <h3>Tu hoja</h3><p class="hint">Elige la parte de la foto que vas a dibujar, con la forma de tu papel. Con «Marcas», las cruces quedan en sus esquinas.</p>
    <button class="btn" data-acc="recortar">${IC.recorte}Recortar con la forma de tu hoja</button>
    <h3>Cámara</h3>${camaras}${torch ? `<p>${torch}</p>` : ""}
    <h3>Guardar las líneas</h3><p class="hint">Para calcarlas en la mesa de luz o imprimirlas flojas y repasarlas.</p>
    <button class="btn" data-acc="guardar-img">${IC.guardar}Guardar imagen</button> <button class="btn" data-acc="imprimir">${IC.imprimir}Imprimir en A4 (gris)</button>`);
}

/* ----- Recortar con la forma de la hoja ----- */
let RC = null;
function abreRecorte() {
  const ow = ORIG.width, oh = ORIG.height, r = A.recorte;
  RC = { hoja: A.hoja || "toda", cx: r ? (r.x + r.w / 2) * ow : ow / 2, cy: r ? (r.y + r.h / 2) * oh : oh / 2, tam: 100 };
  if (r && A.hoja !== "toda") { const [fw] = marco(100); RC.tam = Math.round(clamp(r.w * ow / fw * 100, 30, 100)); }
  openSheet("Recortar con la forma de tu hoja", `<div class="seg wrap" role="group" aria-label="Forma de la hoja">${HOJAS.map(h => `<button data-hoja="${h[0]}" aria-pressed="${RC.hoja === h[0]}">${h[1]}</button>`).join("")}</div>
    <canvas id="rc" aria-label="La foto con el recorte marcado; arrastra para moverlo"></canvas>
    <div class="c-fila rc-fila"><label for="rc-tam">Tamaño</label><input type="range" id="rc-tam" min="30" max="100" value="${RC.tam}"><output id="rc-tam-v" for="rc-tam">${RC.tam} %</output></div>
    <p class="hint">Arrastra el recuadro para elegir la parte que vas a dibujar.</p>`,
    `<button class="btn primary block" id="rc-ok">Aplicar</button>`);
  requestAnimationFrame(pintaRecorte);
}
function marco(tam) {
  const ow = ORIG.width, oh = ORIG.height, h = HOJAS.find(x => x[0] === (RC ? RC.hoja : "toda")), r = h ? h[2] : 0;
  if (!r) return [ow, oh];
  let fw, fh; if (ow / oh > r) { fh = oh; fw = oh * r; } else { fw = ow; fh = ow / r; }
  return [fw * tam / 100, fh * tam / 100];
}
function ajustaRC() { const [fw, fh] = marco(RC.tam); RC.cx = clamp(RC.cx, fw / 2, ORIG.width - fw / 2); RC.cy = clamp(RC.cy, fh / 2, ORIG.height - fh / 2); }
function pintaRecorte() {
  const c = $("#rc"); if (!c || !RC) return; ajustaRC();
  const ancho = c.parentElement.clientWidth, alto = Math.min(innerHeight * 0.45, ancho * ORIG.height / ORIG.width), k = Math.min(ancho / ORIG.width, alto / ORIG.height);
  const d = Math.min(devicePixelRatio || 1, 2); c.width = Math.round(ORIG.width * k * d); c.height = Math.round(ORIG.height * k * d); c.style.width = ORIG.width * k + "px"; c.style.height = ORIG.height * k + "px";
  const x = c.getContext("2d"); x.setTransform(k * d, 0, 0, k * d, 0, 0); x.drawImage(ORIG, 0, 0);
  const [fw, fh] = marco(RC.tam), x0 = RC.cx - fw / 2, y0 = RC.cy - fh / 2;
  x.fillStyle = "rgba(0,0,0,.55)"; x.beginPath(); x.rect(0, 0, ORIG.width, ORIG.height); x.rect(x0, y0, fw, fh); x.fill("evenodd");
  x.lineWidth = 6 / k; x.strokeStyle = "#fff"; x.strokeRect(x0, y0, fw, fh); x.lineWidth = 2.5 / k; x.strokeStyle = "#000"; x.strokeRect(x0, y0, fw, fh);
  RC.k = k;
}

/* ----- Ajustes ----- */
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
  <p class="hint">La idea es la de la cámara lúcida, el prisma que William Hyde Wollaston patentó en 1806 para ver a la vez el modelo y el papel. Los contornos siguen el método de John Canny (1986) y el alisado que respeta los bordes es un filtro bilateral (Tomasi y Manduchi, 1998). El código, los dibujos y el ejemplo son propios; no usa librerías ni tipos de letra de terceros.</p>
  <a class="btn" href="https://github.com/indalo-apps/calco/issues" target="_blank" rel="noopener">${IC.mail}Contacto y sugerencias</a> <button class="btn" id="set-priv">${IC.candado}Privacidad</button>
  <h2>Aviso</h2>
  <p class="hint">Calco es una ayuda para dibujar. «A lápiz», «Contornos» y «Manchas» se calculan solos a partir de la foto y pueden perder o inventar líneas: mira también la foto. Calca solo fotos tuyas o que tengas permiso para usar.</p>
  <h2>Versión</h2>
  <p class="hint">Versión ${VERSION}. Se actualiza sola cuando hay una versión nueva, sin cortar un calco a medias.</p>
  <button class="btn" id="set-upd">${IC.recarga}Buscar actualizaciones</button> <button class="btn" id="set-nov">${IC.chispas}Ver novedades</button>
  <p class="estado" id="upd-msg" role="status"></p>
  <h2>Datos</h2>
  <p class="hint">${FOTOS.length ? `En este móvil hay ${FOTOS.length === 1 ? "una foto guardada" : FOTOS.length + " fotos guardadas"} (las ${MAX_FOTOS} últimas como mucho), cada una con su sitio y sus ajustes.` : "No hay ninguna foto guardada."}</p>
  ${FOTOS.length ? `<button class="btn danger" id="set-borra">${IC.papelera}Borrar las fotos guardadas</button>` : ""}
  </div>`;
}
function abreAjustes() { openSheet("Ajustes", vistaAjustes()); }
function openPrivacy() {
  openSheet("Privacidad", `<p>Calco no recoge ningún dato. No hay cuentas, ni analítica, ni publicidad, ni envío de nada a nadie.</p>
  <p>La imagen de la cámara se ve solo en tu pantalla: no se graba ni se envía. La app pide la cámara al abrir la pantalla de calcar y la apaga al salir.</p>
  <p>Las últimas fotos que eliges (${MAX_FOTOS} como mucho) se guardan <b>solo en este móvil</b>, reducidas, para poder seguir otro día. Puedes borrarlas en la portada o en Ajustes › Datos.</p>`);
}
$("#sheet").addEventListener("click", e => {
  if (e.target.closest("[data-close]") && (e.target.dataset.close || e.target.closest("button[data-close]"))) { closeSheet(); return; }
  if (e.target.closest("#inst-now")) installNow();
  const c = e.target.closest("#inst-copy"); if (c) { const u = location.origin + location.pathname; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => { c.textContent = "✓ Enlace copiado"; }).catch(() => { c.textContent = u; }); }
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if (d.acc) { accion(d.acc, b); return; }
  if (d.hoja && RC) { RC.hoja = d.hoja; $$("[data-hoja]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); pintaRecorte(); return; }
  if (d.fsz) { PREF.fs = +d.fsz; savePref(); applyLook(); $("#sheet .sheet-body").innerHTML = vistaAjustes(); $(`[data-fsz="${d.fsz}"]`).focus(); return; }
  if (d.themeSet) { PREF.theme = d.themeSet; savePref(); applyLook(); $("#sheet .sheet-body").innerHTML = vistaAjustes(); $(`[data-theme-set="${d.themeSet}"]`).focus(); return; }
  switch (b.id) {
    case "rc-ok": {
      const [fw, fh] = marco(RC.tam), ow = ORIG.width, oh = ORIG.height;
      A.hoja = RC.hoja; A.recorte = RC.hoja === "toda" ? null : { x: (RC.cx - fw / 2) / ow, y: (RC.cy - fh / 2) / oh, w: fw / ow, h: fh / oh };
      closeSheet(); construyeBase(); A.tr = { x: 0, y: 0, s: 1, r: 0 }; coloca(); rehaceCapa(); guardaYa();
      toast(A.recorte ? "Foto recortada con la forma de tu hoja." : "Se usa toda la foto."); break;
    }
    case "set-install": openInstall(); break;
    case "set-priv": openPrivacy(); break;
    case "set-nov": verNovedades(null); break;
    case "set-borra": Promise.all(FOTOS.map(f => borraFoto(f.id))).then(() => { $("#sheet .sheet-body").innerHTML = vistaAjustes(); render(); toast("Fotos guardadas borradas."); $("#set-upd").focus(); }); break;
    case "set-upd": { const m = $("#upd-msg"); b.disabled = true; m.textContent = "Comprobando…";
      buscarVersion(true).then(v => { b.disabled = false;
        if (!EN_WEB) m.textContent = "Solo se puede comprobar en la app publicada.";
        else if (v == null) m.textContent = "No se ha podido comprobar. ¿Tienes conexión a internet?";
        else if (verCmp(v, VERSION) > 0) m.textContent = `Hay una versión nueva (${v}). Se instalará en un momento.`;
        else m.textContent = `✓ Tienes la última versión (${VERSION}).`; }); break; }
  }
});
$("#sheet").addEventListener("input", e => { if (e.target.id === "rc-tam" && RC) { RC.tam = +e.target.value; $("#rc-tam-v").textContent = RC.tam + " %"; pintaRecorte(); } });
// Arrastrar el recuadro del recorte
let rcArr = null;
$("#sheet").addEventListener("pointerdown", e => { if (e.target.id !== "rc" || !RC) return; e.preventDefault(); try { e.target.setPointerCapture(e.pointerId); } catch (_) {} rcArr = { x: e.clientX, y: e.clientY, cx: RC.cx, cy: RC.cy }; });
$("#sheet").addEventListener("pointermove", e => { if (!rcArr || !RC) return; RC.cx = rcArr.cx + (e.clientX - rcArr.x) / RC.k; RC.cy = rcArr.cy + (e.clientY - rcArr.y) / RC.k; pintaRecorte(); });
addEventListener("pointerup", () => { rcArr = null; });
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
  return `<div class="install-banner"><div class="ib-txt"><img src="icon-192.png" alt=""><div><b>Instálala en tu móvil</b>Tenla en la pantalla de inicio y se abrirá a pantalla completa, que es lo mejor para calcar.</div></div>
    <div class="ib-bot"><button class="btn primary" id="ib-how">${deferredPrompt ? "Instalar" : "Ver cómo"}</button><button class="btn" id="ib-x">No mostrar más</button></div></div>`;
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
  guardaYa(); $("#barra-act").hidden = false;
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
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") buscarVersion(); else guardaYa(); });
setInterval(buscarVersion, 90 * 1000);
addEventListener("focus", () => buscarVersion());
addEventListener("pageshow", () => buscarVersion());
addEventListener("pagehide", guardaYa);

/* ===================== ARRANQUE ===================== */
$("#c-salir .ic").innerHTML = IC.salir; $("#c-ayuda .ic").innerHTML = IC.ayuda; $("#c-bloq .ic").innerHTML = IC.candado; $("#c-desbloq .ic").innerHTML = IC.abierto;
$("#c-tira [data-papel] .ic").innerHTML = IC.ojo; $('#c-tira [data-acc="parp"] .ic').innerHTML = IC.parpadeo;
if (/[?&]u=/.test(location.search)) history.replaceState(null, "", location.pathname);
if (history.state && (history.state.calco || history.state.sheet)) history.replaceState(null, "");
iniObrero();
render();
(function () { const vista = store.get("calco-version", null); store.set("calco-version", VERSION); if (vista && verCmp(VERSION, vista) > 0) setTimeout(() => verNovedades(vista), 600); })();
if (/[?&]instalar\b/.test(location.search) && !isStandalone()) { history.replaceState(null, "", location.pathname); setTimeout(openInstall, 400); }
cargaFotos().then(() => { if (!enCalco && $("#sheet").hidden && FOTOS.length) render(); });
buscarVersion();
if (EN_WEB && "serviceWorker" in navigator) { addEventListener("load", () => navigator.serviceWorker.register("sw.js").then(r => r.update()).catch(() => {})); }
