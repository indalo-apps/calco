/* Calco · cálculo de las líneas (lo usan la página y el trabajador en segundo plano).
   © 2026 Carlos Moreno Otto. Todos los derechos reservados. */
"use strict";
(function (raiz) {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let F = null; // foto en curso: { id, G (gris), w, h, u, memo }

  function pon(id, G, w, h) { F = { id, G, w, h, u: Math.max(w, h) / 800, memo: new Map() }; }
  // Lo calculado se guarda para no repetirlo, con un tope: al pasarse, se suelta lo que hace más que no se usa
  const TOPE = 24 * 1048576;
  const pesa = v => !v || typeof v !== "object" ? 0 : ArrayBuffer.isView(v) ? v.byteLength : Object.values(v).reduce((n, x) => n + pesa(x), 0);
  function memo(k, f) {
    const M = F.memo, v = M.has(k) ? M.get(k) : f(); M.delete(k); M.set(k, v);
    let n = 0; for (const x of M.values()) n += pesa(x);
    for (const [q, x] of M) { if (n <= TOPE || q === k) break; n -= pesa(x); M.delete(q); }
    return v;
  }
  const memoria = () => F ? [...F.memo.values()].reduce((n, x) => n + pesa(x), 0) : 0;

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
    // Se trabaja sobre filas con el borde repetido, para no comprobar los límites en cada punto
    const pasada = (ent, sal, n, m, pasoN, pasoM) => {
      const fila = new Float32Array(n + 2 * r);
      for (let y = 0; y < m; y++) {
        const f = y * pasoM;
        for (let x = 0; x < n; x++) fila[x + r] = ent[f + x * pasoN];
        for (let k = 0; k < r; k++) { fila[k] = fila[r]; fila[n + r + k] = fila[n + r - 1]; }
        for (let x = 0; x < n; x++) {
          const c = fila[x + r]; let s = c, p = 1;
          for (let k = 1; k <= r; k++) {
            const q1 = fila[x + r - k], q2 = fila[x + r + k], e1 = q1 - c, e2 = q2 - c, sk = S[k];
            const w1 = sk * L[(e1 < 0 ? -e1 : e1) | 0], w2 = sk * L[(e2 < 0 ? -e2 : e2) | 0];
            s += q1 * w1 + q2 * w2; p += w1 + w2;
          }
          sal[f + x * pasoN] = s / p;
        }
      }
    };
    let b = a;
    for (let v = 0; v < veces; v++) {
      const t = new Float32Array(w * h), o = new Float32Array(w * h);
      pasada(b, t, w, h, 1, w); pasada(t, o, h, w, w, 1); b = o;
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

  // Adelgaza a un punto de grueso (Zhang y Suen, 1984), para poder recorrer cada línea
  function adelgaza(E, w, h) {
    const m = new Uint8Array(w * h); let lista = [];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (E[y * w + x]) { m[y * w + x] = 1; lista.push(y * w + x); }
    for (let cambio = true; cambio;) {
      cambio = false;
      for (let f = 0; f < 2; f++) {
        const quita = [];
        for (const i of lista) {
          const a = m[i - w], b = m[i - w + 1], c = m[i + 1], d = m[i + w + 1], e = m[i + w], g = m[i + w - 1], k = m[i - 1], l = m[i - w - 1];
          const n = a + b + c + d + e + g + k + l; if (n < 2 || n > 6) continue;
          const t = (!a && b) + (!b && c) + (!c && d) + (!d && e) + (!e && g) + (!g && k) + (!k && l) + (!l && a); if (t !== 1) continue;
          if (f === 0 ? (a && c && e) || (c && e && k) : (a && c && k) || (a && e && k)) continue;
          quita.push(i);
        }
        if (quita.length) { cambio = true; for (const i of quita) m[i] = 0; lista = lista.filter(i => m[i]); }
      }
    }
    return { m, lista };
  }
  // Simplifica una línea (Ramer, Douglas y Peucker): quedan los puntos donde cambia de dirección
  function simplifica(p, tol) {
    const n = p.length / 2, deja = new Uint8Array(n), pila = [[0, n - 1]]; deja[0] = deja[n - 1] = 1;
    while (pila.length) {
      const [a, b] = pila.pop(); if (b - a < 2) continue;
      const ax = p[2 * a], ay = p[2 * a + 1], dx = p[2 * b] - ax, dy = p[2 * b + 1] - ay, L = Math.hypot(dx, dy); let mx = 0, q = -1;
      for (let i = a + 1; i < b; i++) { const ex = p[2 * i] - ax, ey = p[2 * i + 1] - ay, d = L < 1 ? Math.hypot(ex, ey) : Math.abs(ex * dy - ey * dx) / L; if (d > mx) { mx = d; q = i; } }
      if (mx > tol) { deja[q] = 1; pila.push([a, q], [q, b]); }
    }
    const o = []; for (let i = 0; i < n; i++) if (deja[i]) o.push(p[2 * i], p[2 * i + 1]);
    return o;
  }
  // Los contornos como líneas de verdad: se recorren de punta a punta, se enderezan y se quitan las rayitas sueltas
  // Con «eje», la foto es un dibujo de líneas: en vez de sus bordes (dos por raya) se recorre el centro de cada raya
  function trazos(det, eje) {
    return memo(eje ? "eje" : "t" + det, () => {
      const { w, h, u } = F, E = eje ? tinta(F.G, w, h) : bordes(det), { m, lista } = adelgaza(E, w, h), visto = new Uint8Array(w * h);
      const V = [1, w, -1, -w, w + 1, w - 1, -w - 1, -w + 1], DX = [1, 0, -1, 0, 1, -1, -1, 1], DY = [0, 1, 0, -1, 1, 1, -1, -1];
      const vecinos = i => { let n = 0; for (let k = 0; k < 8; k++) n += m[i + V[k]]; return n; };
      const cadenas = [];
      const sigue = (i, sal) => {
        let dx = 0, dy = 0;
        for (;;) {
          let mejor = -1, nota = -9, fin = -1;
          for (let k = 0; k < 8; k++) { const j = i + V[k]; if (!m[j]) continue; if (visto[j]) { if (sal.length > 6 && vecinos(j) > 2) fin = j; continue; }
            const s = (DX[k] * dx + DY[k] * dy) / (k > 3 ? 1.414 : 1) + (k < 4 ? 0.1 : 0); if (s > nota) { nota = s; mejor = k; } }
          if (mejor < 0) { if (fin >= 0) sal.push(fin); return; }
          i += V[mejor]; visto[i] = 1; sal.push(i); dx = dx * 0.7 + DX[mejor] * 0.3; dy = dy * 0.7 + DY[mejor] * 0.3;
        }
      };
      const empieza = i => { visto[i] = 1; const a = [i]; sigue(i, a); const b = [i]; sigue(i, b); cadenas.push(b.length > 1 ? b.slice(1).reverse().concat(a) : a); };
      for (const i of lista) if (!visto[i] && vecinos(i) === 1) empieza(i);
      for (const i of lista) if (!visto[i]) empieza(i);
      // Densidad de trozos cortos (hojas, adoquines): donde hay muchos juntos, solo se quedan los largos
      const T = Math.round(40 * u), cw = Math.ceil(w / T), dens = new Uint16Array(cw * Math.ceil(h / T)), info = [];
      for (const c of cadenas) {
        let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; const p = new Array(c.length * 2);
        for (let k = 0; k < c.length; k++) { const x = c[k] % w, y = (c[k] - x) / w; p[2 * k] = x; p[2 * k + 1] = y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        const g = Math.hypot(x1 - x0, y1 - y0), q = ((y0 + y1) / 2 / T | 0) * cw + ((x0 + x1) / 2 / T | 0);
        if (g < 45 * u) dens[q]++; info.push({ p, g, q });
      }
      if (eje) {
        let n = 0; for (let i = 0; i < E.length; i++) if (E[i]) n++;
        const grueso = n / Math.max(1, lista.length), pts = [], lon = [];
        // Fuera las motas y las barbas que deja el adelgazado (más cortas que el grueso de la raya)
        for (const c of info) { if (c.g < Math.max(2.5 * u, grueso * 1.1)) continue; const s = simplifica(c.p, 0.5 * u); lon.push(s.length / 2); for (const v of s) pts.push(v); }
        return { pts: Float32Array.from(pts), lon: Uint32Array.from(lon) };
      }
      const min = (5 + (10 - det) * 2.6) * u, minD = (12 + (10 - det) * 3.4) * u, pts = [], lon = [];
      for (const c of info) {
        if (c.g < (dens[c.q] >= 4 ? minD : min)) continue;
        const s = simplifica(c.p, 1.15 * u); lon.push(s.length / 2); for (const v of s) pts.push(v);
      }
      return { pts: Float32Array.from(pts), lon: Uint32Array.from(lon) };
    });
  }

  /* ----- Dibujos de líneas (plantillas, SVG, apuntes escaneados) ----- */
  // El papel es el tono claro más repetido; la tinta, lo que se aparta de él
  function papelDe(G) { const H = new Uint32Array(256); for (let i = 0; i < G.length; i++) H[clamp(G[i] | 0, 0, 255)]++; let b = 0; for (let v = 0; v < 256; v++) if (H[v] > H[b]) b = v; return b; }
  function tinta(G, w, h) { const t = papelDe(G) - 35, E = new Uint8ClampedArray(w * h); for (let i = 0; i < E.length; i++) if (G[i] < t) E[i] = 255; return E; }
  // ¿Es un dibujo de líneas? Casi todo papel, y la tinta en rayas finas (no aguanta que se le coma un poco por cada lado)
  function esDibujo(G, w, h) {
    const n = w * h, b = papelDe(G); if (b < 215 || n < 400) return false;
    const E = tinta(G, w, h); let t = 0, claro = 0; for (let i = 0; i < n; i++) { if (E[i]) t++; if (G[i] >= b - 12) claro++; }
    if (t < n * 0.0008 || t > n * 0.28 || claro < n * 0.68) return false;
    const r = Math.max(2, Math.round(Math.max(w, h) * 0.006)), inv = new Uint8ClampedArray(n); for (let i = 0; i < n; i++) inv[i] = E[i] ? 0 : 255;
    const M = maximo(inv, w, h, r); let queda = 0; for (let i = 0; i < n; i++) if (!M[i]) queda++;
    return queda < t * 0.08;
  }

  /* ----- Buscar la hoja en la imagen de la cámara: la mancha clara más grande y las cuatro esquinas que mejor la encierran ----- */
  function hoja(G, w, h) {
    const n = w * h, B = desenfoca(G, w, h, 2), H = new Uint32Array(256); for (let i = 0; i < n; i++) H[clamp(B[i] | 0, 0, 255)]++;
    // Umbral de Otsu (1979)
    let tot = 0, sB = 0, wB = 0, mx = -1, um = 128; for (let v = 0; v < 256; v++) tot += v * H[v];
    for (let v = 0; v < 256; v++) { wB += H[v]; if (!wB) continue; const wF = n - wB; if (!wF) break; sB += v * H[v]; const d = sB / wB - (tot - sB) / wF, q = wB * wF * d * d; if (q > mx) { mx = q; um = v; } }
    let mejor = null; for (const d of [0, 18, -18, 34]) { const c = cuatro(B, w, h, um + d); if (c && (!mejor || c.nota > mejor.nota)) mejor = c; }
    return mejor && mejor.q;
  }
  function cuatro(B, w, h, um) {
    const n = w * h, v = new Uint8Array(n), pila = new Int32Array(n); let area = 0, ini = -1;
    for (let i = 0; i < n; i++) {
      if (v[i] || B[i] <= um) continue; let sp = 0, a = 0; pila[sp++] = i; v[i] = 1;
      while (sp) { const j = pila[--sp], x = j % w; a++; for (const k of [x ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) if (k >= 0 && k < n && !v[k] && B[k] > um) { v[k] = 1; pila[sp++] = k; } }
      if (a > area) { area = a; ini = i; }
    }
    if (area < n * 0.08) return null;
    // Extremos de cada fila de la mancha y su envolvente convexa
    const m = new Uint8Array(n); let sp = 0; pila[sp++] = ini; m[ini] = 1; const x0 = new Int32Array(h).fill(w), x1 = new Int32Array(h).fill(-1);
    while (sp) { const j = pila[--sp], x = j % w, y = (j - x) / w; if (x < x0[y]) x0[y] = x; if (x > x1[y]) x1[y] = x; for (const k of [x ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) if (k >= 0 && k < n && !m[k] && B[k] > um) { m[k] = 1; pila[sp++] = k; } }
    const P = []; for (let y = 0; y < h; y++) if (x1[y] >= 0) { P.push([x0[y], y]); if (x1[y] > x0[y]) P.push([x1[y], y]); }
    P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), media = L => { const o = []; for (const p of L) { while (o.length > 1 && cr(o[o.length - 2], o[o.length - 1], p) <= 0) o.pop(); o.push(p); } o.pop(); return o; };
    let C = [...media(P), ...media([...P].reverse())]; if (C.length < 4) return null;
    if (C.length > 70) { const k = C.length / 70; C = Array.from({ length: 70 }, (_, i) => C[Math.floor(i * k)]); }
    let q = null, ma = 0; const N = C.length;
    for (let i = 0; i < N; i++) for (let j = i + 2; j < N; j++) {
      let a = 0, b = 0, ka = -1, kb = -1;
      for (let k = i + 1; k < j; k++) { const s = Math.abs(cr(C[i], C[j], C[k])); if (s > a) { a = s; ka = k; } }
      for (let k = j + 1; k < N + i; k++) { const s = Math.abs(cr(C[i], C[j], C[k % N])); if (s > b) { b = s; kb = k % N; } }
      if (ka >= 0 && kb >= 0 && a + b > ma) { ma = a + b; q = [C[i], C[ka], C[j], C[kb]]; }
    }
    ma /= 2; const llena = area / ma; if (!q || ma < n * 0.1 || llena < 0.72) return null;
    // Una esquina en el borde de la imagen: la hoja no se ve entera
    if (q.some(([x, y]) => x < 3 || y < 3 || x > w - 4 || y > h - 4)) return null;
    // En orden, desde arriba a la izquierda: el primer lado es el que va más de izquierda a derecha
    const va = i => { const a = q[i], b = q[(i + 1) % 4]; return (b[0] - a[0]) / Math.hypot(b[0] - a[0], b[1] - a[1]); }; let s = 0; for (let i = 1; i < 4; i++) if (va(i) > va(s)) s = i;
    return { q: [0, 1, 2, 3].map(i => q[(s + i) % 4].map(z => z + 0.5)), nota: Math.min(1, llena) };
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

  // Manchas: la foto en 2 a 5 tonos planos (del más oscuro, 0, al más claro). A mitad de tamaño: son formas grandes y tarda la cuarta parte
  function manchas(tonos, suave) {
    const w = F.w >> 1 || 1, h = F.h >> 1 || 1, u = F.u / 2, n = w * h;
    const nivel = memo("m" + tonos + "-" + suave, () => {
      const M = memo("mitad", () => { const o = new Float32Array(n), G = F.G, W = F.w; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = Math.min(2 * y, F.h - 2) * W + Math.min(2 * x, W - 2); o[y * w + x] = F.w < 2 || F.h < 2 ? G[0] : (G[i] + G[i + 1] + G[i + W] + G[i + W + 1]) / 4; } return o; });
      let B = alisa(M, w, h, Math.max(2, Math.round(2 * u)), 18, 1 + Math.ceil(suave / 2));
      B = desenfoca(B, w, h, suave * 0.9 * u);
      const hist = new Uint32Array(256); for (let i = 0; i < n; i++) hist[clamp(B[i] | 0, 0, 255)]++;
      const cortes = []; let acum = 0, c = 1;
      for (let v = 0; v < 256 && c < tonos; v++) { acum += hist[v]; while (c < tonos && acum >= n * c / tonos) { cortes.push(v); c++; } }
      const N = new Uint8Array(n);
      for (let i = 0; i < n; i++) { const v = B[i]; let q = 0; while (q < cortes.length && v > cortes[q]) q++; N[i] = q; }
      return N;
    });
    return { nivel, tonos, w, h };
  }

  // Lo que pide la página: { trazos } para los contornos, { alfa, halo } para el lápiz o { nivel, tonos } para las manchas.
  // u es la medida de la foto (1 = 800 puntos de lado): el grosor de los contornos se pinta en la página.
  function calcula(o) {
    if (!F) return null;
    const { w, h, u } = F;
    if (o.modo === "manchas") return manchas(clamp(o.tonos | 0, 2, 5), clamp(o.suave | 0, 1, 5));
    const det = clamp(o.detalle | 0, 1, 10), gro = clamp(o.grosor | 0, 1, 5);
    if (o.modo === "contorno") return { trazos: trazos(det, o.eje === true), w, h, u };
    const alfa = lapiz(det, gro);
    return { alfa, halo: maximo(alfa, w, h, Math.max(1, Math.round(u * 1.1))), w, h };
  }

  const API = { pon, calcula, esDibujo, hoja, memoria, id: () => F && F.id };
  if (typeof module === "object" && module.exports) module.exports = API; else raiz.LINEAS = API;
})(typeof self !== "undefined" ? self : this);
