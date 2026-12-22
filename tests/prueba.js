// Pruebas automáticas de Calco (Playwright y axe-core). Uso:
//   npm i playwright axe-core   (una vez)   ·   node tests/prueba.js
// Sirve la carpeta en un puerto local y prueba la app en un móvil virtual con una cámara falsa.
const http = require("http"), fs = require("fs"), path = require("path"), cp = require("child_process");
const { chromium } = require("playwright");
let axeSrc = ""; try { axeSrc = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8"); } catch (e) {}
const ROOT = path.join(__dirname, "..");
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webmanifest": "application/manifest+json", ".jpg": "image/jpeg" };
const srv = http.createServer((q, r) => {
  let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (f.endsWith(path.sep)) f += "index.html";
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { "content-type": TIPOS[path.extname(f)] || "application/octet-stream" }); r.end(d); } });
});
let ok = 0; const fallos = [];
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else fallos.push(`${n}: esperado ${JSON.stringify(b)}, salió ${JSON.stringify(a)}`); };
const cierto = (n, v, info) => { if (v) ok++; else fallos.push(n + (info !== undefined ? " · " + JSON.stringify(info) : "")); };
const FOTO = path.join(__dirname, "foto-prueba.jpg"), TEXTURA = path.join(__dirname, "foto-textura.jpg");

