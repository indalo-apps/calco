/* Calco · cálculo de las líneas (lo usan la página y el trabajador en segundo plano).
   © 2026 Carlos Moreno Otto. Todos los derechos reservados. */
"use strict";
(function (raiz) {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let F = null; // foto en curso: { id, G (gris), w, h, u, memo }

  function pon(id, G, w, h) { F = { id, G, w, h, u: Math.max(w, h) / 800, memo: new Map() }; }
  function memo(k, f) { if (!F.memo.has(k)) F.memo.set(k, f()); return F.memo.get(k); }

  // Desenfoque por cajas (tres pasadas ≈ gaussiano)
  function caja(a, w, h, r) {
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

  // Alisado que respeta los bordes (bilateral en dos pasadas): quita la textura (adoquines, hojas, ruido)
  // y deja los cambios fuertes de claridad, que son los contornos de verdad.
  function alisa(a, w, h, r, rango, veces) {
    const L = new Float32Array(256); for (let i = 0; i < 256; i++) L[i] = Math.exp(-i * i / (2 * rango * rango));
    const S = new Float32Array(r + 1); for (let k = 0; k <= r; k++) S[k] = Math.exp(-k * k / (2 * (r / 2) * (r / 2)));
    let b = a;
    for (let v = 0; v < veces; v++) {
      const t = new Float32Array(w * h), o = new Float32Array(w * h);
      for (let y = 0; y < h; y++) {
        const f = y * w;
        for (let x = 0; x < w; x++) {
          const c = b[f + x]; let s = 0, p = 0;
          for (let k = -r; k <= r; k++) { const q = b[f + clamp(x + k, 0, w - 1)], wt = S[k < 0 ? -k : k] * L[Math.min(255, Math.abs(q - c) | 0)]; s += q * wt; p += wt; }
          t[f + x] = s / p;
        }
      }
      for (let x = 0; x < w; x++) {
        for (let y = 0; y < h; y++) {
          const c = t[y * w + x]; let s = 0, p = 0;
          for (let k = -r; k <= r; k++) { const q = t[clamp(y + k, 0, h - 1) * w + x], wt = S[k < 0 ? -k : k] * L[Math.min(255, Math.abs(q - c) | 0)]; s += q * wt; p += wt; }
          o[y * w + x] = s / p;
        }
      }
      b = o;
    }
    return b;
  }

  // Máximo en un cuadrado de lado 2r+1 (engorda las líneas o hace el borde claro de la línea doble)
  function maximo(a, w, h, r) {
    if (r < 1) return a;
    const t = new Uint8ClampedArray(w * h), o = new Uint8ClampedArray(w * h);
    for (let y = 0; y < h; y++) { const f = y * w; for (let x = 0; x < w; x++) { let v = 0; for (let k = Math.max(0, x - r), e = Math.min(w - 1, x + r); k <= e; k++) if (a[f + k] > v) v = a[f + k]; t[f + x] = v; } }
    for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { let v = 0; for (let k = Math.max(0, y - r), e = Math.min(h - 1, y + r); k <= e; k++) if (t[k * w + x] > v) v = t[k * w + x]; o[y * w + x] = v; }
    return o;
  }

  // Borra los trozos sueltos más pequeños que «min» puntos (motas, rayitas de la textura)
  function limpia(m, w, h, min) {
    const n = w * h, visto = new Uint8Array(n), pila = new Int32Array(n), trozo = [];
    for (let i = 0; i < n; i++) {
      if (!m[i] || visto[i]) continue;
      let sp = 0; pila[sp++] = i; visto[i] = 1; trozo.length = 0;
      while (sp) {
        const j = pila[--sp]; trozo.push(j); const x = j % w, y = (j - x) / w;
        for (let dy = -1; dy <= 1; dy++) { const yy = y + dy; if (yy < 0 || yy >= h) continue;
          for (let dx = -1; dx <= 1; dx++) { const xx = x + dx; if (xx < 0 || xx >= w) continue; const k = yy * w + xx; if (m[k] && !visto[k]) { visto[k] = 1; pila[sp++] = k; } } }
      }
      if (trozo.length < min) for (const j of trozo) m[j] = 0;
    }
    return m;
  }

  // El gris alisado: más alisado cuanto menos detalle
  function gris(det) {
    const { G, w, h, u } = F, veces = det >= 8 ? 1 : det >= 4 ? 2 : 3;
    return memo("g" + veces, () => alisa(G, w, h, Math.max(2, Math.round(2 * u)), 14, veces));
  }

  // Contornos (como Canny): gradiente de Sobel, adelgazado a un píxel, umbral doble y limpieza de trozos cortos
  function bordes(det) {
    return memo("b" + det, () => {
      const { w, h, u } = F, n = w * h;
      const B = desenfoca(gris(det), w, h, (0.5 + (10 - det) * 0.12) * u);
      const M = new Float32Array(n), D = new Uint8Array(n); let mx = 0;
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        const gx = B[i - w + 1] + 2 * B[i + 1] + B[i + w + 1] - B[i - w - 1] - 2 * B[i - 1] - B[i + w - 1];
        const gy = B[i + w - 1] + 2 * B[i + w] + B[i + w + 1] - B[i - w - 1] - 2 * B[i - w] - B[i - w + 1];
        const m = Math.sqrt(gx * gx + gy * gy); M[i] = m; if (m > mx) mx = m;
        const a = Math.atan2(gy, gx) * 180 / Math.PI, b = a < 0 ? a + 180 : a;
        D[i] = b < 22.5 || b >= 157.5 ? 0 : b < 67.5 ? 1 : b < 112.5 ? 2 : 3;
      }
      const Fi = new Float32Array(n), OFF = [1, w + 1, w, w - 1];
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const i = y * w + x, m = M[i]; if (!m) continue; const o = OFF[D[i]];
        if (m >= M[i + o] && m >= M[i - o]) Fi[i] = m;
      }
      const NB = 1024, hist = new Uint32Array(NB); if (mx <= 0) mx = 1;
      for (let i = 0; i < n; i++) if (Fi[i] > 0) hist[Math.min(NB - 1, (Fi[i] / mx * (NB - 1)) | 0)]++;
      const p = 0.004 + det * 0.0032; let acum = 0, k = NB - 1;
      for (; k > 0; k--) { acum += hist[k]; if (acum >= n * p) break; }
      const alto = Math.max(k / (NB - 1) * mx, 14), bajo = alto * 0.45;
      const E = new Uint8ClampedArray(n), pila = [];
      for (let i = 0; i < n; i++) if (Fi[i] >= alto) { E[i] = 255; pila.push(i); }
      const VEC = [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1];
      while (pila.length) { const i = pila.pop(); for (const v of VEC) { const j = i + v; if (j > 0 && j < n && !E[j] && Fi[j] >= bajo) { E[j] = 255; pila.push(j); } } }
      return limpia(E, w, h, Math.round((8 + (10 - det) * 5) * u));
    });
  }

  // A lápiz: sobreexposición del gris alisado con su negativo desenfocado; luego se quitan las motas
  function lapiz(det, gro) {
    return memo("l" + det + "-" + gro, () => {
      const { w, h, u } = F, n = w * h, G = gris(det);
      const inv = new Float32Array(n); for (let i = 0; i < n; i++) inv[i] = 255 - G[i];
      const B = desenfoca(inv, w, h, (1.2 + gro * 1.5) * u);
      const umbral = (10 - det) * 6, gan = 2.4 * 255 / (255 - umbral), a = new Uint8ClampedArray(n), m = new Uint8Array(n);
      for (let i = 0; i < n; i++) { const v = Math.min(255, G[i] * 255 / (256 - B[i])); a[i] = (255 - v - umbral) * gan; m[i] = a[i] > 70 ? 1 : 0; }
      limpia(m, w, h, Math.round((4 + (10 - det) * 3) * u * u));
      for (let i = 0; i < n; i++) if (!m[i]) a[i] = a[i] > 70 ? 0 : a[i] >> 1;
      return a;
    });
  }

  // Manchas: la foto en 2 a 5 tonos planos (del más oscuro, 0, al más claro)
  function manchas(tonos, suave) {
    return memo("m" + tonos + "-" + suave, () => {
      const { G, w, h, u } = F, n = w * h;
      let B = alisa(G, w, h, Math.max(2, Math.round(2 * u)), 18, 1 + Math.ceil(suave / 2));
      B = desenfoca(B, w, h, suave * 0.9 * u);
      const hist = new Uint32Array(256); for (let i = 0; i < n; i++) hist[clamp(B[i] | 0, 0, 255)]++;
      const cortes = []; let acum = 0, c = 1;
      for (let v = 0; v < 256 && c < tonos; v++) { acum += hist[v]; while (c < tonos && acum >= n * c / tonos) { cortes.push(v); c++; } }
      const N = new Uint8Array(n);
      for (let i = 0; i < n; i++) { const v = B[i]; let q = 0; while (q < cortes.length && v > cortes[q]) q++; N[i] = q; }
      return N;
    });
  }

  // Lo que pide la página. Devuelve { alfa, halo } para las líneas o { nivel, tonos } para las manchas.
  function calcula(o) {
    if (!F) return null;
    const { w, h, u } = F;
    if (o.modo === "manchas") { const t = clamp(o.tonos | 0, 2, 5); return { nivel: manchas(t, clamp(o.suave | 0, 1, 5)), tonos: t, w, h }; }
    const det = clamp(o.detalle | 0, 1, 10), gro = clamp(o.grosor | 0, 1, 5);
    const alfa = o.modo === "lapiz" ? lapiz(det, gro) : maximo(bordes(det), w, h, Math.round((gro - 1) * u * 0.8 + (u > 1.4 ? 1 : 0)));
    const halo = maximo(alfa, w, h, Math.max(1, Math.round(u * 1.1)));
    return { alfa, halo, w, h };
  }

  const API = { pon, calcula, id: () => F && F.id };
  if (typeof module === "object" && module.exports) module.exports = API; else raiz.LINEAS = API;
})(typeof self !== "undefined" ? self : this);
