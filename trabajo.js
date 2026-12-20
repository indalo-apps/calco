/* Calco · trabajador en segundo plano: calcula las líneas sin parar la pantalla.
   © 2026 Carlos Moreno Otto. Todos los derechos reservados. */
"use strict";
importScripts("lineas.js" + (self.location.search || ""));
self.onmessage = e => {
  const m = e.data;
  if (m.tipo === "foto") { LINEAS.pon(m.id, new Float32Array(m.G), m.w, m.h); return; }
  if (m.tipo === "capa") {
    if (LINEAS.id() !== m.id) { self.postMessage({ pid: m.pid, falta: true }); return; }
    const r = LINEAS.calcula(m.o);
    // Se envían copias: lo calculado queda guardado aquí para el siguiente cambio
    const out = { pid: m.pid, w: r.w, h: r.h };
    if (r.nivel) { out.nivel = r.nivel.slice(); out.tonos = r.tonos; self.postMessage(out, [out.nivel.buffer]); }
    else { out.alfa = r.alfa.slice(); out.halo = r.halo.slice(); self.postMessage(out, [out.alfa.buffer, out.halo.buffer]); }
  }
};