(async () => {
  try { cp.execFileSync("node", [path.join(ROOT, "herramientas/sellar.js"), "--comprobar"], { stdio: "pipe" }); ok++; } catch (e) { fallos.push("sellado: " + String(e.stderr || e.message)); }
  await new Promise(r => srv.listen(0, r));
  const URL = `http://localhost:${srv.address().port}/`;
  const args = ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"];
  const br = await chromium.launch({ executablePath: process.env.CHROME || undefined, args });
  const nuevo = async (o = {}, b = br) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, locale: "es-ES", permissions: b === br ? ["camera"] : [], acceptDownloads: true, ...o });
    const pg = await ctx.newPage(), errs = [];
    pg.on("pageerror", e => errs.push(e.message)); pg.on("console", m => { if (m.type() === "error" && !/favicon|404/.test(m.text())) errs.push(m.text()); });
    return { ctx, pg, errs };
  };
  const axe = async (pg, nombre) => {
    if (!axeSrc) return;
    await pg.addScriptTag({ content: axeSrc });
    const r = await pg.evaluate(async () => (await axe.run(document, { resultTypes: ["violations"] })).violations.map(v => v.id + " (" + v.nodes.length + "): " + v.nodes.slice(0, 2).map(n => n.target.join(" ")).join(" | ")));
    eq("axe " + nombre, r, []);
  };
  const pequenos = pg => pg.evaluate(() => [...document.querySelectorAll("button,a.btn,input[type=range],[role=application]")].filter(e => e.offsetParent !== null || getComputedStyle(e).position === "fixed").map(e => { const r = e.getBoundingClientRect(); return { id: e.id || e.textContent.trim().slice(0, 20), w: Math.round(r.width), h: Math.round(r.height) }; }).filter(o => o.w > 0 && (o.w < 44 || o.h < 44)));
  const sale = pg => pg.evaluate(() => [...document.querySelectorAll("body *")].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1; }).map(e => e.id || e.className || e.tagName).slice(0, 5));
  const capa = pg => pg.evaluate(() => { if (!CAPA) return null; const d = CAPA.getContext("2d").getImageData(0, 0, CAPA.width, CAPA.height).data; let n = 0, t = 0; for (let i = 3; i < d.length; i += 16) { t++; if (d[i] > 60) n++; } return n / t; });
  // Espera a que se rehaga la capa (se calcula en segundo plano)
  const nCapa = pg => pg.evaluate(() => CAPA_N);
  const esperaCapa = async (pg, antes) => pg.waitForFunction(n => CAPA_N > n && !!CAPA, antes, { timeout: 15000 });
  const toca = async (pg, sel) => { const n = await nCapa(pg); await pg.click(sel); await esperaCapa(pg, n); };
  const tr = pg => pg.evaluate(() => Object.assign({}, A.tr));
  const caja = pg => pg.evaluate(() => { const t = A.tr, k = fit() * t.s, c = Math.abs(Math.cos(t.r)), s = Math.abs(Math.sin(t.r)), w = (BASE.width * c + BASE.height * s) * k, h = (BASE.width * s + BASE.height * c) * k; return { x0: W / 2 + t.x - w / 2, y0: H / 2 + t.y - h / 2, x1: W / 2 + t.x + w / 2, y1: H / 2 + t.y + h / 2, k }; });

  // 1 · Portada: sin errores, accesible en claro y oscuro, con Ajustes abierto; la letra de los botones crece
  { const { ctx, pg, errs } = await nuevo(); await pg.goto(URL); await pg.waitForSelector("#p-foto");
    cierto("1 sin errores", errs.length === 0, errs);
    cierto("1 título", /Calco/.test(await pg.locator("h1").innerText()));
    eq("1 cuatro pasos", await pg.locator("main .steps-list li").count(), 4);
    eq("1 botones de 44 px", await pequenos(pg), []);
    const letra = () => pg.evaluate(() => { const c = getComputedStyle(document.querySelector("#p-ejemplo")); return [c.fontSize, c.fontWeight]; });
    eq("1 letra de los botones (15,2 px seminegrita)", await letra(), ["15.2px", "600"]);
    await axe(pg, "portada claro");
    await pg.click("#p-ajustes"); await pg.waitForSelector("#sheet .sheet");
    eq("1 Ajustes en orden", await pg.locator("#sheet .set h2").allInnerTexts(), ["Apariencia", "Instalar en el móvil", "Acerca de", "Aviso", "Versión", "Datos"]);
    await pg.click('[data-theme-set="dark"]');
    eq("1 tema oscuro", await pg.evaluate(() => document.documentElement.dataset.theme), "dark");
    await axe(pg, "ajustes oscuro");
    await pg.click('[data-fsz="1.3"]');
    await pg.goBack(); await pg.waitForTimeout(200);
    cierto("1 «atrás» cierra Ajustes", await pg.locator("#sheet").isHidden());
    eq("1 con «Muy grande» la letra de los botones crece", await letra(), ["19.76px", "600"]);
    eq("1 con «Muy grande» nada se sale", await sale(pg), []);
    await axe(pg, "portada oscuro");
    await ctx.close(); }

  // 2 · Ejemplo: pantalla de calcar con la cámara; modos, mandos, ayudas a la vista y accesibilidad
  { const { ctx, pg, errs } = await nuevo(); await pg.goto(URL); await pg.waitForSelector("#p-ejemplo");
    await pg.click("#p-ejemplo"); await pg.waitForSelector("#calco:not([hidden])"); await esperaCapa(pg, 0);
    await pg.waitForFunction(() => document.querySelector("#cam").videoWidth > 0, null, { timeout: 8000 });
    cierto("2 cámara encendida", !(await pg.locator("#calco").getAttribute("class") || "").includes("sin-cam"));
    cierto("2 trabajador en segundo plano", await pg.evaluate(() => !!OBR));
    eq("2 la portada no se ve", await pg.locator("#app").isVisible(), false);
    const alto = await pg.evaluate(() => document.querySelector("#c-panel").getBoundingClientRect().height);
    cierto("2 los controles no pasan de un tercio de la pantalla", alto <= 844 * 0.34, alto);
    eq("2 botones de 44 px", await pequenos(pg), []);
    eq("2 nada se sale por la derecha", await sale(pg), []);
    const ayudas = await pg.evaluate(() => { const p = document.querySelector("#c-panel").getBoundingClientRect(); return [...document.querySelectorAll(".c-herr button")].map(b => { const r = b.getBoundingClientRect(); return { t: b.textContent.trim(), dentro: r.left >= 0 && r.right <= innerWidth && r.top >= p.top && r.bottom <= p.bottom + 1 }; }); });
    eq("2 las diez ayudas, enteras a la vista", ayudas.filter(a => !a.dentro).map(a => a.t), []);
    eq("2 cuántas ayudas", ayudas.length, 10);
    const foto = await caja(pg), pan = await pg.evaluate(() => document.querySelector("#c-panel").getBoundingClientRect().top);
    cierto("2 la foto cabe por encima de los controles", foto.y1 <= pan + 1 && foto.y0 >= 0, [foto, pan]);
    const con = await capa(pg); cierto("2 «Contornos» dibuja líneas", con > 0.005 && con < 0.4, con);
    await pg.click('[data-acc="lineas"]');
    await toca(pg, '[data-campo="grosor"][data-d="1"]');
    const con3 = await capa(pg); cierto("2 más grosor, más línea", con3 > con, [con, con3]);
    eq("2 grosor 3", await pg.locator("#v-grosor").innerText(), "3");
    await toca(pg, '[data-vista="lapiz"]');
    const lap = await capa(pg); cierto("2 «A lápiz» dibuja líneas, no todo", lap > 0.005 && lap < 0.5, lap);
    await toca(pg, '[data-vista="sombras"]');
    cierto("2 «Manchas» tiene Tonos", await pg.locator("#v-tonos").isVisible());
    const man = await capa(pg); cierto("2 «Manchas» cubre parte, no todo", man > 0.2 && man < 0.95, man);
    await toca(pg, '[data-vista="foto"]');
    eq("2 «Foto» la enseña entera", await capa(pg), 1);
    eq("2 en «Foto» no hay Detalle", await pg.locator("#v-detalle").count(), 0);
    await pg.click('[data-acc="listo"]'); await pg.fill("#c-op", "80"); await pg.dispatchEvent("#c-op", "input");
    eq("2 opacidad guardada", await pg.evaluate(() => PREF.ops.foto), 80);
    await pg.click('[data-acc="grid"]'); eq("2 cuadrícula de casillas enteras (4:3)", await pg.locator('[data-acc="grid"]').innerText(), "3×2");
    await pg.click('[data-acc="espejo"]'); eq("2 espejo", await pg.locator('[data-acc="espejo"]').getAttribute("aria-pressed"), "true");
    await pg.click('[data-acc="marcas"]'); eq("2 marcas", await pg.locator('[data-acc="marcas"]').getAttribute("aria-pressed"), "true");
    await toca(pg, '[data-vista="contornos"]');
    eq("2 la etapa recuerda su grosor", await pg.evaluate(() => A.grosor), 3);
    eq("2 las líneas tienen su propia opacidad", await pg.inputValue("#c-op"), "85");
    await pg.click('[data-acc="lineas"]'); eq("2 línea doble de partida", await pg.locator('[data-acc="color"]').innerText(), "Doble");
    await pg.click('[data-acc="color"]'); eq("2 línea negra", await pg.locator('[data-acc="color"]').innerText(), "Negra");
    await axe(pg, "ajustar"); await pg.click('[data-acc="listo"]'); await pg.waitForTimeout(3000);
    await axe(pg, "pantalla de calcar");
    await pg.click("#c-ocultar"); cierto("2 controles ocultos", await pg.locator("#c-mostrar").isVisible());
    const altoMin = await pg.evaluate(() => document.querySelector("#c-panel").getBoundingClientRect().height);
    cierto("2 plegado ocupa poco", altoMin < 90, altoMin);
    await pg.click("#c-mostrar"); cierto("2 controles de vuelta", await pg.locator("#c-op").isVisible());
    // «Atrás» con la ayuda abierta: se cierra la ayuda y se sigue calcando
    await pg.click("#c-ayuda"); await pg.waitForSelector("#sheet .sheet"); await pg.goBack(); await pg.waitForTimeout(250);
    eq("2 «atrás» cierra la ayuda y sigue calcando", await pg.evaluate(() => [document.querySelector("#sheet").hidden, enCalco]), [true, true]);
    cierto("2 sin errores", errs.length === 0, errs);
    await pg.click("#c-salir"); await pg.waitForSelector("#p-foto");
    eq("2 al salir se apaga la cámara", await pg.evaluate(() => !!document.querySelector("#cam").srcObject), false);
    await ctx.close(); }

  // 3 · Gestos y bloqueo: bloqueada se ve la tira con opacidad, papel y parpadeo; «atrás» no sale
  { const { ctx, pg } = await nuevo(); await pg.goto(URL); await pg.click("#p-ejemplo"); await pg.waitForSelector("#calco:not([hidden])");
    const t0 = await tr(pg);
    await pg.mouse.move(195, 300); await pg.mouse.down(); await pg.mouse.move(255, 330, { steps: 5 }); await pg.mouse.up();
    let t = await tr(pg); cierto("3 arrastrar mueve la foto", Math.abs(t.x - t0.x - 60) < 2 && Math.abs(t.y - t0.y - 30) < 2, [t0, t]);
    await pg.mouse.move(195, 300); await pg.mouse.wheel(0, -300); await pg.waitForTimeout(50);
    cierto("3 la rueda la agranda", (await tr(pg)).s > t.s * 1.2);
    await pg.click("#c-bloq"); cierto("3 bloqueada: sin panel", !(await pg.locator("#c-panel").isVisible()));
    cierto("3 bloqueada: tira con opacidad", await pg.locator("#c-op2").isVisible());
    cierto("3 bloqueada: «Ver papel» y parpadeo", await pg.locator("#c-tira [data-papel]").isVisible() && await pg.locator('#c-tira [data-acc="parp"]').isVisible());
    await pg.fill("#c-op2", "30"); await pg.dispatchEvent("#c-op2", "input");
    eq("3 bloqueada se cambia la opacidad", await pg.evaluate(() => PREF.ops[A.modo]), 30);
    eq("3 botones de 44 px bloqueada", await pequenos(pg), []);
    const antes = await tr(pg);
    await pg.mouse.move(195, 300); await pg.mouse.down(); await pg.mouse.move(100, 200, { steps: 5 }); await pg.mouse.up();
    eq("3 bloqueada no se mueve", await tr(pg), antes);
    await pg.goBack(); await pg.waitForTimeout(250);
    eq("3 bloqueada, «atrás» no sale", await pg.evaluate(() => enCalco), true);
    await pg.click("#c-desbloq"); cierto("3 un toque no desbloquea", await pg.locator("#c-desbloq").isVisible());
    await pg.focus("#c-desbloq"); await pg.keyboard.press("Enter");
    cierto("3 Intro desbloquea", await pg.locator("#c-panel").isVisible());
    eq("3 la opacidad sigue en el panel", await pg.inputValue("#c-op"), "30");
    await pg.focus("#lienzo"); const x0 = (await tr(pg)).x; await pg.keyboard.press("ArrowRight");
    eq("3 flecha mueve 8 px", Math.round((await tr(pg)).x - x0), 8);
    await pg.click('[data-acc="girar"]'); t = await tr(pg); const cj = await caja(pg), pan = await pg.evaluate(() => document.querySelector("#c-panel").getBoundingClientRect().top);
    cierto("3 girar 90°", Math.abs(t.r - Math.PI / 2) < 1e-6, t);
    cierto("3 girada, cabe en el hueco libre", cj.x0 >= -1 && cj.x1 <= 391 && cj.y1 <= pan + 1, [cj, pan]);
    await pg.click('[data-acc="centrar"]'); eq("3 centrar quita el giro", (await tr(pg)).r, 0);
    await ctx.close(); }

  // 4 · Fotos propias: cada una con su sitio; el ejemplo no lo pisa; lista, borrar y cambiar de foto
  { const { ctx, pg, errs } = await nuevo(); await pg.goto(URL); await pg.waitForSelector("#p-foto");
    await pg.setInputFiles("#p-file", FOTO); await pg.waitForSelector("#calco:not([hidden])");
    eq("4 nombre de la foto", await pg.evaluate(() => A.nombre), "foto-prueba");
    eq("4 tamaño de trabajo", await pg.evaluate(() => [BASE.width, BASE.height]), [1000, 750]);
    await pg.mouse.move(195, 300); await pg.mouse.down(); await pg.mouse.move(215, 300, { steps: 3 }); await pg.mouse.up();
    const sitio = await tr(pg); await pg.waitForTimeout(600);
    await pg.click("#c-salir"); await pg.click("#p-ejemplo"); await pg.waitForSelector("#calco:not([hidden])");
    await pg.mouse.move(195, 300); await pg.mouse.down(); await pg.mouse.move(100, 250, { steps: 3 }); await pg.mouse.up(); await pg.waitForTimeout(600);
    await pg.click("#c-salir");
    await pg.reload(); await pg.waitForSelector(".fotos [data-abre]", { timeout: 5000 });
    cierto("4 «Tus fotos» con la foto", /foto-prueba/.test(await pg.locator(".fotos").innerText()));
    await pg.click(".fotos [data-abre]"); await pg.waitForSelector("#calco:not([hidden])");
    const vuelto = await tr(pg);
    cierto("4 conserva su sitio aunque se haya movido el ejemplo", Math.abs(vuelto.x - sitio.x) < 1 && Math.abs(vuelto.y - sitio.y) < 1, [sitio, vuelto]);
    await pg.setInputFiles("#c-file", TEXTURA); await pg.waitForFunction(() => A.nombre === "foto-textura");
    cierto("4 otra foto, colocada de nuevo", (await tr(pg)).x !== vuelto.x);
    await pg.click("#c-salir");
    eq("4 dos fotos en la lista", await pg.locator(".fotos li").count(), 2);
    await pg.click(".fotos [data-op-foto] >> nth=0"); await pg.click("#of-borra"); await pg.waitForTimeout(300);
    eq("4 borrar una foto", await pg.locator(".fotos li").count(), 1);
    await pg.click("#p-ajustes"); await pg.click("#set-borra"); await pg.waitForTimeout(200);
    eq("4 borrar todas", await pg.locator(".fotos li").count(), 0);
    await pg.keyboard.press("Escape");
    await pg.setInputFiles("#p-file", { name: "nota.txt", mimeType: "text/plain", buffer: Buffer.from("hola") });
    cierto("4 aviso si no es imagen", /no es una imagen/.test(await pg.locator("#toast").innerText()));
    cierto("4 sin errores", errs.length === 0, errs);
    await ctx.close(); }

  // 4b · Quien venía de la 1.0 conserva su última foto con su sitio y sus ajustes
  { const { ctx, pg } = await nuevo(); await pg.goto(URL); await pg.waitForSelector("#p-foto");
    // Las preferencias de la 1.0 se ponen antes de cargar (al salir, la página guarda las suyas)
    await ctx.addInitScript(() => { if (!sessionStorage.getItem("puesto")) { sessionStorage.setItem("puesto", "1"); localStorage.setItem("calco-pref", JSON.stringify({ op: 40, modo: "lapiz", detalle: 7, grosor: 3, tr: { x: 33, y: -12, s: 1.4, r: 0 } })); } });
    await pg.evaluate(async () => {
      const blob = await new Promise(r => { const c = document.createElement("canvas"); c.width = 40; c.height = 30; c.toBlob(r, "image/jpeg"); });
      await new Promise(r => { const t = indexedDB.open("calco", 1); t.onsuccess = () => { const q = t.result.transaction("fotos", "readwrite").objectStore("fotos").put({ blob, nombre: "vieja", fecha: 1 }, "ultima"); q.onsuccess = r; }; });
    });
    await pg.reload(); await pg.waitForSelector(".fotos [data-abre]", { timeout: 5000 });
    await pg.click(".fotos [data-abre]"); await pg.waitForSelector("#calco:not([hidden])");
    eq("4b foto de la 1.0, con su sitio y sus ajustes", await pg.evaluate(() => [A.nombre, A.tr.x, A.modo, A.detalle, PREF.ops.foto]), ["vieja", 33, "lapiz", 7, 40]);
    await ctx.close(); }

  // 5 · Sin permiso de cámara: aviso y seguir sin cámara
  { const br2 = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ["--use-fake-device-for-media-stream", "--deny-permission-prompts"] });
    const { ctx, pg } = await nuevo({}, br2); await pg.goto(URL); await pg.click("#p-ejemplo");
    await pg.waitForSelector("#c-aviso:not([hidden])", { timeout: 8000 });
    cierto("5 explica el permiso", /permiso|cámara/i.test(await pg.locator("#c-aviso").innerText()));
    cierto("5 fondo blanco sin cámara", (await pg.locator("#calco").getAttribute("class")).includes("sin-cam"));
    await axe(pg, "sin cámara");
    await pg.click('[data-acc="sincam"]'); cierto("5 se puede seguir", await pg.locator("#c-aviso").isHidden());
    await ctx.close(); await br2.close(); }

  // 6 · Horizontal: controles a la derecha, la foto en el hueco libre; al girar la pantalla no cambia de tamaño
  { const { ctx, pg } = await nuevo(); await pg.goto(URL); await pg.click("#p-ejemplo"); await pg.waitForSelector("#calco:not([hidden])");
    const k0 = (await caja(pg)).k;
    await pg.setViewportSize({ width: 844, height: 390 }); await pg.waitForTimeout(300);
    cierto("6 al girar la pantalla, la foto conserva su tamaño", Math.abs((await caja(pg)).k - k0) < 1e-6);
    await pg.click('[data-acc="centrar"]');
    const r = await pg.evaluate(() => { const b = document.querySelector("#c-panel").getBoundingClientRect(); return { w: b.width, left: b.left }; });
    cierto("6 panel a la derecha, como mucho el 40 %", r.w <= 844 * 0.4 + 1, r);
    const cj = await caja(pg); cierto("6 la foto no queda debajo del panel", cj.x1 <= r.left + 1, [cj, r]);
    eq("6 botones de 44 px", await pequenos(pg), []);
    await ctx.close(); }

  // 7 · Foto con textura (adoquines, hojas y ruido): pocas rayitas en el suelo, líneas en las casas
  { const { ctx, pg } = await nuevo(); await pg.goto(URL); await pg.waitForSelector("#p-foto");
    await pg.setInputFiles("#p-file", TEXTURA); await pg.waitForSelector("#calco:not([hidden])"); await esperaCapa(pg, 0);
    const zonas = await pg.evaluate(() => {
      const w = CAPA.width, h = CAPA.height, D = CAPA.getContext("2d").getImageData(0, 0, w, h).data, d = { get: i => D[4 * i + 3] };
      const cuenta = (x0, y0, x1, y1) => { let n = 0, t = 0; for (let y = Math.round(y0 * h); y < y1 * h; y += 2) for (let x = Math.round(x0 * w); x < x1 * w; x += 2) { t++; if (d.get(y * w + x) > 120) n++; } return n / t; };
      return { cielo: cuenta(0.5, 0, 1, 0.17), suelo: cuenta(0, 0.72, 1, 1), casas: cuenta(0.05, 0.15, 0.45, 0.68) };
    });
    cierto("7 el ruido del cielo no deja motas", zonas.cielo < 0.002, zonas);
    cierto("7 el suelo no se llena de rayitas", zonas.suelo < 0.25, zonas);
    cierto("7 las casas sí tienen líneas", zonas.casas > 0.015, zonas);
    // Guardar las líneas (en el ordenador, se descarga)
    await pg.click('[data-acc="mas"]'); await pg.waitForSelector("#sheet .sheet");
    await axe(pg, "Más");
    const [des] = await Promise.all([pg.waitForEvent("download"), pg.click('[data-acc="guardar-img"]')]);
    eq("7 guardar las líneas", des.suggestedFilename(), "foto-textura - lineas.png");
    // Recortar con la forma de la hoja
    await pg.click('[data-acc="recortar"]'); await pg.waitForSelector("#rc");
    await pg.click('[data-hoja="vertical"]'); const n = await nCapa(pg); await pg.click("#rc-ok"); await esperaCapa(pg, n);
    const prop = await pg.evaluate(() => BASE.width / BASE.height);
    cierto("7 recorte vertical, como un A4", Math.abs(prop - 1 / Math.SQRT2) < 0.01, prop);
    // Por etapas
    const n2 = await nCapa(pg); await pg.click('[data-vista="encaje"]'); await esperaCapa(pg, n2);
    eq("7 etapa «Encaje»", await pg.evaluate(() => [A.modo, A.detalle, A.grosor]), ["contorno", 2, 3]);
    await ctx.close(); }

  // 9 · Auditoría de la 2.0: borrar de verdad, deshacer, ajustes por foto, esquinas, lupa, goma, medidas, mesa de luz, SVG y vídeo
  { const { ctx, pg, errs } = await nuevo(); await pg.goto(URL); await pg.waitForSelector("#p-foto");
    const mete = async (n, f = FOTO) => { await pg.setInputFiles("#p-file", { name: n + ".jpg", mimeType: "image/jpeg", buffer: fs.readFileSync(f) }); await pg.waitForSelector("#calco:not([hidden])"); await pg.waitForFunction(x => A && A.nombre === x && !!CAPA, n); };
    const nombres = () => pg.evaluate(() => FOTOS.map(f => f.nombre));
    const salir = async () => { await pg.click("#c-salir"); await pg.waitForSelector("#p-foto"); await pg.waitForTimeout(150); };
    await mete("borrada"); await salir();
    await pg.click("[data-op-foto]"); await pg.waitForTimeout(350); await axe(pg, "opciones de la foto"); await pg.click("#of-borra"); await pg.waitForTimeout(300);
    await pg.click("#p-ejemplo"); await pg.waitForSelector("#calco:not([hidden])"); await pg.waitForTimeout(600); await salir(); await pg.reload(); await pg.waitForTimeout(500);
    eq("9 una foto borrada no vuelve al abrir otra", await nombres(), []);
    await mete("otra"); await salir(); await pg.click("#p-ajustes"); await pg.click("#set-borra"); await pg.waitForTimeout(200); await pg.keyboard.press("Escape");
    await pg.evaluate(() => { guardaYa(); }); await pg.waitForTimeout(200); await pg.reload(); await pg.waitForTimeout(500);
    eq("9 «Borrar las fotos guardadas» las borra de verdad", await nombres(), []);
    await mete("uno"); await salir(); await pg.click("[data-op-foto]"); await pg.click("#of-borra"); await pg.waitForTimeout(200); await pg.click(".toast-b"); await pg.waitForTimeout(200);
    eq("9 borrar se puede deshacer", await nombres(), ["uno"]);
    await pg.click("[data-op-foto]"); await pg.fill("#of-nombre", "Mi calle"); await pg.click("#of-ok"); await pg.waitForTimeout(200); await pg.click("[data-op-foto]"); await pg.click("#of-fija"); await pg.waitForTimeout(200);
    for (const k of "abcdefg") { await mete(k); if (k === "g") cierto("9 avisa al quitar la más antigua", /«a», la más antigua/.test(await pg.locator("#toast").innerText()), await pg.locator("#toast").innerText()); await salir(); }
    eq("9 seis fotos y la fijada, con su nombre nuevo", await nombres(), ["g", "f", "e", "d", "c", "b", "Mi calle"]);
    // Deshacer y ajustes por foto
    await mete("h"); const t0 = await tr(pg);
    await pg.mouse.move(195, 300); await pg.mouse.down(); await pg.mouse.move(240, 330, { steps: 3 }); await pg.mouse.up(); const t1 = await tr(pg);
    await pg.click('[data-acc="centrar"]'); await pg.click('[data-acc="deshacer"]'); eq("9 «Deshacer» recupera el encaje tras Centrar", await tr(pg), t1);
    await pg.click('[data-acc="deshacer"]'); eq("9 y también el movimiento", await tr(pg), t0);
    await pg.click('[data-acc="recortar"]'); await pg.click("#rc-ok"); await pg.waitForTimeout(200); eq("9 «Aplicar» sin tocar nada no mueve la foto", await tr(pg), t0);
    await pg.click('[data-acc="espejo"]'); await pg.click('[data-acc="grid"]'); await salir(); await mete("i");
    eq("9 el espejo y la cuadrícula no pasan a otra foto", await pg.evaluate(() => [A.espejo, A.grid]), [false, 0]);
    // Esquinas: cada una va donde se la lleva; no se deja cruzar
    await pg.waitForTimeout(3000); await pg.click('[data-acc="esq"]'); await axe(pg, "esquinas");
    const e = await pg.evaluate(() => esquinas().map(enPantalla)), dest = e.map(([x, y], i) => [x + [40, -30, 5, -4][i], y + [30, 20, -20, 15][i]]);
    for (let i = 0; i < 4; i++) { await pg.mouse.move(...e[i]); await pg.mouse.down(); await pg.mouse.move(...dest[i], { steps: 3 }); await pg.mouse.up(); }
    const v = await pg.evaluate(() => [esquinas().map(enPantalla), ESQ0.map(([u, w]) => aplica(por(matriz(), aPixel()), u * BASE.width, w * BASE.height)), document.querySelector("#capa").getBoundingClientRect().toJSON()]);
    cierto("9 las esquinas van a su sitio", v[0].every((p, i) => Math.hypot(p[0] - dest[i][0], p[1] - dest[i][1]) < 1), v[0]);
    cierto("9 y la foto llega justo hasta ellas", v[1].every((p, i) => Math.hypot(p[0] - dest[i][0], p[1] - dest[i][1]) < 1), v[1]);
    cierto("9 la imagen en perspectiva ocupa lo mismo", Math.abs(v[2].left - Math.min(dest[0][0], dest[3][0])) < 1.5 && Math.abs(v[2].bottom - Math.max(dest[2][1], dest[3][1])) < 1.5, v[2]);
    await pg.mouse.move(...dest[0]); await pg.mouse.down(); await pg.mouse.move(dest[2][0] + 5, dest[2][1] + 60, { steps: 4 }); await pg.mouse.up();
    cierto("9 no se puede cruzar una esquina", await pg.evaluate(() => convexo(esquinas())));
    await pg.click('[data-acc="deshacer"]'); await pg.click('[data-acc="listo"]');
    // Goma, sobre la foto deformada
    await pg.click('[data-acc="lineas"]'); await pg.click('[data-acc="goma"]'); await pg.click('[data-goma="2"]');
    const antesG = await capa(pg); await pg.mouse.move(90, 300); await pg.mouse.down(); await pg.mouse.move(300, 300, { steps: 12 }); await pg.mouse.up();
    const con = await capa(pg); cierto("9 la goma quita líneas", con < antesG, [antesG, con]);
    const svgL = await pg.evaluate(() => { const a = svgLineas(), g = A.goma; A.goma = []; const b = svgLineas(); A.goma = g; return [a.length, b.length, a.slice(0, 40)]; });
    cierto("9 SVG con líneas", svgL[0] > 500 && /^<svg/.test(svgL[2]), svgL);
    await pg.click('[data-acc="deshacer"]'); cierto("9 la goma se deshace", Math.abs(await capa(pg) - antesG) < 1e-6);
    await pg.click('[data-acc="listo"]');
    // Medidas en centímetros
    await pg.click('[data-acc="recortar"]'); await pg.waitForTimeout(350); await axe(pg, "tu hoja"); await pg.click('[data-din="A5"]');
    cierto("9 la vista del recorte no se sale", await pg.evaluate(() => { const b = document.querySelector(".sheet-body"), s = getComputedStyle(b); return document.querySelector("#rc").getBoundingClientRect().right <= b.getBoundingClientRect().right - parseFloat(s.paddingRight) + 1; }));
    await pg.click("#rc-ok"); await pg.waitForTimeout(200);
    eq("9 cuadrícula en centímetros", await pg.locator('[data-acc="grid"]').innerText(), "2 cm"); eq("9 ancho de un A5 apaisado", await pg.evaluate(() => A.ancho), 21);
    // Dibujar: etapas sin mover la foto, lupa y vídeo
    await pg.click("#c-bloq"); const q0 = await tr(pg); await pg.click('[data-acc="etapas"]'); await axe(pg, "dibujar con etapas"); eq("9 dibujando, botones de 44 px", await pequenos(pg), []);
    await toca(pg, '#c-tira [data-vista="detalle"]'); eq("9 cambiar de etapa bloqueada no mueve la foto", [await tr(pg), await pg.evaluate(() => A.detalle)], [q0, 9]);
    await pg.click('[data-acc="video"]'); await pg.waitForTimeout(400); cierto("9 avisa de que graba", await pg.locator("#c-rec").isVisible());
    await pg.click('[data-acc="lupa"]'); await pg.mouse.move(195, 300); await pg.mouse.down(); await pg.mouse.move(150, 260, { steps: 3 }); await pg.mouse.up();
    const lu = await pg.evaluate(() => { const r = document.querySelector("#cam").getBoundingClientRect(); return [LUPA, LX, LY, r.width / W, A.tr]; });
    eq("9 la lupa amplía el papel y la foto a la vez y no toca el encaje", [lu[0], lu[1], lu[2], Math.round(lu[3]), lu[4]], [2, -45, -40, 2, q0]);
    await pg.waitForTimeout(2300);
    const vid = await pg.evaluate(async () => { while (VID.fr.length < 12) VID.fr.push(VID.fr[0]); const b = await creaVideo(() => {}); return [b.type, b.size]; });
    cierto("9 el vídeo se crea", /^video\//.test(vid[0]) && vid[1] > 1000, vid);
    await pg.focus("#c-desbloq"); await pg.keyboard.press("Enter"); eq("9 al desbloquear se quita la lupa y para el vídeo", await pg.evaluate(() => [LUPA, VID.on]), [1, false]);
    // Mesa de luz
    await pg.click('[data-acc="mas"]'); await pg.click('[data-acc="mesa"]'); await pg.waitForTimeout(300);
    eq("9 mesa de luz: sin cámara y fondo blanco", await pg.evaluate(() => [!!document.querySelector("#cam").srcObject, getComputedStyle(document.querySelector("#calco")).backgroundColor]), [false, "rgb(255, 255, 255)"]);
    cierto("9 sin errores", errs.length === 0, errs);
    await ctx.close(); }

  // 10 · Ningún botón corta su texto ni queda fuera del panel, en todos los tamaños y con cada panel abierto
  for (const [w, h] of [[375, 667], [390, 844], [430, 932], [844, 390], [820, 1180], [1180, 820]]) {
    const { ctx, pg } = await nuevo({ viewport: { width: w, height: h } }); await pg.goto(URL); await pg.click("#p-ejemplo"); await pg.waitForSelector("#calco:not([hidden])"); await esperaCapa(pg, 0);
    const mal = () => pg.evaluate(() => { const P = document.querySelector(bloqueado ? "#c-tira" : "#c-panel"), p = P.getBoundingClientRect(); return [...P.querySelectorAll("button")].filter(b => { const r = document.createRange(); r.selectNodeContents(b.lastChild); const a = r.getBoundingClientRect(), c = b.getBoundingClientRect(); return a.left < c.left - 0.6 || a.right > c.right + 0.6 || a.bottom > c.bottom + 0.6 || c.bottom > p.bottom + 1 || c.top < p.top - 1; }).map(b => b.textContent.trim()); });
    await pg.click('[data-acc="grid"]'); eq(`10 ${w}×${h} colocar`, await mal(), []);
    await pg.click('[data-vista="sombras"]'); await pg.click('[data-acc="lineas"]'); eq(`10 ${w}×${h} ajustar`, await mal(), []);
    await pg.click('[data-acc="listo"]'); await pg.click("#c-bloq"); await pg.click('[data-acc="lupa"]'); eq(`10 ${w}×${h} dibujar`, await mal(), []);
    await pg.click('[data-acc="etapas"]'); eq(`10 ${w}×${h} etapas`, await mal(), []);
    await ctx.close(); }

  // 8 · Sin conexión: la app abre y calcula las líneas desde la copia guardada
  { const { ctx, pg } = await nuevo(); await pg.goto(URL); await pg.waitForSelector("#p-foto");
    await pg.evaluate(() => navigator.serviceWorker.ready); await pg.reload(); await pg.waitForTimeout(500);
    await ctx.setOffline(true); await pg.reload(); await pg.waitForSelector("#p-foto", { timeout: 6000 });
    cierto("8 abre sin conexión", await pg.locator("#p-ejemplo").isVisible());
    await pg.click("#p-ejemplo"); await pg.waitForSelector("#calco:not([hidden])"); await esperaCapa(pg, 0);
    await toca(pg, '[data-vista="lapiz"]'); cierto("8 calcula sin conexión", (await capa(pg)) > 0.005);
    await ctx.close(); }

  await br.close(); srv.close();
  console.log(`${ok} comprobaciones correctas, ${fallos.length} fallos`);
  fallos.forEach(f => console.log("  ✗ " + f));
  process.exit(fallos.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
