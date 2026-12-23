/* Calco · Dibuja una foto mirando la cámara. © 2026 Carlos Moreno Otto. Todos los derechos reservados. */
"use strict";
const VERSION = "3.1";
// La más nueva arriba; frases cortas con un emoji delante.
const NOVEDADES = [
  ["3.1", [
    "✨ Líneas de perspectiva: horizonte y uno o dos puntos de fuga sobre la foto. Están en «Más».",
    "▦ «Esquinas», rehecha: marcas las cuatro esquinas de tu hoja y la foto se coloca dentro sin estirarse. Al moverla o cambiar su tamaño, sigue en perspectiva y en centímetros.",
    "📷 El encaje se guarda respecto a la imagen de la cámara: no se pierde al girar la pantalla ni al cambiar la ventana en el iPad.",
    "🔒 Mesa de luz: con la foto bloqueada, apoyar la mano ya no cambia la opacidad.",
    "🩹 Arreglos: borrar todas las fotos pide confirmación y se puede deshacer; aviso si una foto no se puede guardar; el vídeo sigue al volver a «Dibujar»."
  ]],
  ["3.0", [
    "🔒 Dos momentos: «Colocar» y «Dibujar». Al dibujar, la foto no se mueve y puedes cambiar de etapa, cuadrícula y opacidad sin desbloquear.",
    "▦ «Esquinas»: lleva cada esquina de la foto a la de tu hoja, aunque el móvil esté inclinado.",
    "✨ «Lupa» para los detalles, «Mesa de luz» sin cámara, medidas en centímetros y vídeo acelerado del dibujo.",
    "✏️ Contornos finos y suaves, con rectas rectas; goma para quitar lo que no vas a dibujar; guardar en SVG.",
    "📷 «Deshacer» al colocar; fotos con nombre y fijadas; pegar una imagen copiada; cada foto guarda su espejo, su cuadrícula y su zoom.",
    "🩹 Arreglo importante: las fotos borradas ya no vuelven a aparecer. Y botones con el texto entero."
  ]],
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
// Aviso corto; con «accion» lleva un botón (por ejemplo, Deshacer) y dura más
function toast(msg, texto, fn) {
  const t = $("#toast"); t.textContent = msg;
  if (fn) { const b = document.createElement("button"); b.className = "toast-b"; b.textContent = texto; b.onclick = () => { t.classList.remove("on"); fn(); }; t.appendChild(b); }
  t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), fn ? 7000 : 2800);
}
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
  deshacer: SV('<path d="M8 5L4 9l4 4"/><path d="M4 9h10a5.5 5.5 0 0 1 0 11H9"/>'),
  esquinas: SV('<path d="M6 5l13 3-2 11-13-2z"/><circle cx="6" cy="5" r="2"/><circle cx="19" cy="8" r="2"/><circle cx="17" cy="19" r="2"/><circle cx="4" cy="17" r="2"/>'),
  mandos: SV('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
  goma: SV('<path d="M14 4l6 6-9 9H7l-4-4z"/><path d="M9 9l6 6M11 19h9"/>'),
  lupa: SV('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M10.5 8v5M8 10.5h5"/>'),
  etapas: SV('<path d="M4 19h4v-5H4zM10 19h4V9h-4zM16 19h4V4h-4z"/>'),
  video: SV('<rect x="3" y="6" width="12" height="12" rx="2"/><path d="M15 11l6-3.5v9L15 13z"/>'),
  listo: SV('<path d="M5 13l4.5 4.5L19 7"/>'),
  pegar: SV('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.5h6V4M9 11h6M9 15h4"/>'),
  fijar: SV('<path d="M9 3h6l-1 6 3 4H7l3-4zM12 13v8"/>'),
  mesa: SV('<rect x="3" y="12" width="18" height="7" rx="2"/><path d="M8 8l-1-3M12 7V4M16 8l1-3"/>'),
  fuga: SV('<path d="M2 11h20"/><path d="M12 11L3 4M12 11l9-7M12 11L3 20M12 11l9 9" stroke-width="1.4"/><circle cx="12" cy="11" r="2.2"/>'),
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
// Lo que se elige con un toque, de lo grande a lo pequeño. Cada una recuerda sus ajustes finos en cada foto
const VISTAS = [
  ["foto", "Foto", "La foto tal cual.", { modo: "foto" }],
  ["encaje", "Encaje", "Solo las líneas grandes, para situar las cosas.", { modo: "contorno", detalle: 2, grosor: 3 }],
  ["contornos", "Contornos", "Las formas principales.", { modo: "contorno", detalle: 5, grosor: 2 }],
  ["detalle", "Detalle", "Ventanas, rejas y adornos, con línea fina.", { modo: "contorno", detalle: 9, grosor: 1 }],
  ["lapiz", "A lápiz", "Las líneas con su sombra, como un dibujo.", { modo: "lapiz", detalle: 5, grosor: 2 }],
  ["sombras", "Sombras", "La foto en pocos tonos, para sombrear o dar aguadas.", { modo: "manchas", tonos: 3, suave: 3 }]
];
const vistaDe = k => VISTAS.find(v => v[0] === k) || VISTAS[2];
const VISTA_MODO = { foto: "foto", lapiz: "lapiz", contorno: "contornos", manchas: "sombras" };
const REJILLAS_CM = [0, 1, 2, 5];
const OPS = { foto: 50, lapiz: 85, contorno: 85, manchas: 60 };
const DIN = [["A5", 14.8, 21], ["A4", 21, 29.7], ["A3", 29.7, 42]];
const cm = v => String(Math.round(v * 10) / 10).replace(".", ",");
const HOJAS = [["toda", "Toda la foto", 0], ["vertical", "Vertical (A4, A5)", 1 / Math.SQRT2], ["apaisada", "Apaisada (A4, A5)", Math.SQRT2], ["cuadrada", "Cuadrada", 1]];
const MAX_FOTOS = 6;
const PREF0 = store.get("calco-pref", {}) || {};
function leePref() {
  const p = PREF0;
  return {
    fs: [0.9, 1, 1.15, 1.3].includes(p.fs) ? p.fs : 1,
    theme: ["auto", "light", "dark"].includes(p.theme) ? p.theme : "auto",
    ops: Object.fromEntries(Object.keys(OPS).map(k => [k, num(p.ops && p.ops[k], k === "foto" ? num(p.op, OPS.foto, 5, 100) : OPS[k], 5, 100)])),
    color: COLORES.some(c => c[0] === p.color2) ? p.color2 : "doble",
    panel: p.panel !== false,
    cam: typeof p.cam === "string" ? p.cam : "",
    ejemplo: (p.ejemplo && typeof p.ejemplo === "object") ? p.ejemplo : null
  };
}
let PREF = leePref();
const opac = () => PREF.ops[A ? A.modo : "foto"];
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
  op(modo, fn) { return new Promise(res => { if (!this.db) return res(null); try { const st = this.db.transaction("fotos", modo).objectStore("fotos"); const q = fn(st), tx = st.transaction; if (modo === "readwrite") { tx.oncomplete = () => res(true); tx.onabort = tx.onerror = () => res(null); } else { q.onsuccess = () => res(q.result == null ? null : q.result); q.onerror = () => res(null); } } catch (e) { res(null); } }); },
  put(k, v) { return this.op("readwrite", s => s.put(v, k)); },
  del(k) { return this.op("readwrite", s => s.delete(k)); },
  todas() { return new Promise(res => { if (!this.db) return res([]); const out = []; try { const q = this.db.transaction("fotos", "readonly").objectStore("fotos").openCursor(); q.onsuccess = () => { const c = q.result; if (c) { out.push([c.key, c.value]); c.continue(); } else res(out); }; q.onerror = () => res(out); } catch (e) { res(out); } }); }
};
// Guarda una ficha; si no se puede (sin sitio, navegación privada), lo dice una vez por foto
const SIN_GUARDAR = new Set(); let pedidoSitio = false;
async function guardaFicha(f) {
  const ok = f.blob ? await DB.put(f.id, f) : null;
  if (ok) {
    SIN_GUARDAR.delete(f.id);
    // Pide al navegador que no borre las fotos por su cuenta cuando falte espacio
    if (!pedidoSitio) { pedidoSitio = true; try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch (e) {} }
  } else if (!SIN_GUARDAR.has(f.id)) { SIN_GUARDAR.add(f.id); return false; }
  return true;
}
const avisaSinGuardar = () => toast("No se ha podido guardar la foto (puede que no quede sitio). Puedes dibujarla, pero no estará al volver a abrir la app.", "Entendido", () => {});
let FOTOS = [];            // las fotos guardadas, la más reciente primero
const MINI = new Map();    // id → dirección de la miniatura
function nuevaFicha(id, nombre, blob) {
  return { id, nombre, fecha: Date.now(), blob, tr: null, vista: "contornos", modo: "contorno", detalle: 5, grosor: 2, tonos: 3, suave: 3, aj: {}, recorte: null, hoja: "toda",
    espejo: false, grid: 0, gcm: 0, marcas: false, zoom: 0, esq: null, papel: null, vp: null, enMesa: false, otro: null, persp: null, goma: [], ancho: 0, fija: false };
}
const esNum = v => typeof v === "number" && isFinite(v);
const limpiaTr = t => t && typeof t === "object" ? { x: num(t.x, 0, -1e4, 1e4), y: num(t.y, 0, -1e4, 1e4), s: num(t.s, 1, 0.0005, 20), r: num(t.r, 0, -1e3, 1e3) } : null;
const limpiaPapel = p => p && Array.isArray(p.q) && p.q.length === 4 && p.q.every(z => Array.isArray(z) && z.length === 2 && z.every(esNum)) && p.a > 0 && p.b > 0 ? { q: p.q.map(z => [...z]), t: String(p.t || "otra"), a: num(p.a, 21, 1, 500), b: num(p.b, 29.7, 1, 500) } : null;
const limpiaVp = v => v && v.w > 0 && v.h > 0 && [v.w, v.h, v.a, v.cw, v.ch].every(esNum) ? { w: v.w, h: v.h, a: v.a, cw: v.cw, ch: v.ch } : null;
const limpiaSitio = o => o && typeof o === "object" ? { tr: limpiaTr(o.tr), papel: limpiaPapel(o.papel), vp: limpiaVp(o.vp) } : null;
const limpiaPersp = p => p && [1, 2].includes(p.n) && Array.isArray(p.seg) && p.seg.length === 2 && p.seg.every(g => Array.isArray(g) && g.length === 8 && g.every(esNum)) ? { n: p.n, ver: p.ver !== false, seg: p.seg.map(g => [...g]) } : null;
function limpiaFicha(f) {
  const d = nuevaFicha(f.id, f.nombre, f.blob);
  // Hasta la 2.0, el espejo, la cuadrícula, las marcas y el zoom eran comunes a todas las fotos
  const v = k => f[k] !== undefined ? f[k] : PREF0[k];
  const modo = MODOS.some(m => m[0] === f.modo) ? f.modo : d.modo, aj = {};
  for (const [k] of VISTAS) { const a = f.aj && f.aj[k]; if (a && typeof a === "object") aj[k] = { detalle: Math.round(num(a.detalle, 5, 1, 10)), grosor: Math.round(num(a.grosor, 2, 1, 5)), tonos: Math.round(num(a.tonos, 3, 2, 5)), suave: Math.round(num(a.suave, 3, 1, 5)) }; }
  return Object.assign(d, {
    fecha: num(f.fecha, Date.now(), 0, 1e15),
    tr: limpiaTr(f.tr), papel: limpiaPapel(f.papel), vp: limpiaVp(f.vp), enMesa: f.enMesa === true, otro: limpiaSitio(f.otro), persp: limpiaPersp(f.persp),
    modo, aj, vista: VISTAS.some(x => x[0] === f.vista && x[3].modo === modo) ? f.vista : VISTA_MODO[modo],
    detalle: Math.round(num(f.detalle, d.detalle, 1, 10)), grosor: Math.round(num(f.grosor, d.grosor, 1, 5)),
    tonos: Math.round(num(f.tonos, 3, 2, 5)), suave: Math.round(num(f.suave, 3, 1, 5)),
    recorte: f.recorte && typeof f.recorte === "object" ? { x: num(f.recorte.x, 0, 0, 1), y: num(f.recorte.y, 0, 0, 1), w: num(f.recorte.w, 1, 0.02, 1), h: num(f.recorte.h, 1, 0.02, 1) } : null,
    hoja: HOJAS.some(h => h[0] === f.hoja) ? f.hoja : "toda",
    espejo: v("espejo") === true, marcas: v("marcas") === true, grid: REJILLAS.includes(v("grid")) ? v("grid") : 0, gcm: REJILLAS_CM.includes(f.gcm) ? f.gcm : 0, zoom: num(v("zoom"), 0, 0, 100),
    esq: Array.isArray(f.esq) && f.esq.length === 4 && f.esq.every(p => Array.isArray(p) && p.length === 2 && p.every(esNum)) ? f.esq.map(p => [...p]) : null,
    goma: Array.isArray(f.goma) ? f.goma.filter(g => g && esNum(g.r) && Array.isArray(g.p) && g.p.every(esNum)) : [],
    ancho: num(f.ancho, 0, 0, 500), fija: f.fija === true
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
// Al borrar la foto que estaba en curso hay que olvidarla; si no, al guardar se volvería a escribir
async function borraFoto(id) {
  FOTOS = FOTOS.filter(f => f.id !== id); olvidaMini(id);
  if (A && A.id === id && !enCalco) { clearTimeout(guardaT); A = null; ORIG = BASE = GRIS = CAPA = RES = null; }
  await DB.del(id);
}
async function recuperaFoto(f) { if (FOTOS.some(x => x.id === f.id)) return; FOTOS.push(f); FOTOS.sort((a, b) => b.fecha - a.fecha); if (!await guardaFicha(f)) avisaSinGuardar(); if (!enCalco) render(); }
function avisaBorrada(f, msg) { toast(msg || `«${f.nombre}» borrada.`, "Deshacer", () => recuperaFoto(f)); }
let guardaT = 0;
// Guarda la foto en curso (su sitio y sus ajustes) y las preferencias, poco después del último cambio
function guardaPronto() { clearTimeout(guardaT); guardaT = setTimeout(guardaYa, 400); }
function guardaYa() {
  clearTimeout(guardaT); savePref();
  if (!A) return;
  if (A.id === "ejemplo") { const o = Object.assign({}, A); delete o.blob; PREF.ejemplo = o; savePref(); }
  else if (A.blob) guardaFicha(A).then(ok => { if (!ok) avisaSinGuardar(); });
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
  const pid = ++pidN; clearTimeout(calcT);
  if (A.modo === "foto") { RES = null; recompone(); estado(""); return; }
  // En los contornos, el grosor solo cambia cómo se pintan: no hace falta volver a calcular
  if (A.modo === "contorno" && RES && RES.trazos && RES.det === A.detalle && RES.base === BASE_ID) { recompone(); estado(""); return; }
  const o = { modo: A.modo, detalle: A.detalle, grosor: A.grosor, tonos: A.tonos, suave: A.suave };
  calcT = setTimeout(() => { if (pid === pidN) estado("Calculando las líneas…"); }, 250);
  if (OBR) OBR.postMessage({ tipo: "capa", pid, id: BASE_ID, o });
  else setTimeout(() => { if (pid !== pidN || !window.LINEAS) return; if (LINEAS.id() !== BASE_ID) mandaFoto(); recibe({ data: Object.assign({ pid }, LINEAS.calcula(o)) }); }, 0);
}
function recibe(e) {
  const m = e.data; if (!m || m.pid !== pidN || !BASE) return;
  if (m.falta) { mandaFoto(); rehaceCapa(); return; }
  clearTimeout(calcT); estado(""); RES = m; RES.det = A.detalle; RES.base = BASE_ID; recompone(); adelanta();
}
// Con la primera etapa hecha, se van calculando las demás para que cambiar sea inmediato
let adelantada = "", adelT = 0;
function adelanta() {
  if (!OBR || adelantada === BASE_ID) return; adelantada = BASE_ID;
  const id = BASE_ID, cola = VISTAS.filter(v => v[3].modo !== "foto").map(v => Object.assign({ detalle: 5, grosor: 2, tonos: 3, suave: 3 }, v[3], A.aj[v[0]]));
  const uno = () => { if (id !== BASE_ID || !enCalco || !cola.length) return; OBR && OBR.postMessage({ tipo: "capa", calienta: true, id, o: cola.shift() }); adelT = setTimeout(uno, 900); };
  clearTimeout(adelT); adelT = setTimeout(uno, 700);
}
function recompone() {
  CAPA = A.modo === "foto" || !RES ? BASE : conGoma(compone(RES, PREF.color, A.grosor)); CAPA_N++; sucio();
}
// La goma: trazos guardados en medidas de la foto entera, para que sigan valiendo si cambia el recorte
function conGoma(c) {
  if (!A.goma.length) return c;
  const x = c.getContext("2d"); x.save(); x.globalCompositeOperation = "destination-out"; x.lineCap = x.lineJoin = "round"; x.strokeStyle = "#000";
  for (const g of A.goma) trazoGoma(x, g);
  x.restore(); return c;
}
function marcoBase() { const r = A.recorte; return r ? [r.x * ORIG.width, r.y * ORIG.height] : [0, 0]; }
function trazoGoma(x, g) {
  const [ox, oy] = marcoBase(), M = Math.max(ORIG.width, ORIG.height); x.lineWidth = 2 * g.r * M; x.beginPath();
  x.moveTo(g.p[0] * ORIG.width - ox, g.p[1] * ORIG.height - oy);
  for (let i = 0; i < g.p.length; i += 2) x.lineTo(g.p[i] * ORIG.width - ox, g.p[i + 1] * ORIG.height - oy + (g.p.length === 2 ? 0.01 : 0));
  x.stroke();
}
// Las líneas como trazado: rectas entre los cambios de dirección, con las uniones redondeadas
function camino(tz, u) {
  const p = tz.pts, f = v => v.toFixed(1); let s = "", k = 0;
  for (const n of tz.lon) {
    s += `M${f(p[2 * k])} ${f(p[2 * k + 1])}`;
    for (let i = k + 1; i < k + n - 1; i++) {
      const x = p[2 * i], y = p[2 * i + 1], ax = p[2 * i - 2] - x, ay = p[2 * i - 1] - y, bx = p[2 * i + 2] - x, by = p[2 * i + 3] - y;
      const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1, R = ((ax * bx + ay * by) / la / lb > -0.6 ? 1 : 12) * u, da = Math.min(la / 2, R) / la, db = Math.min(lb / 2, R) / lb;
      s += `L${f(x + ax * da)} ${f(y + ay * da)}Q${f(x)} ${f(y)} ${f(x + bx * db)} ${f(y + by * db)}`;
    }
    const e = k + n - 1; s += `L${f(p[2 * e])} ${f(p[2 * e + 1])}`; k += n;
  }
  return s;
}
const anchoLinea = (g, u) => [1.1, 1.1, 1.7, 2.4, 3.3, 4.6][g] * u;
// Pinta lo calculado: líneas (negra, blanca, doble o gris para imprimir) o manchas de gris
function compone(r, color, grosor) {
  if (r.trazos) {
    const c = document.createElement("canvas"); c.width = r.w; c.height = r.h; const x = c.getContext("2d"), an = anchoLinea(grosor, r.u);
    const p = r.path || (r.path = new Path2D(camino(r.trazos, r.u))); x.lineCap = x.lineJoin = "round";
    if (color === "doble") { x.strokeStyle = "rgba(255,255,255,.85)"; x.lineWidth = an + 2.2 * r.u; x.stroke(p); }
    x.strokeStyle = color === "blanco" ? "#fff" : color === "gris" ? "#828282" : "#101010"; x.lineWidth = an; x.stroke(p); return c;
  }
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
  x.putImageData(img, 0, 0);
  if (w !== BASE.width || h !== BASE.height) { const g = document.createElement("canvas"); g.width = BASE.width; g.height = BASE.height; const y = g.getContext("2d"); y.imageSmoothingQuality = "high"; y.drawImage(c, 0, 0, g.width, g.height); return g; }
  return c;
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
const DIBUJO_COLOCAR = `<svg class="dibujo" viewBox="0 58 360 100" role="img" aria-label="Dibujo: el móvil apoyado en un vaso, con la cámara mirando hacia abajo, a unos 30 centímetros de la hoja; la mano dibuja debajo.">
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
  <li><span>Elige la foto. Con un dedo la mueves; con dos, cambias su tamaño y la giras. Si la hoja se ve torcida, toca <b>Esquinas</b> y marca las cuatro de tu hoja: la foto se pone en perspectiva dentro.</span></li>
  <li><span>Toca <b>Dibujar</b>: la foto queda quieta y verás tu mano y el lápiz debajo. Abajo tienes las etapas, «Ver papel», el parpadeo y la lupa.</span></li>
</ol>`;
const CONSEJOS = `<ul class="consejos">
  <li>Mucha luz, que venga de lado y no deje la sombra del móvil sobre la hoja.</li>
  <li>Ve por <b>etapas</b>: primero el encaje, con las líneas grandes; luego contornos, detalle y sombras.</li>
  <li>Activa <b>Marcas</b> y marca a lápiz las cuatro cruces en tu papel: si el móvil se mueve, vuelve a encajarlas.</li>
  <li>Si dibujas edificios, <b>Más › Líneas de perspectiva</b> pone el horizonte y los puntos de fuga sobre la foto.</li>
  <li>Con la <b>lupa</b> se amplían a la vez el papel y la foto: no pierdes el encaje.</li>
  <li>En el iPad, sin cámara: <b>Más › Mesa de luz</b>, y pon el papel encima de la pantalla.</li>
</ul>`;
const fecha = t => new Date(t).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
const nombreVista = f => vistaDe(f.vista)[1];
function fotoHTML(f, seguir) {
  return `<li><button class="btn ultima ${seguir ? "primary" : ""}" data-abre="${esc(f.id)}"><img src="${miniatura(f)}" alt=""><span>${seguir ? "Seguir con " : ""}${esc(f.nombre)}<small>${f.fija ? "Fijada · " : ""}${fecha(f.fecha)} · ${esc(nombreVista(f))}${f.recorte ? " · recortada" : ""}</small></span></button>
    <button class="btn borra" data-op-foto="${esc(f.id)}" aria-label="Opciones de ${esc(f.nombre)}">${IC.mas}</button></li>`;
}
function vistaPortada() {
  const [ult, ...resto] = FOTOS, como = `${DIBUJO_COLOCAR}${PASOS}<h3>Consejos</h3>${CONSEJOS}`;
  return `<div class="cab"><img class="logo" src="icon-192.png" alt="" width="48" height="48"><h1 id="titulo" tabindex="-1">Calco</h1>
    <button class="btn" id="p-ajustes">${IC.ajustes}Ajustes</button></div>
  <p class="sub">Dibuja una foto en tu papel mirando la cámara: la foto sale encima, medio transparente, y tú sigues sus líneas con el lápiz.</p>
  ${installBannerHTML()}
  <div class="card"><div class="acciones">
    ${ult ? `<ul class="fotos">${fotoHTML(ult, true)}</ul>` : ""}
    <button class="btn ${ult ? "" : "primary"} big block" id="p-foto">${IC.foto}Elegir ${ult ? "otra" : "una"} foto</button>
    ${navigator.clipboard && navigator.clipboard.read ? `<button class="btn block" id="p-pegar">${IC.pegar}Pegar una imagen copiada</button>` : ""}
    <button class="btn block" id="p-ejemplo">${IC.ejemplo}Probar con un ejemplo</button>
    ${resto.length ? `<h2 class="h-fotos">Tus fotos</h2><ul class="fotos">${resto.map(f => fotoHTML(f)).join("")}</ul>` : ""}
  </div>
  <input type="file" id="p-file" accept="image/*" hidden></div>
  <details class="card como" ${ult ? "" : "open"}><summary><h2>Cómo se coloca</h2></summary>${como}</details>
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
let SUB = "", ESQ_I = 0, ESQ_NUEVA = false, FUGA_I = 0, PUNTA_I = 0, LUPA = 1, LX = 0, LY = 0, MESA = false, ETAPAS_ABIERTAS = false, GOMA_R = 1, HIST = [];
const capaEl = $("#capa"), cctx = capaEl.getContext("2d"); let capaN = -1;
const fitDe = (w, h, W, H) => Math.min(W / w, H / h) * 0.9;
function fit() { return BASE ? fitDe(BASE.width, BASE.height, W, H) : 1; }
function angulo() { const o = screen.orientation; return o && typeof o.angle === "number" ? o.angle : (typeof window.orientation === "number" ? window.orientation : 0); }
/* ----- El sitio de la foto va con la imagen de la cámara -----
   Cada sitio guarda la vista en la que se midió: pantalla, giro y tamaño de la imagen de la cámara (que llena la pantalla recortándose).
   Si la vista cambia (girar, otra ventana en el iPad, abrir otro día en horizontal), se pasa de una a otra. */
function vista() {
  const v = { w: W, h: H, a: ANG, cw: 0, ch: 0 }, o = A && A.vp; if (MESA) return v;
  if (STREAM && video.videoWidth) { v.cw = video.videoWidth; v.ch = video.videoHeight; }
  else if (o && o.cw) { const g = Math.abs(ANG - o.a) % 180 === 90; v.cw = g ? o.ch : o.cw; v.ch = g ? o.cw : o.ch; }
  return v;
}
// Cuánto se amplía la imagen de la cámara, contando su lado largo como 1 (da igual con cuántos píxeles llegue)
const cubre = v => { const m = Math.max(v.cw, v.ch); return Math.max(v.w * m / v.cw, v.h * m / v.ch); };
const giroDe = (v0, v1) => ((v1.a - v0.a) % 360 + 360) % 360;
function pasaSitio(f, v1) {
  const v0 = f.vp || v1, d = giroDe(v0, v1), q = v0.cw && v1.cw ? cubre(v1) / cubre(v0) : 1;
  if (!f.tr || (!d && Math.abs(q - 1) < 1e-9 && v0.w === v1.w && v0.h === v1.h)) return { tr: f.tr, papel: f.papel, vp: v1 };
  const th = -d * Math.PI / 180, c = Math.cos(th) * q, s = Math.sin(th) * q, mueve = ([x, y]) => [x * c - y * s, x * s + y * c];
  // Con la hoja marcada, la foto está en centímetros sobre ella: solo se mueve la hoja
  if (f.papel) return { tr: f.tr, papel: Object.assign({}, f.papel, { q: f.papel.q.map(mueve) }), vp: v1 };
  const r = f.recorte, bw = ORIG.width * (r ? r.w : 1), bh = ORIG.height * (r ? r.h : 1), [x, y] = mueve([f.tr.x, f.tr.y]);
  return { tr: { x, y, s: clamp(f.tr.s * fitDe(bw, bh, v0.w, v0.h) * q / fitDe(bw, bh, v1.w, v1.h), 0.0005, 20), r: f.tr.r + th }, papel: null, vp: v1 };
}
function ajustaVista(avisa) {
  if (!A || !BASE || !A.tr) return; const v = vista(), d = A.vp ? giroDe(A.vp, v) : 0;
  const n = pasaSitio(A, v), igual = n.tr === A.tr && n.papel === A.papel; Object.assign(A, n); if (igual) return;
  punteros.clear(); gesto = null; sucio();
  if (d && avisa) { toast("Has girado la pantalla: comprueba que la foto sigue encajada."); guardaPronto(); }
}
function mide(avisa) {
  DPR = Math.min(window.devicePixelRatio || 1, 3); W = CAL.clientWidth || innerWidth; H = CAL.clientHeight || innerHeight; ANG = angulo();
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  ajustaVista(avisa); sucio();
}
["resize", "loadedmetadata"].forEach(n => video.addEventListener(n, () => { if (enCalco) ajustaVista(false); }));
// La mesa de luz tiene su propio sitio: allí el papel está sobre la pantalla, sin perspectiva
function sitioMesa() {
  if (A.enMesa === MESA) return; const o = A.otro || { tr: null, papel: null, vp: null };
  A.otro = { tr: A.tr, papel: A.papel, vp: A.vp }; Object.assign(A, o); A.enMesa = MESA; HIST = [];
}
function cambiaMesa(si) { MESA = si; sitioMesa(); SUB = ""; pintaPanel(); if (A.tr) ajustaVista(false); else coloca(); sucio(); guardaPronto(); }
function sucio() { if (pidePinta) return; pidePinta = true; requestAnimationFrame(() => { pidePinta = false; pinta(); }); }
/* ----- De la foto a la pantalla: matrices de 3 × 3, para poder deformarla con las cuatro esquinas ----- */
const por = (a, b) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(a[3 * i] * b[j] + a[3 * i + 1] * b[3 + j] + a[3 * i + 2] * b[6 + j]); return o; };
const aplica = (m, x, y) => { const z = m[6] * x + m[7] * y + m[8]; return [(m[0] * x + m[1] * y + m[2]) / z, (m[3] * x + m[4] * y + m[5]) / z]; };
const inversa = m => { const [a, b, c, d, e, f, g, h, i] = m; return [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d]; };
// Del cuadrado de lado 1 a cuatro puntos cualesquiera (Heckbert, 1989)
function aCuatro([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, d = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / d, h = (dx1 * sy - sx * dy1) / d;
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1];
}
const ESQ0 = [[0, 0], [1, 0], [1, 1], [0, 1]];
/* ----- La hoja: sus cuatro esquinas en la pantalla (desde el centro) y su medida ----- */
const lado = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
// Ancho y alto en cm. Apaisada o vertical, según se vea en la pantalla
function medidaHoja(p = A.papel) { const q = p.q, ap = lado(q[0], q[1]) + lado(q[2], q[3]) > lado(q[1], q[2]) + lado(q[3], q[0]); return ap ? [p.b, p.a] : [p.a, p.b]; }
// De centímetros sobre la hoja (desde su centro) a la pantalla
function hojaAPantalla() { const [w, h] = medidaHoja(); return por(aCuatro(A.papel.q.map(([x, y]) => [x + W / 2, y + H / 2])), [1 / w, 0, 0.5, 0, 1 / h, 0.5, 0, 0, 1]); }
// De la pantalla al plano donde se mueve la foto: la hoja, en centímetros, o la propia pantalla. null si cae más allá del horizonte
function aPlano(x, y) {
  if (!A.papel) return [x - W / 2, y - H / 2];
  const I = inversa(hojaAPantalla()), q = A.papel.q, z = (a, b) => I[6] * a + I[7] * b + I[8];
  if (z(x, y) * z(W / 2 + (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, H / 2 + (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4) <= 0) return null;
  const p = aplica(I, x, y); return Math.abs(p[0]) < 1000 && Math.abs(p[1]) < 1000 ? p : null;
}
// Lo que mide de ancho el dibujo: sobre la hoja marcada, lo que ocupe; si no, lo que se haya puesto en «Tu hoja»
const anchoReal = () => A.papel ? BASE.width * A.tr.s : A.ancho;
const topeS = s => A.papel ? clamp(s, 1 / BASE.width, 300 / BASE.width) : clamp(s, 0.05, 20);
function matriz() {
  const t = A.tr, k = A.papel ? t.s : fit() * t.s, c = Math.cos(t.r) * k, sn = Math.sin(t.r) * k, m = A.papel ? 0 : 1;
  const sitio = [c, -sn, m * W / 2 + t.x, sn, c, m * H / 2 + t.y, 0, 0, 1], lupa = [LUPA, 0, W / 2 * (1 - LUPA) + LX, 0, LUPA, H / 2 * (1 - LUPA) + LY, 0, 0, 1];
  return por(lupa, A.papel ? por(hojaAPantalla(), sitio) : sitio); // recibe puntos de la foto contados desde su centro
}
// Píxeles de pantalla por píxel de foto, en su centro
function escala() { const M = matriz(); return lado(aplica(M, 0, 0), aplica(M, 1, 0)); }
const aPixel = () => [A.espejo ? -1 : 1, 0, (A.espejo ? 1 : -1) * BASE.width / 2, 0, 1, -BASE.height / 2, 0, 0, 1];
// Cuadrícula de casillas enteras (3×2, 4×3…) o, si se sabe el ancho del dibujo, en centímetros desde el borde de la hoja
function casillas() {
  const w = BASE.width, h = BASE.height;
  const an = anchoReal(); if (an > 0) return A.gcm ? { px: w / an * A.gcm, texto: A.gcm + " cm" } : null;
  if (!A.grid) return null;
  const n = A.grid, m = Math.max(1, Math.round(n * Math.min(w, h) / Math.max(w, h))), c = w >= h ? n : m, f = w >= h ? m : n;
  return { dx: w / c, dy: h / f, texto: `${c}×${f}` };
}
function guias() {
  const w = BASE.width, h = BASE.height, x0 = -w / 2, y0 = -h / 2, G = [], M = [], q = casillas();
  if (q) {
    const dx = q.px || q.dx, dy = q.px || q.dy;
    for (let x = 0; x <= w + 0.5; x += dx) G.push([x0 + x, y0, x0 + x, -y0]);
    for (let y = 0; y <= h + 0.5; y += dy) G.push([x0, y0 + y, -x0, y0 + y]);
  }
  if (q) G.push([x0, y0, -x0, y0], [-x0, y0, -x0, -y0], [-x0, -y0, x0, -y0], [x0, -y0, x0, y0]);
  if (A.marcas) { const L = Math.min(w, h) * 0.06; for (const [cx, cy] of [[x0, y0], [-x0, y0], [x0, -y0], [-x0, -y0]]) M.push([cx - L, cy, cx + L, cy], [cx, cy - L, cx, cy + L]); }
  return { G, M, F: fugas() };
}
/* ----- Perspectiva: cada punto de fuga sale de dos líneas que se ponen sobre dos bordes de la foto -----
   Se guardan en medidas de la foto entera, como la goma. Los puntos van en coordenadas homogéneas: así valen también los bordes paralelos. */
const PERSP0 = { 1: [0.1, 0.1, 0.35, 0.35, 0.1, 0.9, 0.35, 0.65], 2: [[0.45, 0.2, 0.15, 0.35, 0.45, 0.8, 0.15, 0.65], [0.55, 0.2, 0.85, 0.35, 0.55, 0.8, 0.85, 0.65]] };
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// De medidas de la foto entera a píxeles desde el centro de lo que se calca (con su espejo)
function deFoto(u, v) { const [ox, oy] = marcoBase(); return [(u * ORIG.width - ox - BASE.width / 2) * (A.espejo ? -1 : 1), v * ORIG.height - oy - BASE.height / 2]; }
const puntas = i => { const g = A.persp.seg[i]; return [0, 2, 4, 6].map(k => deFoto(g[k], g[k + 1])); };
function puntoFuga(i) { const p = puntas(i), m = Math.max(BASE.width, BASE.height), h = ([x, y]) => [x / m, y / m, 1], v = cruz(cruz(h(p[0]), h(p[1])), cruz(h(p[2]), h(p[3]))), n = Math.hypot(...v) || 1; return [v[0] / n * m, v[1] / n * m, v[2] / n]; }
// La recta que pasa por un punto con una dirección, recortada al borde de la foto
function recorta(x, y, dx, dy) {
  let a = -1e9, b = 1e9;
  for (const [p, d, m] of [[x, dx, BASE.width / 2], [y, dy, BASE.height / 2]]) {
    if (Math.abs(d) < 1e-9) { if (Math.abs(p) > m) return null; continue; }
    const t = [(-m - p) / d, (m - p) / d].sort((i, j) => i - j); a = Math.max(a, t[0]); b = Math.min(b, t[1]);
  }
  return a < b ? [x + dx * a, y + dy * a, x + dx * b, y + dy * b] : null;
}
const dirA = (v, x, y) => { const d = [v[0] - v[2] * x, v[1] - v[2] * y], n = Math.hypot(...d); return n > 1e-6 ? [d[0] / n, d[1] / n] : null; };
function fugas() {
  const P = A.persp; if (!P || !P.ver) return null;
  const V = P.n === 2 ? [puntoFuga(0), puntoFuga(1)] : [puntoFuga(0)], w = BASE.width, h = BASE.height, dentro = v => Math.abs(v[2]) > 1e-6 && Math.abs(v[0] / v[2]) < w / 2 && Math.abs(v[1] / v[2]) < h / 2;
  const rayos = V.map(v => {
    const L = [], mete = l => { if (l) L.push(l); };
    if (dentro(v)) for (let i = 0; i < 12; i++) mete(recorta(v[0] / v[2], v[1] / v[2], Math.cos(i * Math.PI / 12), Math.sin(i * Math.PI / 12)));
    else { const d = dirA(v, 0, 0) || [1, 0], n = [-d[1], d[0]], R = Math.abs(n[0]) * w / 2 + Math.abs(n[1]) * h / 2; for (let i = -5; i <= 5; i++) { const x = n[0] * R * i / 5.5, y = n[1] * R * i / 5.5, e = dirA(v, x, y); if (e) mete(recorta(x, y, ...e)); } }
    return L;
  });
  let hor = null; const fin = v => Math.abs(v[2]) > 1e-6 ? [v[0] / v[2], v[1] / v[2]] : null, f0 = fin(V[0]);
  if (V.length === 1) hor = f0 && recorta(f0[0], f0[1], 1, 0);
  else { const f = f0 || fin(V[1]), otro = f0 ? V[1] : V[0], d = f && dirA(otro, ...f); hor = d && recorta(f[0], f[1], ...d); }
  return { rayos, hor, pts: V.map(fin).filter(p => p && Math.abs(p[0]) <= w / 2 && Math.abs(p[1]) <= h / 2) };
}
// Trazo doble (claro y oscuro), para verse sobre cualquier fondo
function pintaGuias(x, P, esc1 = 1) {
  const { G, M, F } = guias();
  const va = (l, a, b) => { if (!l.length) return; x.beginPath(); for (const [ax, ay, bx, by] of l) { x.moveTo(...P(ax, ay)); x.lineTo(...P(bx, by)); } x.lineWidth = a * esc1; x.strokeStyle = "rgba(255,255,255,.88)"; x.stroke(); x.lineWidth = b * esc1; x.strokeStyle = "rgba(0,0,0,.92)"; x.stroke(); };
  // Las de un punto de fuga, seguidas; las del otro, a trazos; el horizonte, grueso
  if (F) {
    F.rayos.forEach((l, i) => { x.setLineDash(i ? [9 * esc1, 6 * esc1] : []); va(l, 2.6, 1.1); }); x.setLineDash([]);
    if (F.hor) va([F.hor], 6, 3);
    for (const p of F.pts) { const [a, b] = P(...p); x.beginPath(); x.arc(a, b, 8 * esc1, 0, 7); x.lineWidth = 6 * esc1; x.strokeStyle = "#fff"; x.stroke(); x.lineWidth = 3 * esc1; x.strokeStyle = "#000"; x.stroke(); }
  }
  va(G, 3.4, 1.5); va(M, 5, 2.2);
}
function pintaPunta(x, y, r, act) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = act ? "rgba(255,255,255,.45)" : "rgba(255,255,255,.15)"; ctx.fill();
  ctx.lineWidth = act ? 7 : 5; ctx.strokeStyle = "#000"; ctx.stroke(); ctx.lineWidth = act ? 4 : 2; ctx.strokeStyle = "#fff"; ctx.stroke();
}
const puntasPantalla = () => { const M = matriz(); return puntas(FUGA_I).map(p => aplica(M, ...p)); };
const hojaPantalla = () => A.papel.q.map(([x, y]) => [x + W / 2, y + H / 2]);
function pinta() {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
  const vis = CAPA && enCalco && A && A.tr && !verPapel && !(parpadeo && faseOculta);
  capaEl.hidden = !(vis && A.papel);
  video.style.transform = LUPA > 1 ? `translate(${LX}px,${LY}px) scale(${LUPA})` : "";
  if (!vis) return;
  const M = matriz(), I = por(M, aPixel());
  if (A.papel) {
    // En perspectiva: la dibuja el propio navegador, que sabe poner una imagen en perspectiva
    if (capaN !== CAPA_N) { capaN = CAPA_N; capaEl.width = CAPA.width; capaEl.height = CAPA.height; cctx.drawImage(CAPA, 0, 0); }
    const z = I[8] || 1, m = I.map(v => v / z);
    capaEl.style.transform = `matrix3d(${[m[0], m[3], 0, m[6], m[1], m[4], 0, m[7], 0, 0, 1, 0, m[2], m[5], 0, 1].map(v => +v.toFixed(9)).join(",")})`;
    capaEl.style.opacity = opac() / 100;
  } else {
    ctx.setTransform(DPR * I[0], DPR * I[3], DPR * I[1], DPR * I[4], DPR * I[2], DPR * I[5]);
    ctx.globalAlpha = opac() / 100; ctx.imageSmoothingQuality = "high"; ctx.drawImage(CAPA, 0, 0); ctx.globalAlpha = 1;
  }
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  pintaGuias(ctx, (x, y) => aplica(M, x, y));
  if (A.papel && !bloqueado) {
    const q = hojaPantalla(); ctx.beginPath(); q.forEach((p, i) => ctx[i ? "lineTo" : "moveTo"](...p)); ctx.closePath(); ctx.lineWidth = 4; ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = "rgba(0,0,0,.92)"; ctx.stroke();
    if (SUB === "esq") q.forEach((p, i) => pintaPunta(...p, 20, i === ESQ_I));
  }
  if (SUB === "persp" && A.persp && A.persp.ver) {
    const p = puntasPantalla();
    for (const i of [0, 2]) { ctx.beginPath(); ctx.moveTo(...p[i]); ctx.lineTo(...p[i + 1]); ctx.lineWidth = 8; ctx.strokeStyle = "#fff"; ctx.stroke(); ctx.lineWidth = 4.5; ctx.strokeStyle = "#000"; ctx.stroke(); }
    p.forEach((z, i) => pintaPunta(...z, 14, i === PUNTA_I));
  }
}

/* ----- Deshacer lo que cambia el encaje (y la goma) ----- */
const foto1 = () => ({ tr: Object.assign({}, A.tr), papel: A.papel, vp: A.vp, gcm: A.gcm, persp: A.persp, espejo: A.espejo, recorte: A.recorte, hoja: A.hoja, ancho: A.ancho, goma: A.goma });
function anota(f) { ESQ_NUEVA = false; HIST.push(f || foto1()); if (HIST.length > 60) HIST.shift(); $$('[data-acc="deshacer"]').forEach(b => { b.disabled = false; }); }
function deshace() {
  const f = HIST.pop(); if (!f) return;
  const rec = JSON.stringify(f.recorte) !== JSON.stringify(A.recorte), gom = f.goma !== A.goma;
  Object.assign(A, f, pasaSitio(f, A.vp || vista())); if (rec) { construyeBase(); rehaceCapa(); } else if (gom) recompone();
  ESQ_NUEVA = false; if (SUB === "esq" && !A.papel) SUB = "";
  pintaPanel('[data-acc="deshacer"]'); sucio(); guardaPronto();
}
// Si se entra en «Esquinas» y no se toca nada, al salir la foto queda como estaba
function dejaEsq() { if (ESQ_NUEVA) deshace(); }
// El hueco que dejan libre la barra de arriba y el panel (a un lado o abajo, lo que deje más sitio)
function zona() {
  const tp = $(".c-top").getBoundingClientRect(), y0 = tp.height && !bloqueado ? tp.bottom : 0;
  const p = (bloqueado ? $("#c-tira") : $("#c-panel")).getBoundingClientRect(); let x1 = W, y1 = H;
  if (p.width && p.height) { if (p.left * (H - y0) > W * (p.top - y0)) x1 = p.left; else y1 = p.top; }
  return { x0: 0, y0, x1: Math.max(50, x1), y1: Math.max(y0 + 50, y1) };
}
// Ajusta la foto al hueco libre, centrada, con el giro que tenga
function coloca() {
  if (!BASE) return;
  if (A.papel) { // dentro de la hoja, entera y centrada
    const [w, h] = medidaHoja(), r = A.tr ? A.tr.r : 0, c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r));
    A.tr = { x: 0, y: 0, s: Math.min(w / (BASE.width * c + BASE.height * s), h / (BASE.width * s + BASE.height * c)), r }; sucio(); guardaPronto(); return;
  }
  const z = zona(), r = A.tr ? A.tr.r : 0, c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r));
  const bw = BASE.width * c + BASE.height * s, bh = BASE.width * s + BASE.height * c;
  const k = Math.min((z.x1 - z.x0) / bw, (z.y1 - z.y0) / bh) * 0.94;
  A.tr = { x: (z.x0 + z.x1) / 2 - W / 2, y: (z.y0 + z.y1) / 2 - H / 2, s: clamp(k / fit(), 0.05, 20), r }; A.vp = vista();
  sucio(); guardaPronto();
}
const tile = (acc, icono, texto, extra = "") => `<button class="cbtn tile" data-acc="${acc}" ${extra}>${ico(icono)}<span>${texto}</span></button>`;
const vistasHTML = () => `<div class="c-seg vistas" role="group" aria-label="Qué se ve, por etapas">${VISTAS.map(v => `<button data-vista="${v[0]}" aria-pressed="${A.vista === v[0]}">${v[1]}</button>`).join("")}</div>`;
const opHTML = (id, extra = "") => `<div class="c-fila"><label for="${id}">Opacidad</label><input type="range" id="${id}" data-op min="5" max="100" step="1" value="${opac()}" aria-valuetext="Se ve la foto al ${opac()} %"><output class="op-v" for="${id}">${opac()} %</output>${extra}</div>`;
const gridTile = () => { const q = casillas(); return tile("grid", "rejilla", q ? q.texto : "Cuadrícula", `aria-pressed="${!!q}" ${q ? `aria-label="${q.texto}, cuadrícula"` : ""}`); };
const marcasTile = () => tile("marcas", "marcas", "Marcas", `aria-pressed="${A.marcas}"`);
const deshTile = () => tile("deshacer", "deshacer", "Deshacer", HIST.length ? "" : "disabled");
const listo = tile("listo", "listo", "Listo");
function panelHTML() {
  if (!PREF.panel && !SUB) return `<div class="c-mini"><button class="cbtn" data-acc="mostrar" id="c-mostrar" aria-expanded="false">${ico("desplegar")}Mostrar controles</button></div>`;
  if (SUB === "esq") { const p = A.papel, [w, h] = medidaHoja(); return `<p class="c-txt"><b>Esquinas.</b> Lleva cada círculo a una esquina de tu hoja. La foto se coloca dentro, sin estirarse.</p>
    <div class="c-seg" role="group" aria-label="Medida de tu hoja">${DIN.map(d => `<button data-papel-t="${d[0]}" aria-pressed="${p.t === d[0]}">${d[0]}</button>`).join("")}<button data-papel-t="otra" aria-pressed="${p.t === "otra"}">${p.t === "otra" ? `${cm(w)} × ${cm(h)} cm` : "Otra"}</button></div>
    <div class="c-herr">${deshTile()}${tile("enderezar", "recarga", "Quitar", 'aria-label="Quitar las esquinas"')}${listo}</div>`; }
  if (SUB === "persp") { const P = A.persp, n = P && P.ver ? P.n : 0; return `<p class="c-txt"><b>Perspectiva.</b> ${n ? "Pon las dos líneas gruesas sobre dos bordes que se alejan juntos, como un alero y un zócalo." : "Elige cuántos puntos de fuga: 1 si miras una calle de frente; 2 si miras una esquina."}</p>
    <div class="c-seg" role="group" aria-label="Puntos de fuga">${["Sin líneas", "1 punto", "2 puntos"].map((t, i) => `<button data-fugas="${i}" aria-pressed="${n === i}">${t}</button>`).join("")}</div>
    ${n === 2 ? `<div class="c-seg" role="group" aria-label="Punto de fuga que se ajusta">${["Ajustar el izquierdo", "Ajustar el derecho"].map((t, i) => `<button data-fuga="${i}" aria-pressed="${FUGA_I === i}">${t}</button>`).join("")}</div>` : ""}
    <div class="c-herr">${deshTile()}${listo}</div>`; }
  if (SUB === "goma") return `<p class="c-txt"><b>Goma.</b> Pasa el dedo por las líneas que no vas a dibujar.</p>
    <div class="c-seg" role="group" aria-label="Tamaño de la goma">${["Fina", "Media", "Gruesa"].map((t, i) => `<button data-goma="${i}" aria-pressed="${GOMA_R === i}">${t}</button>`).join("")}</div>
    <div class="c-herr">${deshTile()}${tile("gomatodo", "recarga", "Recuperar", A.goma.length ? 'aria-label="Recuperar todo lo borrado"' : 'disabled aria-label="Recuperar todo lo borrado"')}${listo}</div>`;
  if (SUB === "zoom" && CAPS.zoom) { const z = A.zoom || CAPS.zoom.min; return `<div class="c-fila"><label for="c-zoom">Zoom</label><input type="range" id="c-zoom" min="${CAPS.zoom.min}" max="${CAPS.zoom.max}" step="${CAPS.zoom.step || 0.1}" value="${z}"><output id="c-zoom-v" for="c-zoom">${cm(z)}×</output></div>
    <p class="c-txt">Ajústalo antes de encajar la foto: cambia el tamaño del papel en la pantalla.</p><div class="c-herr">${listo}</div>`; }
  if (SUB === "lineas") {
    const ps = PARAMS[A.modo] || [], col = PREF.color, icCol = col === "doble" ? "lineaDoble" : col === "blanco" ? "lineaBlanca" : "lineaNegra", lin = A.modo === "lapiz" || A.modo === "contorno";
    return `${vistasHTML()}<div class="c-params">${ps.map(([k, l, a, b]) => `<div class="c-par" role="group" aria-labelledby="l-${k}"><span class="c-par-l" id="l-${k}">${l}</span>
      <button class="cbtn solo" data-campo="${k}" data-d="-1" aria-label="Menos ${l.toLowerCase()}" ${A[k] <= a ? "disabled" : ""}>−</button>
      <output id="v-${k}" aria-live="polite">${A[k]}</output>
      <button class="cbtn solo" data-campo="${k}" data-d="1" aria-label="Más ${l.toLowerCase()}" ${A[k] >= b ? "disabled" : ""}>+</button></div>`).join("") || `<p class="c-txt">La foto no tiene ajustes. Elige una etapa con líneas.</p>`}</div>
      <div class="c-herr">${lin ? tile("color", icCol, COLORES.find(c => c[0] === col)[1].replace(/^./, m => m.toUpperCase()), `aria-label="${COLORES.find(c => c[0] === col)[1].replace(/^./, m => m.toUpperCase())}, color de la línea"`) : ""}${ps.length ? tile("goma", "goma", "Goma") : ""}${listo}</div>`;
  }
  return `${opHTML("c-op", `<button class="cbtn solo" data-acc="ocultar" id="c-ocultar" aria-expanded="true" aria-label="Ocultar controles">${ico("plegar")}</button>`)}
  ${vistasHTML()}
  <div class="c-herr" role="toolbar" aria-label="Colocar la foto">
    ${deshTile()}${tile("centrar", "centrar", "Centrar")}${tile("girar", "girar", "Girar 90°")}${tile("espejo", "espejo", "Espejo", `aria-pressed="${A.espejo}"`)}${tile("esq", "esquinas", "Esquinas", `aria-pressed="${!!A.papel}" ${MESA ? "disabled" : ""}`)}
    ${tile("recortar", "recorte", "Tu hoja")}${gridTile()}${marcasTile()}${tile("lineas", "mandos", "Ajustar")}${tile("mas", "mas", "Más")}
  </div>`;
}
// Dibujando: la foto está quieta y todo lo que se usa sigue a mano
function tiraHTML() {
  const desb = `<button class="cbtn tile c-desbloq" id="c-desbloq"><span class="anillo" aria-hidden="true"></span>${ico("abierto")}<span>Mantén para desbloquear</span></button>`;
  if (MESA) return `<div class="c-tira-fila">${desb}</div>`; // nada más: la mano se apoya encima de la pantalla
  return `${opHTML("c-op2")}
    ${ETAPAS_ABIERTAS ? `${vistasHTML()}<div class="c-tira-fila">${gridTile()}${marcasTile()}${tile("lineas2", "lapiz", "Línea", `aria-label="Línea ${COLORES.find(c => c[0] === PREF.color)[1]}"`)}${A.persp ? tile("fugas", "fuga", "Fugas", `aria-pressed="${A.persp.ver}" aria-label="Fugas, líneas de perspectiva"`) : ""}${tile("video", "video", "Vídeo", `aria-pressed="${VID.on}"`)}</div>` : ""}
    <div class="c-tira-fila">${tile("etapas", "etapas", "Etapas", `aria-expanded="${ETAPAS_ABIERTAS}"`)}${tile("papel", "ojo", "Ver papel", 'data-papel aria-pressed="false" title="Mantén pulsado para ver tu papel"')}
    ${tile("parp", "parpadeo", "Parpadeo", `aria-pressed="${parpadeo}"`)}${tile("lupa", "lupa", LUPA > 1 ? `Lupa ${cm(LUPA)}×` : "Lupa", `aria-pressed="${LUPA > 1}"`)}${desb}</div>`;
}
function pintaPanel(foco) {
  const p = bloqueado ? $("#c-tira") : $("#c-panel"); p.innerHTML = bloqueado ? tiraHTML() : panelHTML();
  if (!bloqueado) p.classList.toggle("plegado", !PREF.panel && !SUB);
  $("#c-rec").hidden = !VID.on;
  if (foco) { const e = p.querySelector(foco); e && e.focus({ preventScroll: true }); }
}
const quitaToast = () => $("#toast").classList.remove("on");
function sub(k, foco) { quitaToast(); SUB = k; ESQ_I = 0; pintaPanel(foco); sucio(); }
function estado(msg) { $("#c-estado").textContent = msg || ""; }
function colorBarra(oscuro) { $$('meta[name="theme-color"]').forEach(m => { if (!m.dataset.orig) m.dataset.orig = m.content; m.content = oscuro ? "#000000" : m.dataset.orig; }); }
// Hasta la 3.0 «Esquinas» deformaba la foto. Se pasa a una hoja con la forma de la foto, que se ve exactamente igual
function migraEsq() {
  if (!A.esq) return; const e = A.esq; A.esq = null; if (!A.tr || A.papel || MESA) return;
  const w = BASE.width, h = BASE.height, t = A.tr, k = fit() * t.s, c = Math.cos(t.r) * k, s = Math.sin(t.r) * k, an = A.ancho || 21, al = an * h / w;
  const q = ESQ0.map(([u, v], i) => { const x = (u - 0.5 + e[i][0]) * w, y = (v - 0.5 + e[i][1]) * h; return [t.x + x * c - y * s, t.y + x * s + y * c]; });
  A.papel = { q, t: "otra", a: Math.min(an, al), b: Math.max(an, al) }; coloca();
}
async function abreCalco(mesa) {
  if (!BASE) return; MESA = mesa === true;
  sitioMesa(); enCalco = true; bloqueado = false; verPapel = false; SUB = ""; HIST = []; LUPA = 1; LX = LY = 0; ETAPAS_ABIERTAS = false; $("#c-tira").hidden = true;
  document.body.classList.add("calcando"); CAL.hidden = false; CAL.classList.remove("bloqueado"); colorBarra(true);
  if (!history.state || !history.state.calco) history.pushState({ calco: 1 }, "");
  mide(false); migraEsq(); pintaPanel();
  if (!A.tr) { A.tr = { x: 0, y: 0, s: 1, r: 0 }; coloca(); }
  rehaceCapa(); sucio();
  $("#c-salir").focus({ preventScroll: true });
  await enciendeCam(); pideWake();
}
function cierraCalco(desdeHistoria) {
  if (!enCalco) return;
  dejaEsq(); enCalco = false; paraVideo(); paraCam(); sueltaWake(); paraParpadeo(); guardaYa(); colorBarra(false);
  CAL.hidden = true; document.body.classList.remove("calcando"); $("#c-aviso").hidden = true; estado("");
  if (!desdeHistoria && history.state && history.state.calco) history.back();
  render(); const b = $(`[data-abre="${A && A.id}"]`) || $("#p-foto"); b && b.focus();
  if (VID.fr.length > 9 && !VID.visto) { VID.visto = true; setTimeout(() => { if (!enCalco) abreVideo(); }, 250); }
}

/* ----- Cámara ----- */
let encendiendo = false, reintentos = 0;
async function enciendeCam() {
  if (encendiendo) return; encendiendo = true;
  paraCam(); camOK = false; CAL.classList.remove("sin-cam"); CAL.classList.toggle("mesa", MESA);
  if (MESA) { CAL.classList.add("sin-cam"); $("#c-aviso").hidden = true; estado(""); encendiendo = false; return; }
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
    CAPS = (tr && tr.getCapabilities) ? (tr.getCapabilities() || {}) : {}; linterna = false;
    if (A.zoom && CAPS.zoom) aplicaCam({ zoom: clamp(A.zoom, CAPS.zoom.min, CAPS.zoom.max) });
    try { CAMS = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === "videoinput" && d.deviceId); } catch (e) { CAMS = []; }
    camOK = true; reintentos = 0; $("#c-aviso").hidden = true; estado("");
    if (!store.get("calco-visto", 0) && !SIN_GUARDAR.has(A.id)) { store.set("calco-visto", 1); toast("Mueve la foto con un dedo; con dos, cambia su tamaño y gírala. Luego toca «Dibujar»."); }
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
  a.innerHTML = `<p><b>${esc(msg)}</b></p><p>Para dar permiso en el iPhone o el iPad: Ajustes › Apps › Safari › Cámara › Permitir (si la tienes instalada, vuelve a abrirla después). En Android, toca el candado de la barra de la dirección.</p><p>Sin cámara también puedes calcar: pon el papel encima de la pantalla, como en una mesa de luz.</p>
    <div class="fila"><button class="cbtn" data-acc="reint">${ico("camara")}Reintentar</button><button class="cbtn" data-acc="sincam">Mesa de luz (sin cámara)</button></div>`;
  a.hidden = false;
}
function paraCam() { if (STREAM) { STREAM.getTracks().forEach(t => { t.removeEventListener("ended", camCortada); t.stop(); }); STREAM = null; } video.srcObject = null; camOK = false; }
async function pideWake() { try { if ("wakeLock" in navigator && enCalco && document.visibilityState === "visible") { wakeLock = await navigator.wakeLock.request("screen"); } } catch (e) { wakeLock = null; } }
function sueltaWake() { try { wakeLock && wakeLock.release(); } catch (e) {} wakeLock = null; }
function paraParpadeo() { parpadeo = false; faseOculta = false; clearTimeout(parpT); }
function cicloParpadeo() { if (!parpadeo) return; faseOculta = !faseOculta; sucio(); parpT = setTimeout(cicloParpadeo, faseOculta ? 600 : 1300); }
function marcaPulsados() {
  $$('[data-acc="parp"]').forEach(b => b.setAttribute("aria-pressed", String(parpadeo)));
  $$("[data-op]").forEach(i => { i.value = opac(); i.setAttribute("aria-valuetext", `Se ve la foto al ${opac()} %`); });
  $$(".op-v").forEach(o => { o.textContent = opac() + " %"; });
}
function bloquea(si) {
  dejaEsq();
  bloqueado = si; SUB = ""; LUPA = 1; LX = LY = 0; const seguia = VID.on; if (!si && seguia) { paraVideo(); VID.pausa = true; }
  CAL.classList.toggle("bloqueado", si); $("#c-tira").hidden = !si;
  punteros.clear(); gesto = null; pintaPanel(); marcaPulsados(); sucio();
  if (si && VID.pausa && !MESA) { VID.pausa = false; VID.on = true; imagenVideo(); pintaPanel(); }
  if (si) { $("#c-desbloq").focus({ preventScroll: true }); toast(MESA ? "Pon el papel encima de la pantalla y dibuja." : "La foto ya no se mueve. A dibujar."); }
  else { if (parpadeo) { paraParpadeo(); sucio(); } $("#c-bloq").focus({ preventScroll: true }); toast(seguia ? "Desbloqueada. El vídeo sigue cuando vuelvas a «Dibujar»." : "Desbloqueada: puedes mover la foto."); }
}

/* ----- Gestos: un dedo mueve; dos cambian el tamaño y giran ----- */
const punteros = new Map(); let gesto = null;
function iniGesto() { gesto = { tr: Object.assign({}, A.tr), l: LUPA, lx: LX, ly: LY, p: [...punteros.values()].map(o => ({ x: o.x, y: o.y })) }; }
function aplicaGesto() {
  const p = [...punteros.values()], g = gesto; if (!g || !p.length) return;
  // Se mueve sobre el plano de la hoja (si está marcada) y así la perspectiva se mantiene
  const t = g.tr, f = q => q.slice(0, 2).map(o => aPlano(o.x, o.y)), P0 = f(g.p), P1 = f(p); if (P0.includes(null) || P1.includes(null)) return;
  if (p.length === 1 && g.p.length === 1) { A.tr = { x: t.x + P1[0][0] - P0[0][0], y: t.y + P1[0][1] - P0[0][1], s: t.s, r: t.r }; }
  else if (p.length >= 2 && g.p.length >= 2) {
    const [a0, b0] = P0, [a, b] = P1, s = topeS(t.s * lado(a, b) / (lado(a0, b0) || 1)), k = s / t.s;
    const dr = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.atan2(b0[1] - a0[1], b0[0] - a0[0]), cs = Math.cos(dr), sn = Math.sin(dr);
    const ox = t.x - (a0[0] + b0[0]) / 2, oy = t.y - (a0[1] + b0[1]) / 2;
    A.tr = { x: (a[0] + b[0]) / 2 + k * (ox * cs - oy * sn), y: (a[1] + b[1]) / 2 + k * (ox * sn + oy * cs), s, r: t.r + dr };
  }
  sucio(); guardaPronto();
}
let antesG = null, esqG = null, gomaG = null, puntaG = null;
// Dibujando, los gestos mueven la lupa (el papel y la foto a la vez), nunca la foto
function topeLupa() { LX = clamp(LX, -(LUPA - 1) * W / 2, (LUPA - 1) * W / 2); LY = clamp(LY, -(LUPA - 1) * H / 2, (LUPA - 1) * H / 2); }
function gestoLupa() {
  const p = [...punteros.values()], g = gesto; if (!g || !p.length) return;
  if (p.length === 1) { LX = g.lx + p[0].x - g.p[0].x; LY = g.ly + p[0].y - g.p[0].y; }
  else {
    const c0x = (g.p[0].x + g.p[1].x) / 2 - W / 2, c0y = (g.p[0].y + g.p[1].y) / 2 - H / 2, cx = (p[0].x + p[1].x) / 2 - W / 2, cy = (p[0].y + p[1].y) / 2 - H / 2;
    LUPA = clamp(g.l * Math.hypot(p[1].x - p[0].x, p[1].y - p[0].y) / (Math.hypot(g.p[1].x - g.p[0].x, g.p[1].y - g.p[0].y) || 1), 1, 5); if (LUPA < 1.05) LUPA = 1;
    const k = LUPA / g.l; LX = cx + (g.lx - c0x) * k; LY = cy + (g.ly - c0y) * k;
  }
  topeLupa(); sucio();
}
function puntoFoto(x, y) { const [px, py] = aplica(inversa(por(matriz(), aPixel())), x, y), [ox, oy] = marcoBase(); return [(px + ox) / ORIG.width, (py + oy) / ORIG.height]; }
function convexo(q) { let mn = 1e9; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], c = q[(i + 2) % 4]; mn = Math.min(mn, (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])); } return mn > W * H * 0.004; }
function mueveEsq(i, q0, dx, dy) {
  const q = q0.map(p => [...p]); q[i] = [q[i][0] + dx, q[i][1] + dy]; if (!convexo(q)) return;
  const antes = medidaHoja()[0]; A.papel = Object.assign({}, A.papel, { q }); ESQ_NUEVA = false;
  if (medidaHoja()[0] !== antes) coloca(); // la hoja ha pasado de vertical a apaisada, o al revés
  sucio(); guardaPronto();
}
// Al entrar en «Esquinas» por primera vez: una hoja en medio de la pantalla, con la foto dentro
function empiezaEsq() {
  ESQ_NUEVA = false; if (A.papel) return;
  anota(); const z = zona(), r = A.tr.r, ap = (Math.abs(Math.sin(r)) < 0.7) === (BASE.width >= BASE.height), d = DIN[1], w = ap ? d[2] : d[1], h = ap ? d[1] : d[2], k = Math.min((z.x1 - z.x0) / w, (z.y1 - z.y0) / h) * 0.8;
  const cx = (z.x0 + z.x1) / 2 - W / 2, cy = (z.y0 + z.y1) / 2 - H / 2;
  A.papel = { q: ESQ0.map(([u, v]) => [cx + (u - 0.5) * w * k, cy + (v - 0.5) * h * k]), t: "A4", a: d[1], b: d[2] };
  if (A.grid && !A.gcm) A.gcm = 2;
  A.tr = Object.assign({}, A.tr, { r: Math.round(r / (Math.PI / 2)) * (Math.PI / 2) }); coloca(); ESQ_NUEVA = true;
}
function ponHoja(t, a, b) { anota(); A.papel = Object.assign({}, A.papel, { t, a: Math.min(a, b), b: Math.max(a, b) }); ESQ_NUEVA = false; coloca(); guardaPronto(); pintaPanel(`[data-papel-t="${t}"]`); sucio(); }
function abreOtraHoja() {
  const [w, h] = medidaHoja();
  openSheet("Medida de tu hoja", `<p class="hint">Mide el papel o la página del cuaderno.</p><div class="of-n"><label for="oh-a">Ancho en cm</label><input id="oh-a" type="text" inputmode="decimal" maxlength="5" value="${cm(w)}"></div><div class="of-n"><label for="oh-b">Alto en cm</label><input id="oh-b" type="text" inputmode="decimal" maxlength="5" value="${cm(h)}"></div><p class="estado" id="oh-msg" role="status"></p>`, `<button class="btn primary block" id="oh-ok">Aplicar</button>`);
}
/* ----- Mover las puntas de las líneas de perspectiva ----- */
function muevePunta(i, g0, du, dv) {
  const g = [...g0]; g[2 * i] += du; g[2 * i + 1] += dv; const j = i ^ 1; if (Math.hypot((g[2 * i] - g[2 * j]) * ORIG.width, (g[2 * i + 1] - g[2 * j + 1]) * ORIG.height) < 0.03 * Math.max(ORIG.width, ORIG.height)) return;
  A.persp = Object.assign({}, A.persp, { seg: A.persp.seg.map((s, k) => k === FUGA_I ? g : s) }); sucio(); guardaPronto();
}
function ponFugas(n) {
  anota(); const P = A.persp;
  if (!n) A.persp = P ? Object.assign({}, P, { ver: false }) : null;
  else { A.persp = { n, ver: true, seg: P && P.n === n ? P.seg : n === 1 ? [PERSP0[1], PERSP0[2][1]] : PERSP0[2] }; FUGA_I = PUNTA_I = 0; }
  guardaPronto(); pintaPanel(`[data-fugas="${n}"]`); sucio();
}
cv.addEventListener("pointerdown", e => {
  if (!enCalco || !A || !A.tr || (bloqueado && MESA)) return;
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  const q = { x: e.clientX, y: e.clientY }, uno = !punteros.size; punteros.set(e.pointerId, q);
  if (bloqueado) { iniGesto(); return; }
  if (uno) { antesG = foto1(); esqG = gomaG = puntaG = null; }
  if (uno && SUB === "esq") {
    let m = 48, i0 = -1; hojaPantalla().forEach(([x, y], i) => { const d = Math.hypot(x - q.x, y - q.y); if (d < m) { m = d; i0 = i; } });
    if (i0 >= 0) { ESQ_I = i0; esqG = { i: i0, x: q.x, y: q.y, e: A.papel.q }; sucio(); return; }
  }
  if (uno && SUB === "persp" && A.persp && A.persp.ver) {
    let m = 40, i0 = -1; puntasPantalla().forEach(([x, y], i) => { const d = Math.hypot(x - q.x, y - q.y); if (d < m) { m = d; i0 = i; } });
    if (i0 >= 0) { PUNTA_I = i0; puntaG = { i: i0, p: puntoFoto(q.x, q.y), g: A.persp.seg[FUGA_I] }; sucio(); return; }
  }
  if (uno && SUB === "goma") {
    const k = escala(), g = { r: [5, 11, 22][GOMA_R] / k / Math.max(ORIG.width, ORIG.height), p: puntoFoto(q.x, q.y) };
    A.goma = [...A.goma, g]; gomaG = g; recompone(); return;
  }
  // Un segundo dedo mientras se borra o se mueve una esquina no hace nada
  if (!esqG && !gomaG && !puntaG) iniGesto();
});
cv.addEventListener("pointermove", e => {
  if (!punteros.has(e.pointerId)) return; const q = { x: e.clientX, y: e.clientY }; punteros.set(e.pointerId, q);
  if (bloqueado) { gestoLupa(); return; }
  if (esqG) { if (e.pointerId === [...punteros.keys()][0]) mueveEsq(esqG.i, esqG.e, q.x - esqG.x, q.y - esqG.y); return; }
  if (puntaG) { if (e.pointerId === [...punteros.keys()][0]) { const p = puntoFoto(q.x, q.y); muevePunta(puntaG.i, puntaG.g, p[0] - puntaG.p[0], p[1] - puntaG.p[1]); } return; }
  if (gomaG) { if (e.pointerId === [...punteros.keys()][0]) { const p = gomaG.p, n = p.length; gomaG.p.push(...puntoFoto(q.x, q.y));
    const x = CAPA.getContext("2d"); x.save(); x.globalCompositeOperation = "destination-out"; x.lineCap = "round"; if (A.modo !== "foto") trazoGoma(x, { r: gomaG.r, p: gomaG.p.slice(n - 2) }); x.restore(); CAPA_N++; sucio(); } return; }
  aplicaGesto();
});
const finPuntero = e => {
  if (!punteros.has(e.pointerId)) return; punteros.delete(e.pointerId);
  if (bloqueado) { iniGesto(); if (!punteros.size) { const b = $('#c-tira [data-acc="lupa"]'); if (b) { b.setAttribute("aria-pressed", String(LUPA > 1)); b.lastElementChild.textContent = LUPA > 1 ? `Lupa ${cm(LUPA)}×` : "Lupa"; } } return; }
  if (!punteros.size) {
    if (antesG && (JSON.stringify(antesG.tr) !== JSON.stringify(A.tr) || antesG.papel !== A.papel || antesG.persp !== A.persp || antesG.goma !== A.goma)) { anota(antesG); guardaPronto(); if (SUB) pintaPanel(); }
    antesG = esqG = gomaG = puntaG = null;
  }
  if (!esqG && !gomaG && !puntaG) iniGesto();
};
cv.addEventListener("pointerup", finPuntero); cv.addEventListener("pointercancel", finPuntero); cv.addEventListener("lostpointercapture", finPuntero);
let ruedaT = 0; // la rueda y las flechas cuentan como un solo cambio mientras son seguidas
function anotaSeguido() { if (Date.now() - ruedaT > 900) anota(); ruedaT = Date.now(); }
cv.addEventListener("wheel", e => {
  if (bloqueado || !enCalco || !A || !A.tr) return; e.preventDefault(); anotaSeguido();
  const t = A.tr, c = aPlano(e.clientX, e.clientY); if (!c) return; const s = topeS(t.s * Math.exp(-e.deltaY * 0.0015)), k = s / t.s;
  A.tr = { x: c[0] + (t.x - c[0]) * k, y: c[1] + (t.y - c[1]) * k, s, r: t.r }; sucio(); guardaPronto();
}, { passive: false });
cv.addEventListener("keydown", e => {
  if (bloqueado || !A || !A.tr) return;
  const paso = e.shiftKey ? 40 : 8;
  if (SUB === "esq") {
    const d = { ArrowLeft: [-paso, 0], ArrowRight: [paso, 0], ArrowUp: [0, -paso], ArrowDown: [0, paso] }[e.key];
    if (/^[1-4]$/.test(e.key)) { ESQ_I = +e.key - 1; sucio(); e.preventDefault(); return; }
    if (d) { anotaSeguido(); mueveEsq(ESQ_I, A.papel.q, d[0], d[1]); e.preventDefault(); return; }
  }
  if (SUB === "persp" && A.persp && A.persp.ver) {
    const d = { ArrowLeft: [-paso, 0], ArrowRight: [paso, 0], ArrowUp: [0, -paso], ArrowDown: [0, paso] }[e.key];
    if (/^[1-4]$/.test(e.key)) { PUNTA_I = +e.key - 1; sucio(); e.preventDefault(); return; }
    if (d) { const z = puntasPantalla()[PUNTA_I], a = puntoFoto(...z), b = puntoFoto(z[0] + d[0], z[1] + d[1]); anotaSeguido(); muevePunta(PUNTA_I, A.persp.seg[FUGA_I], b[0] - a[0], b[1] - a[1]); e.preventDefault(); return; }
  }
  if (!/^(Arrow|[-+=_[\]]$)/.test(e.key)) return;
  anotaSeguido(); A.tr = Object.assign({}, A.tr); const t = A.tr, pm = A.papel ? paso / 40 : paso; let hecho = true; // sobre la hoja, 2 mm (o 1 cm con mayúsculas)
  switch (e.key) {
    case "ArrowLeft": t.x -= pm; break; case "ArrowRight": t.x += pm; break;
    case "ArrowUp": t.y -= pm; break; case "ArrowDown": t.y += pm; break;
    case "+": case "=": t.s = topeS(t.s * 1.05); break;
    case "-": case "_": t.s = topeS(t.s / 1.05); break;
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
  if (el.hasAttribute("data-op")) { PREF.ops[A.modo] = +el.value; marcaPulsados(); sucio(); guardaPronto(); }
  else if (el.id === "c-zoom") { A.zoom = +el.value; $("#c-zoom-v").textContent = cm(A.zoom) + "×"; clearTimeout(zoomT); zoomT = setTimeout(() => aplicaCam({ zoom: A.zoom }), 60); guardaPronto(); }
});
function cambiaModo(o, foco) { Object.assign(A, o); guardaPronto(); rehaceCapa(); pintaPanel(foco); }
const ajustes1 = () => ({ detalle: A.detalle, grosor: A.grosor, tonos: A.tonos, suave: A.suave });
// Cambia de etapa sin mover la foto; cada etapa recuerda los ajustes que se le hayan hecho
function cambiaVista(k, foco) {
  A.aj = Object.assign({}, A.aj, { [A.vista]: ajustes1() });
  if (bloqueado && H < 700) ETAPAS_ABIERTAS = false; // en pantallas pequeñas se recoge para ver el dibujo
  cambiaModo(Object.assign({ vista: k }, vistaDe(k)[3], A.aj[k]), foco); marcaPulsados();
}
function accion(acc, b) {
  switch (acc) {
    case "salir": cierraCalco(); break;
    case "ayuda": abreAyuda(); break;
    case "bloq": bloquea(true); break;
    case "deshacer": deshace(); break;
    case "listo": { const k = { esq: "esq", persp: "mas" }[SUB] || "lineas"; dejaEsq(); sub("", `[data-acc="${k}"]`); } break;
    case "esq": empiezaEsq(); sub("esq"); cv.focus({ preventScroll: true }); break;
    case "enderezar": anota(); A.papel = null; ESQ_NUEVA = false; coloca(); sub("", '[data-acc="esq"]'); break;
    case "persp": closeSheet(); if (!A.persp || !A.persp.ver) { if (A.persp) ponFugas(A.persp.n); } sub("persp"); cv.focus({ preventScroll: true }); break;
    case "fugas": A.persp = Object.assign({}, A.persp, { ver: !A.persp.ver }); guardaPronto(); pintaPanel('[data-acc="fugas"]'); sucio(); break;
    case "lineas": sub("lineas", '[data-acc="listo"]'); break;
    case "goma": sub("goma", '[data-acc="listo"]'); break;
    case "gomatodo": anota(); A.goma = []; guardaPronto(); recompone(); pintaPanel(); break;
    case "zoom": closeSheet(); sub("zoom", "#c-zoom"); break;
    case "etapas": ETAPAS_ABIERTAS = !ETAPAS_ABIERTAS; pintaPanel('[data-acc="etapas"]'); break;
    case "lupa": LUPA = LUPA < 1.9 ? 2 : LUPA < 2.9 ? 3 : 1; LX = LY = 0; pintaPanel('[data-acc="lupa"]'); sucio(); if (LUPA === 2) toast("Arrastra con un dedo para ver otra parte. La foto sigue encajada."); break;
    case "video": if (VID.on) paraVideo(); else iniVideo(); if ($("#sheet").hidden) pintaPanel('[data-acc="video"]'); else abreVideo(); break;
    case "verVideo": abreVideo(); break;
    case "mesa": closeSheet(); cambiaMesa(!MESA); reintentos = 0; enciendeCam(); toast(MESA ? "Mesa de luz: sube el brillo, coloca la foto y toca «Dibujar»." : "Con la cámara."); break;
    case "parp": parpadeo = !parpadeo; faseOculta = false; clearTimeout(parpT); if (parpadeo) parpT = setTimeout(cicloParpadeo, 1300); marcaPulsados(); sucio(); break;
    case "grid": { const enCm = anchoReal() > 0, L = enCm ? REJILLAS_CM : REJILLAS, k = enCm ? "gcm" : "grid"; A[k] = L[(L.indexOf(A[k]) + 1) % L.length]; guardaPronto(); pintaPanel('[data-acc="grid"]'); sucio(); break; }
    case "marcas": A.marcas = !A.marcas; guardaPronto(); pintaPanel('[data-acc="marcas"]'); sucio();
      if (A.marcas && !store.get("calco-marcas-visto", 0)) { store.set("calco-marcas-visto", 1); toast("Marca a lápiz las cuatro cruces en tu papel: si el móvil se mueve, vuelve a encajarlas."); } break;
    case "espejo": anota(); A.espejo = !A.espejo; guardaPronto(); pintaPanel('[data-acc="espejo"]'); sucio(); break;
    case "color": case "lineas2": { const i = COLORES.findIndex(c => c[0] === PREF.color); PREF.color = COLORES[(i + 1) % COLORES.length][0]; savePref(); if (RES) recompone(); pintaPanel(`[data-acc="${acc}"]`); toast("Línea " + COLORES.find(c => c[0] === PREF.color)[1] + "."); break; }
    case "girar": anota(); A.tr.r = Math.round((A.tr.r + Math.PI / 2) / (Math.PI / 2)) * (Math.PI / 2); coloca(); break;
    case "centrar": anota(); A.tr.r = 0; coloca(); pintaPanel('[data-acc="centrar"]'); toast("Foto centrada.", "Deshacer", deshace); break;
    case "otra": closeSheet(); $("#c-file").click(); break;
    case "mas": abreMas(); break;
    case "ocultar": PREF.panel = false; savePref(); pintaPanel("#c-mostrar"); break;
    case "mostrar": PREF.panel = true; savePref(); pintaPanel("#c-ocultar"); break;
    case "reint": reintentos = 0; enciendeCam(); break;
    case "sincam": cambiaMesa(true); enciendeCam(); cv.focus(); break;
    case "recortar": abreRecorte(); break;
    case "guardar-img": guardaLineas(false); break;
    case "guardar-svg": guardaSVG(); break;
    case "imprimir": guardaLineas(true); break;
    case "linterna": aplicaCam({ torch: !linterna }).then(ok => { if (ok) { linterna = !linterna; b && b.setAttribute("aria-pressed", String(linterna)); } else toast("Este móvil no deja encender la linterna desde el navegador."); }); break;
    default:
      if (acc && acc.startsWith("cam-")) { PREF.cam = b.dataset.cam || ""; A.zoom = 0; if (MESA) cambiaMesa(false); savePref(); closeSheet(); reintentos = 0; enciendeCam(); }
  }
}
CAL.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || b.disabled) return;
  if (b.dataset.vista) { cambiaVista(b.dataset.vista, `[data-vista="${b.dataset.vista}"]`); return; }
  if (b.dataset.papelT) { const d = DIN.find(x => x[0] === b.dataset.papelT); if (d) ponHoja(...d); else abreOtraHoja(); return; }
  if (b.dataset.fugas) { ponFugas(+b.dataset.fugas); return; }
  if (b.dataset.fuga) { FUGA_I = +b.dataset.fuga; PUNTA_I = 0; pintaPanel(`[data-fuga="${FUGA_I}"]`); sucio(); return; }
  if (b.dataset.goma) { GOMA_R = +b.dataset.goma; pintaPanel(`[data-goma="${GOMA_R}"]`); return; }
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
const esDesb = e => e.target.closest && e.target.closest("#c-desbloq");
CAL.addEventListener("pointerdown", e => { const b = esDesb(e); if (!b) return; e.preventDefault(); b.classList.add("pulsando"); clearTimeout(desbT); desbT = setTimeout(() => { desbT = 0; bloquea(false); }, MESA ? 2000 : 800); });
const desbNo = () => { if (!desbT) return; clearTimeout(desbT); desbT = 0; const b = $("#c-desbloq"); b && b.classList.remove("pulsando"); };
["pointerup", "pointercancel"].forEach(n => addEventListener(n, desbNo));
CAL.addEventListener("keydown", e => { if (e.key === "Enter" && esDesb(e)) { e.preventDefault(); bloquea(false); } });
CAL.addEventListener("click", e => { if (!esDesb(e) || !bloqueado) return; estado("Mantén pulsado el botón para desbloquear."); setTimeout(() => estado(""), 2200); });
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
  if (document.visibilityState === "hidden") { papelOff(); paraCam(); sueltaWake(); guardaYa(); }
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
    // Se guardan las seis últimas; las fijadas no cuentan ni se quitan
    let quitada = null; const sueltas = FOTOS.filter(x => !x.fija);
    if (sueltas.length > MAX_FOTOS) { quitada = sueltas[sueltas.length - 1]; await borraFoto(quitada.id); }
    const guardada = await guardaFicha(f);
    construyeBase();
    if (desdeCalco) { HIST = []; SUB = ""; A.enMesa = MESA; A.tr = { x: 0, y: 0, s: 1, r: 0 }; pintaPanel(); coloca(); rehaceCapa(); toast("Foto cambiada."); } else abreCalco();
    if (quitada) avisaBorrada(quitada, `Se guardan ${MAX_FOTOS} fotos: se ha quitado «${quitada.nombre}», la más antigua. Puedes fijar las que quieras conservar.`);
    if (!guardada) avisaSinGuardar();
  } catch (e) { toast("No se ha podido abrir esa imagen. Prueba con otra (JPEG, PNG o SVG)."); }
  finally { if (url) URL.revokeObjectURL(url); }
}
async function abreGuardada(id, mesa) {
  const f = FOTOS.find(x => x.id === id); if (!f) return;
  try {
    const img = await cargaImg(miniatura(f)); ORIG = aCanvas(img); A = f; A.fecha = Date.now();
    FOTOS.sort((a, b) => b.fecha - a.fecha); construyeBase(); guardaYa(); abreCalco(mesa);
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
  if (b.dataset.opFoto) { abreOpciones(b.dataset.opFoto); return; }
  switch (b.id) {
    case "p-foto": $("#p-file").click(); break;
    case "p-ejemplo": abreEjemplo(); break;
    case "p-pegar": pegaImagen(); break;
    case "p-ajustes": abreAjustes(); break;
    case "ib-how": openInstall(); break;
    case "ib-x": store.set("calco-install-hide", 1); render(); $("#p-foto").focus(); break;
  }
});

/* ===================== GUARDAR O IMPRIMIR LAS LÍNEAS ===================== */
const nombreArchivo = () => (A.nombre || "calco").replace(/[^\p{L}\p{N} ._-]/gu, "").trim() || "calco";
async function entrega(blob, nombre) {
  const file = new File([blob], nombre, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: nombre }); closeSheet(); return; } catch (e) { if (e && e.name === "AbortError") return; } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  closeSheet(); toast("Guardado en Descargas.");
}
// Lo mismo que se ve al calcar: con su espejo, su cuadrícula, sus marcas y lo borrado con la goma
function hojaLimpia(color) {
  const w = BASE.width, h = BASE.height, m = A.marcas ? Math.round(Math.min(w, h) * 0.07) : 0, c = document.createElement("canvas"); c.width = w + 2 * m; c.height = h + 2 * m; const x = c.getContext("2d");
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.save(); x.translate(m, m); if (A.espejo) { x.translate(w, 0); x.scale(-1, 1); }
  x.drawImage(A.modo === "foto" || !RES ? BASE : conGoma(compone(RES, color, A.grosor)), 0, 0); x.restore();
  pintaGuias(x, (px, py) => [px + w / 2 + m, py + h / 2 + m], Math.max(w, h) / 800); c.margen = m; return c;
}
async function guardaLineas(imprimir) {
  if (!BASE) return; const nombre = nombreArchivo();
  if (!imprimir) { const blob = await aBlob(hojaLimpia("negro"), "image/png"); if (!blob) { toast("No se ha podido preparar la imagen."); return; } entrega(blob, nombre + " - lineas.png"); return; }
  const c = hojaLimpia("gris"), url = c.toDataURL("image/png"), apais = c.width > c.height;
  // Con el ancho en centímetros, a su tamaño real si cabe en el A4
  const real = anchoReal(), an = real > 0 ? real * c.width / BASE.width : 0, cabe = an > 0 && an <= (apais ? 28.7 : 20) && an * c.height / c.width <= (apais ? 20 : 28.7);
  if (an && !cabe) toast(`${cm(real)} cm no caben en un A4: se imprime ajustado a la hoja.`);
  const fr = document.createElement("iframe"); fr.style.cssText = "position:fixed;width:0;height:0;border:0;left:-9999px"; fr.setAttribute("aria-hidden", "true");
  fr.srcdoc = `<!doctype html><html><head><title>${esc(nombre)}</title><style>@page{size:A4 ${apais ? "landscape" : "portrait"};margin:5mm}html,body{margin:0;height:100%}body{display:flex;align-items:center;justify-content:center}img{${cabe ? `width:${an.toFixed(2)}cm` : "max-width:100%;max-height:100%"}}</style></head><body><img src="${url}" alt=""></body></html>`;
  fr.onload = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { toast("No se ha podido abrir la impresión. Usa «Guardar imagen» e imprímela desde Fotos."); } setTimeout(() => fr.remove(), 60000); };
  document.body.appendChild(fr); closeSheet();
}
// Las líneas en SVG: nítidas a cualquier tamaño y listas para la Cricut. Lo borrado con la goma se quita de verdad
function svgLineas() {
  const w = BASE.width, h = BASE.height, u = RES.u; let d;
  if (!A.goma.length) d = camino(RES.trazos, u);
  else {
    const [ox, oy] = marcoBase(), M = Math.max(ORIG.width, ORIG.height), seg = [];
    for (const g of A.goma) for (let i = 0; i < g.p.length; i += 2) { const k = Math.min(i + 2, g.p.length - 2); seg.push([g.p[i] * ORIG.width - ox, g.p[i + 1] * ORIG.height - oy, g.p[k] * ORIG.width - ox, g.p[k + 1] * ORIG.height - oy, g.r * M]); }
    const fuera = (x, y) => seg.some(([a, b, c, e, r]) => { const dx = c - a, dy = e - b, t = clamp(((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(a + t * dx - x, b + t * dy - y) < r; });
    const p = RES.trazos.pts, pts = [], lon = []; let k = 0;
    for (const n of RES.trazos.lon) {
      let act = []; const cierra = () => { if (act.length > 2) { lon.push(act.length / 2); pts.push(...act); } act = []; };
      for (let i = k; i < k + n - 1; i++) {
        const x0 = p[2 * i], y0 = p[2 * i + 1], x1 = p[2 * i + 2], y1 = p[2 * i + 3], N = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (2 * u)));
        for (let q = i === k ? 0 : 1; q <= N; q++) { const x = x0 + (x1 - x0) * q / N, y = y0 + (y1 - y0) * q / N; if (fuera(x, y)) cierra(); else { const fin = q === N || !act.length; if (fin || fuera(x0 + (x1 - x0) * (q + 1) / N, y0 + (y1 - y0) * (q + 1) / N)) act.push(x, y); } }
      }
      cierra(); k += n;
    }
    d = camino({ pts, lon }, u);
  }
  const real = anchoReal(), an = real > 0 ? ` width="${+real.toFixed(2)}cm" height="${(real * h / w).toFixed(2)}cm"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"${an}><path${A.espejo ? ` transform="translate(${w} 0) scale(-1 1)"` : ""} d="${d}" fill="none" stroke="#000" stroke-width="${anchoLinea(A.grosor, u).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function guardaSVG() { if (!RES || !RES.trazos) { toast("El SVG sale de las líneas: elige Encaje, Contornos o Detalle."); return; } entrega(new Blob([svgLineas()], { type: "image/svg+xml" }), nombreArchivo() + " - lineas.svg"); }

/* ===================== PEGAR UNA IMAGEN ===================== */
async function pegaImagen() {
  try {
    for (const it of await navigator.clipboard.read()) { const t = it.types.find(x => /^image\//.test(x)); if (t) { abreArchivo(new File([await it.getType(t)], "Imagen pegada", { type: t }), false); return; } }
    toast("No hay ninguna imagen copiada. En otra app, mantén pulsada la imagen y toca «Copiar».");
  } catch (e) { toast("No se ha podido pegar. Prueba con «Elegir una foto»."); }
}
addEventListener("paste", e => { const f = [...(e.clipboardData && e.clipboardData.files || [])].find(x => /^image\//.test(x.type)); if (f && $("#sheet").hidden && !bloqueado) { e.preventDefault(); abreArchivo(f, enCalco); } });

/* ===================== VÍDEO ACELERADO DEL DIBUJO ===================== */
// Una imagen de la cámara cada pocos segundos, solo mientras se dibuja y solo en la memoria. Si son muchas, se deja una de cada dos
const VID = { on: false, pausa: false, fr: [], cada: 2000, t: 0, w: 0, h: 0, url: null, visto: true }, MAX_IMG = 600;
function iniVideo() {
  if (MESA || !camOK) { toast("El vídeo necesita la cámara encendida."); return; }
  if (!bloqueado) { toast("Toca «Dibujar» y empieza el vídeo en «Etapas»."); return; }
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) { toast("Este navegador no sabe hacer vídeos."); return; }
  if (VID.visto) { VID.fr = []; VID.cada = 2000; VID.w = 0; } VID.on = true; VID.visto = false; imagenVideo();
  toast("Grabando: saldrá un vídeo acelerado de tu dibujo, sin la foto.");
}
function paraVideo() { VID.on = VID.pausa = false; clearTimeout(VID.t); $("#c-rec").hidden = true; }
async function imagenVideo() {
  clearTimeout(VID.t); if (!VID.on) return; VID.t = setTimeout(imagenVideo, VID.cada);
  if (!STREAM || !video.videoWidth || document.visibilityState !== "visible") return;
  const vw = video.videoWidth, vh = video.videoHeight; if (!VID.w) { const k = Math.min(1, 1280 / Math.max(vw, vh)); VID.w = Math.round(vw * k / 2) * 2; VID.h = Math.round(vh * k / 2) * 2; }
  const c = document.createElement("canvas"); c.width = VID.w; c.height = VID.h; const k = Math.min(VID.w / vw, VID.h / vh), x = c.getContext("2d"); x.drawImage(video, (VID.w - vw * k) / 2, (VID.h - vh * k) / 2, vw * k, vh * k);
  const b = await aBlob(c, "image/jpeg", 0.75); if (!b) return; VID.fr.push(b);
  if (VID.fr.length > MAX_IMG) { VID.fr = VID.fr.filter((_, i) => i % 2 === 0); VID.cada *= 2; }
}
async function creaVideo(aviso) {
  const c = document.createElement("canvas"); c.width = VID.w; c.height = VID.h; const x = c.getContext("2d"), fr = VID.fr.slice();
  const img = async b => { const u = URL.createObjectURL(b); try { return await cargaImg(u); } finally { URL.revokeObjectURL(u); } };
  x.drawImage(await img(fr[0]), 0, 0);
  const tipo = ["video/mp4", "video/webm"].find(t => MediaRecorder.isTypeSupported(t)) || "", rec = new MediaRecorder(c.captureStream(30), Object.assign({ videoBitsPerSecond: 6e6 }, tipo ? { mimeType: tipo } : {})), tr = [];
  rec.ondataavailable = e => e.data.size && tr.push(e.data); const fin = new Promise(r => { rec.onstop = r; }); rec.start();
  const ms = fr.length < 90 ? 100 : 40, t0 = performance.now();
  for (let i = 0; i < fr.length; i++) { x.drawImage(await img(fr[i]), 0, 0); aviso(Math.round((i + 1) / fr.length * 100)); await new Promise(r => setTimeout(r, Math.max(0, t0 + (i + 1) * ms - performance.now()))); }
  await new Promise(r => setTimeout(r, 700)); rec.stop(); await fin; return new Blob(tr, { type: (rec.mimeType || tipo || "video/webm").split(";")[0] });
}
function abreVideo() {
  const n = VID.fr.length;
  openSheet("Vídeo del dibujo", `<p>${n ? `Hay ${n} imágenes: el vídeo durará unos ${Math.max(1, Math.round(n * (n < 90 ? 0.1 : 0.04)))} segundos.` : "Se toma una imagen de la cámara cada dos segundos mientras dibujas y se juntan en un vídeo corto, sin la foto encima."}</p>
    <p class="hint">Las imágenes no salen de tu móvil y se pierden si cierras la app sin guardar el vídeo.</p>
    ${n > 1 ? `<button class="btn primary block" id="vid-crea">${IC.video}Preparar el vídeo</button><p class="estado" id="vid-msg" role="status"></p>` : `<p class="hint">Para empezar, toca «Dibujar», luego «Etapas» y «Vídeo».</p>`}`, CERRAR);
}

/* ===================== VENTANAS ===================== */
const CERRAR = `<button class="btn block" data-close="1">Cerrar</button>`;
let lastFocus = null;
function openSheet(title, body, foot) {
  const s = $("#sheet");
  quitaToast();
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
function abreAyuda() { openSheet("Cómo se coloca", DIBUJO_COLOCAR + PASOS + "<h3>Consejos</h3>" + CONSEJOS + `<p class="hint">Con el teclado: flechas para mover la foto, <span class="kbd">+</span> y <span class="kbd">−</span> para el tamaño, <span class="kbd">[</span> y <span class="kbd">]</span> para girar. En «Esquinas», <span class="kbd">1</span> a <span class="kbd">4</span> eligen la esquina y las flechas la mueven; en «Perspectiva», igual con las puntas de las líneas.</p>`); }
function abreMas() {
  const act = PREF.cam || (STREAM && STREAM.getVideoTracks()[0] && STREAM.getVideoTracks()[0].getSettings && STREAM.getVideoTracks()[0].getSettings().deviceId);
  const camaras = !MESA && CAMS.length > 1 ? `<div class="seg col" role="group" aria-label="Cámara">${CAMS.map((c, i) => `<button data-acc="cam-${i}" data-cam="${esc(c.deviceId)}" aria-pressed="${act === c.deviceId}">${esc(c.label || "Cámara " + (i + 1))}</button>`).join("")}</div>` : "";
  const hayZoom = !MESA && CAPS.zoom && CAPS.zoom.max > CAPS.zoom.min, lin = A.modo === "contorno";
  openSheet("Más", `<div class="lista"><button class="btn" data-acc="otra">${IC.foto}Otra foto</button>
      <button class="btn dos" data-acc="persp">${IC.fuga}<span>Líneas de perspectiva<small>El horizonte y los puntos de fuga, sobre la foto.</small></span></button></div>
    <h3>Cámara</h3><div class="lista">${camaras}${hayZoom ? `<button class="btn" data-acc="zoom">${IC.lupa}Zoom de la cámara</button>` : ""}${!MESA && CAPS.torch ? `<button class="btn" data-acc="linterna" aria-pressed="${linterna}">${IC.linterna}Linterna</button>` : ""}
      <button class="btn dos" data-acc="mesa">${MESA ? IC.camara : IC.mesa}<span>${MESA ? "Volver a la cámara" : "Mesa de luz"}<small>${MESA ? "Ver el papel con la cámara, con la foto encima." : "Sin cámara: pones el papel encima de la pantalla. Mejor en el iPad."}</small></span></button></div>
    <h3>Guardar</h3><div class="lista"><button class="btn" data-acc="guardar-img">${IC.guardar}Guardar imagen</button>
      <button class="btn dos" data-acc="guardar-svg" ${lin ? "" : "disabled"}>${IC.guardar}<span>Guardar en SVG<small>${lin ? "Líneas nítidas a cualquier tamaño; vale para la Cricut." : "Con Encaje, Contornos o Detalle."}</small></span></button>
      <button class="btn dos" data-acc="imprimir">${IC.imprimir}<span>Imprimir en A4<small>En gris flojo, para repasarlo.${anchoReal() > 0 ? ` A ${cm(anchoReal())} cm de ancho, si cabe.` : ""}</small></span></button>
      <button class="btn" data-acc="verVideo">${IC.video}Vídeo del dibujo</button></div>`, CERRAR);
}
// Opciones de una foto guardada: nombre, fijar, mesa de luz y borrar
let OPF = null;
function abreOpciones(id) {
  const f = OPF = FOTOS.find(x => x.id === id); if (!f) return;
  openSheet("Opciones de la foto", `<label class="hint" for="of-nombre">Nombre</label><div class="of-n"><input id="of-nombre" type="text" maxlength="60" value="${esc(f.nombre)}" autocomplete="off"><button class="btn" id="of-ok">Guardar</button></div>
    <div class="lista"><button class="btn dos" id="of-fija" aria-pressed="${f.fija}">${IC.fijar}<span>${f.fija ? "Quitar de fijadas" : "Fijar"}<small>Las fijadas no se quitan al añadir otras.</small></span></button>
    <button class="btn" id="of-mesa">${IC.mesa}Abrir en la mesa de luz</button>
    <button class="btn danger" id="of-borra">${IC.papelera}Borrar</button></div>`, CERRAR);
}

/* ----- Recortar con la forma de la hoja ----- */
let RC = null;
function abreRecorte() {
  const ow = ORIG.width, oh = ORIG.height, r = A.recorte;
  RC = { hoja: A.hoja || "toda", cx: r ? (r.x + r.w / 2) * ow : ow / 2, cy: r ? (r.y + r.h / 2) * oh : oh / 2, tam: 100, toc: false, cm0: anchoReal() ? cm(anchoReal()) : "" };
  if (r && A.hoja !== "toda") { const [fw] = marco(100); RC.tam = Math.round(clamp(r.w * ow / fw * 100, 30, 100)); }
  openSheet("Tu hoja", `<p class="hint">Elige la forma de tu papel y la parte de la foto que vas a dibujar.</p><div class="seg wrap" role="group" aria-label="Forma de la hoja">${HOJAS.map(h => `<button data-hoja="${h[0]}" aria-pressed="${RC.hoja === h[0]}">${h[1]}</button>`).join("")}</div>
    <canvas id="rc" aria-label="La foto con el recorte marcado; arrastra para moverlo"></canvas>
    <div class="c-fila rc-fila"><label for="rc-tam">Tamaño</label><input type="range" id="rc-tam" min="30" max="100" value="${RC.tam}"><output id="rc-tam-v" for="rc-tam">${RC.tam} %</output></div>
    <p class="hint">Arrastra el recuadro para elegir la parte.</p>
    <h3>Medida del dibujo</h3><div class="of-n"><label for="rc-cm">Ancho en cm</label><input id="rc-cm" type="text" inputmode="decimal" maxlength="5" value="${anchoReal() ? cm(anchoReal()) : ""}" placeholder="sin medida"><output id="rc-alto"></output></div>
    <div class="seg" role="group" aria-label="Poner la medida de una hoja">${DIN.map(d => `<button data-din="${d[0]}">${d[0]}</button>`).join("")}<button data-din="">Sin medida</button></div>
    <p class="hint">Con la medida puesta, la cuadrícula va en centímetros (1, 2 o 5) y se imprime a ese tamaño.</p>`,
    `<button class="btn primary block" id="rc-ok">Aplicar</button>`);
  requestAnimationFrame(pintaRecorte);
}
function marco(tam) {
  const ow = ORIG.width, oh = ORIG.height, h = HOJAS.find(x => x[0] === (RC ? RC.hoja : "toda")), r = h ? h[2] : 0;
  if (!r) return [ow, oh];
  let fw, fh; if (ow / oh > r) { fh = oh; fw = oh * r; } else { fw = ow; fh = ow / r; }
  return [fw * tam / 100, fh * tam / 100];
}
const leeCm = () => { const v = parseFloat(($("#rc-cm") ? $("#rc-cm").value : "").replace(",", ".")); return v > 0 && v <= 500 ? v : 0; };
function altoRC() { const v = leeCm(), [fw, fh] = marco(RC.tam); $("#rc-alto").textContent = v ? `× ${cm(v * fh / fw)} cm` : ""; }
function ajustaRC() { const [fw, fh] = marco(RC.tam); RC.cx = clamp(RC.cx, fw / 2, ORIG.width - fw / 2); RC.cy = clamp(RC.cy, fh / 2, ORIG.height - fh / 2); }
function pintaRecorte() {
  const c = $("#rc"); if (!c || !RC) return; ajustaRC();
  const cs = getComputedStyle(c.parentElement), ancho = c.parentElement.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), alto = Math.min(innerHeight * 0.45, ancho * ORIG.height / ORIG.width), k = Math.min(ancho / ORIG.width, alto / ORIG.height);
  const d = Math.min(devicePixelRatio || 1, 2); c.width = Math.round(ORIG.width * k * d); c.height = Math.round(ORIG.height * k * d); c.style.width = ORIG.width * k + "px"; c.style.height = ORIG.height * k + "px";
  const x = c.getContext("2d"); x.setTransform(k * d, 0, 0, k * d, 0, 0); x.drawImage(ORIG, 0, 0);
  const [fw, fh] = marco(RC.tam), x0 = RC.cx - fw / 2, y0 = RC.cy - fh / 2;
  x.fillStyle = "rgba(0,0,0,.55)"; x.beginPath(); x.rect(0, 0, ORIG.width, ORIG.height); x.rect(x0, y0, fw, fh); x.fill("evenodd");
  x.lineWidth = 6 / k; x.strokeStyle = "#fff"; x.strokeRect(x0, y0, fw, fh); x.lineWidth = 2.5 / k; x.strokeStyle = "#000"; x.strokeRect(x0, y0, fw, fh);
  RC.k = k; altoRC();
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
  <p class="hint">Calco es una ayuda para dibujar. Las líneas y las sombras se calculan solos a partir de la foto y pueden perder o inventar líneas: mira también la foto. Calca solo fotos tuyas o que tengas permiso para usar.</p>
  <h2>Versión</h2>
  <p class="hint">Versión ${VERSION}. Se actualiza sola cuando hay una versión nueva, sin cortar un calco a medias.</p>
  <button class="btn" id="set-upd">${IC.recarga}Buscar actualizaciones</button> <button class="btn" id="set-nov">${IC.chispas}Ver novedades</button>
  <p class="estado" id="upd-msg" role="status"></p>
  <h2>Datos</h2>
  <p class="hint">${FOTOS.length ? `En este móvil hay ${FOTOS.length === 1 ? "una foto guardada" : FOTOS.length + " fotos guardadas"} (las ${MAX_FOTOS} últimas y las que fijes), cada una con su sitio y sus ajustes.` : "No hay ninguna foto guardada."}</p>
  ${FOTOS.length ? `<div id="set-borra-z"><button class="btn danger" id="set-borra">${IC.papelera}Borrar las fotos guardadas</button></div>` : ""}
  </div>`;
}
function abreAjustes() { openSheet("Ajustes", vistaAjustes(), CERRAR); }
function openPrivacy() {
  openSheet("Privacidad", `<p>Calco no recoge ningún dato. No hay cuentas, ni analítica, ni publicidad, ni envío de nada a nadie.</p>
  <p>La imagen de la cámara se ve solo en tu pantalla: no se envía a ningún sitio y solo se graba si tú empiezas «Vídeo»: esas imágenes quedan en la memoria del móvil hasta que guardas el vídeo o cierras la app. La app pide la cámara al abrir la pantalla de calcar y la apaga al salir.</p>
  <p>Las últimas fotos que eliges (${MAX_FOTOS}, más las que fijes) se guardan <b>solo en este móvil</b>, reducidas, para poder seguir otro día. Puedes borrarlas en la portada (botón ⋯) o en Ajustes › Datos.</p>`, CERRAR);
}
$("#sheet").addEventListener("click", e => {
  if (e.target.closest("[data-close]") && (e.target.dataset.close || e.target.closest("button[data-close]"))) { closeSheet(); return; }
  if (e.target.closest("#inst-now")) installNow();
  const c = e.target.closest("#inst-copy"); if (c) { const u = location.origin + location.pathname; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => { c.textContent = "✓ Enlace copiado"; }).catch(() => { c.textContent = u; }); }
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if (d.acc) { accion(d.acc, b); return; }
  if (d.hoja && RC) { RC.hoja = d.hoja; RC.toc = true; $$("[data-hoja]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); pintaRecorte(); return; }
  if (d.din !== undefined && RC) { const h = DIN.find(x => x[0] === d.din), [fw, fh] = marco(RC.tam); $("#rc-cm").value = h ? cm(fw > fh ? h[2] : h[1]) : ""; altoRC(); return; }
  if (d.fsz) { PREF.fs = +d.fsz; savePref(); applyLook(); $("#sheet .sheet-body").innerHTML = vistaAjustes(); $(`[data-fsz="${d.fsz}"]`).focus(); return; }
  if (d.themeSet) { PREF.theme = d.themeSet; savePref(); applyLook(); $("#sheet .sheet-body").innerHTML = vistaAjustes(); $(`[data-theme-set="${d.themeSet}"]`).focus(); return; }
  switch (b.id) {
    case "rc-ok": {
      const [fw, fh] = marco(RC.tam), ow = ORIG.width, oh = ORIG.height, toc = RC.toc, an = leeCm(), otraCm = $("#rc-cm").value !== RC.cm0; anota();
      if (otraCm && !A.papel) { A.ancho = an; if (an && !A.gcm) A.gcm = an > 40 ? 5 : 2; }
      if (toc) { A.hoja = RC.hoja; A.recorte = RC.hoja === "toda" ? null : { x: (RC.cx - fw / 2) / ow, y: (RC.cy - fh / 2) / oh, w: fw / ow, h: fh / oh }; }
      closeSheet(); // sin tocar el recorte, la foto se queda donde estaba
      if (toc) { construyeBase(); A.tr = { x: 0, y: 0, s: 1, r: 0 }; coloca(); rehaceCapa(); }
      if (otraCm && A.papel && an) A.tr = Object.assign({}, A.tr, { s: topeS(an / BASE.width) }); // sobre la hoja marcada, la medida es el tamaño de la foto
      pintaPanel(); sucio(); guardaYa(); toast(toc ? (A.recorte ? "Foto recortada con la forma de tu hoja." : "Se usa toda la foto.") : "Medida guardada.", "Deshacer", deshace); break;
    }
    case "oh-ok": { const v = ["#oh-a", "#oh-b"].map(k => parseFloat($(k).value.replace(",", "."))); if (!v.every(x => x >= 3 && x <= 200)) { $("#oh-msg").textContent = "Escribe el ancho y el alto, entre 3 y 200 cm."; return; } closeSheet(); ponHoja("otra", v[0], v[1]); break; }
    case "of-ok": { const n = $("#of-nombre").value.trim(); if (!OPF || !n) return; OPF.nombre = n; DB.put(OPF.id, OPF); render(); closeSheet(); toast("Nombre guardado."); break; }
    case "of-fija": OPF.fija = !OPF.fija; DB.put(OPF.id, OPF); render(); closeSheet(); toast(OPF.fija ? "Fijada: no se quitará al añadir otras." : "Ya no está fijada."); break;
    case "of-mesa": { const id = OPF.id; closeSheet(); setTimeout(() => abreGuardada(id, true), 200); break; }
    case "of-borra": { const f = OPF; borraFoto(f.id).then(() => { closeSheet(); render(); $("#p-foto").focus(); avisaBorrada(f); }); break; }
    case "vid-crea": { const m = $("#vid-msg"); b.disabled = true; m.textContent = "Preparando…";
      creaVideo(p => { m.textContent = `Preparando el vídeo: ${p} %`; }).then(v => { m.textContent = "Listo."; b.id = "vid-guarda"; b.disabled = false; b.innerHTML = IC.guardar + "Guardar o compartir"; VID.listo = v; }).catch(() => { m.textContent = "No se ha podido preparar el vídeo."; b.disabled = false; }); break; }
    case "vid-guarda": entrega(VID.listo, `${A ? nombreArchivo() : "calco"} - video.${/mp4/.test(VID.listo.type) ? "mp4" : "webm"}`); break;
    case "set-install": openInstall(); break;
    case "set-priv": openPrivacy(); break;
    case "set-nov": verNovedades(null); break;
    case "set-borra": { const n = FOTOS.length, f = FOTOS.filter(x => x.fija).length;
      $("#set-borra-z").innerHTML = `<p><b>${n === 1 ? "¿Borrar la foto guardada" : `¿Borrar las ${n} fotos guardadas`}${f ? (n === 1 ? ", que está fijada" : f === 1 ? ", también la fijada" : `, también las ${f} fijadas`) : ""}?</b></p><button class="btn danger" id="set-borra-si">${IC.papelera}Borrar</button> <button class="btn" id="set-borra-no">No borrar</button>`; $("#set-borra-no").focus(); break; }
    case "set-borra-no": $("#sheet .sheet-body").innerHTML = vistaAjustes(); $("#set-borra").focus(); break;
    case "set-borra-si": { const todas = FOTOS.slice(); Promise.all(todas.map(f => borraFoto(f.id))).then(() => { $("#sheet .sheet-body").innerHTML = vistaAjustes(); render(); $("#set-upd").focus();
      toast("Fotos guardadas borradas.", "Deshacer", async () => { for (const f of todas) await recuperaFoto(f); if ($("#sheet .set")) $("#sheet .sheet-body").innerHTML = vistaAjustes(); }); }); break; }
    case "set-upd": { const m = $("#upd-msg"); b.disabled = true; m.textContent = "Comprobando…";
      buscarVersion(true).then(v => { b.disabled = false;
        if (!EN_WEB) m.textContent = "Solo se puede comprobar en la app publicada.";
        else if (v == null) m.textContent = "No se ha podido comprobar. ¿Tienes conexión a internet?";
        else if (verCmp(v, VERSION) > 0) m.textContent = `Hay una versión nueva (${v}). Se instalará en un momento.`;
        else m.textContent = `✓ Tienes la última versión (${VERSION}).`; }); break; }
  }
});
$("#sheet").addEventListener("input", e => { if (e.target.id === "rc-tam" && RC) { RC.tam = +e.target.value; RC.toc = true; $("#rc-tam-v").textContent = RC.tam + " %"; pintaRecorte(); } else if (e.target.id === "rc-cm" && RC) altoRC(); });
// Arrastrar el recuadro del recorte
let rcArr = null;
$("#sheet").addEventListener("pointerdown", e => { if (e.target.id !== "rc" || !RC) return; e.preventDefault(); try { e.target.setPointerCapture(e.pointerId); } catch (_) {} rcArr = { x: e.clientX, y: e.clientY, cx: RC.cx, cy: RC.cy }; });
$("#sheet").addEventListener("pointermove", e => { if (!rcArr || !RC) return; RC.toc = true; RC.cx = rcArr.cx + (e.clientX - rcArr.x) / RC.k; RC.cy = rcArr.cy + (e.clientY - rcArr.y) / RC.k; pintaRecorte(); });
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
$("#c-salir .ic").innerHTML = IC.salir; $("#c-ayuda .ic").innerHTML = IC.ayuda; $("#c-bloq .ic").innerHTML = IC.candado; 
if (/[?&]u=/.test(location.search)) history.replaceState(null, "", location.pathname);
if (history.state && (history.state.calco || history.state.sheet)) history.replaceState(null, "");
iniObrero();
render();
(function () { const vista = store.get("calco-version", null); store.set("calco-version", VERSION); if (vista && verCmp(VERSION, vista) > 0) setTimeout(() => verNovedades(vista), 600); })();
if (/[?&]instalar\b/.test(location.search) && !isStandalone()) { history.replaceState(null, "", location.pathname); setTimeout(openInstall, 400); }
cargaFotos().then(() => { if (!enCalco && $("#sheet").hidden && FOTOS.length) render(); });
buscarVersion();
if (EN_WEB && "serviceWorker" in navigator) { addEventListener("load", () => navigator.serviceWorker.register("sw.js").then(r => r.update()).catch(() => {})); }
