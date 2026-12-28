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
  // Lo que está dentro de «Más»: abre la ventana, lo toca y la cierra si sigue abierta
  const mas = async (pg, acc, sigue) => { await pg.click('[data-acc="mas"]'); await pg.click(`#sheet [data-acc="${acc}"]`); if (!sigue) { await pg.keyboard.press("Escape"); await pg.waitForTimeout(150); } };
  const esq = async pg => { await pg.click('[data-acc="recortar"]'); await pg.waitForSelector("#rc"); if (!(await pg.locator("#rc-esq").count())) await pg.click('[data-din="A4"]'); await pg.click("#rc-esq"); await pg.waitForFunction(() => SUB === "esq"); await pg.waitForTimeout(150); };
  const caja = pg => pg.evaluate(() => { const t = A.tr, k = fit() * t.s, c = Math.abs(Math.cos(t.r)), s = Math.abs(Math.sin(t.r)), w = (BASE.width * c + BASE.height * s) * k, h = (BASE.width * s + BASE.height * c) * k; return { x0: W / 2 + t.x - w / 2, y0: H / 2 + t.y - h / 2, x1: W / 2 + t.x + w / 2, y1: H / 2 + t.y + h / 2, k }; });

  // Dónde caen dos esquinas de la foto en la imagen de la cámara (que llena la pantalla recortándose), en tantos por uno
  const enCam = pg => pg.evaluate(() => { const vw = video.videoWidth, vh = video.videoHeight, k = Math.max(W / vw, H / vh); return [-1, 1].flatMap(s => { const q = aplica(matriz(), s * BASE.width / 2, s * BASE.height / 2); return [(q[0] - W / 2) / k / vw, (q[1] - H / 2) / k / vh]; }); });
  const lado2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const cerca = (a, b, e = 1e-3) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < e);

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
    cierto("2 los controles no pasan de un tercio de la pantalla", alto <= 844 * 0.24, alto);
    const nm = await pg.evaluate(() => [...document.querySelectorAll("#calco button,#calco input")].filter(x => x.offsetParent && x.type !== "file").length); cierto("2 al colocar, once mandos como mucho", nm <= 11, nm);
    eq("2 botones de 44 px", await pequenos(pg), []);
    eq("2 nada se sale por la derecha", await sale(pg), []);
    const ayudas = await pg.evaluate(() => { const p = document.querySelector("#c-panel").getBoundingClientRect(); return [...document.querySelectorAll(".c-herr button")].map(b => { const r = b.getBoundingClientRect(); return { t: b.textContent.trim(), dentro: r.left >= 0 && r.right <= innerWidth && r.top >= p.top && r.bottom <= p.bottom + 1 }; }); });
    eq("2 las ayudas, enteras a la vista", ayudas.filter(a => !a.dentro).map(a => a.t), []);
    eq("2 cuántas ayudas", ayudas.length, 5);
    const foto = await caja(pg), pan = await pg.evaluate(() => document.querySelector("#c-panel").getBoundingClientRect().top);
    cierto("2 la foto cabe por encima de los controles", foto.y1 <= pan + 1 && foto.y0 >= 0, [foto, pan]);
    const con = await capa(pg); cierto("2 «Contornos» dibuja líneas", con > 0.005 && con < 0.4, con);
    await mas(pg, "lineas", true); await pg.waitForTimeout(200);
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
    await pg.click('[data-acc="mas"]'); await pg.click('[data-acc="grid"]'); cierto("2 cuadrícula de casillas enteras (4:3)", /3×2/.test(await pg.locator('[data-acc="grid"]').innerText()));
    await pg.click('[data-acc="espejo"]'); eq("2 espejo", await pg.locator('[data-acc="espejo"]').getAttribute("aria-pressed"), "true");
    await pg.click('[data-acc="marcas"]'); eq("2 marcas", await pg.locator('[data-acc="marcas"]').getAttribute("aria-pressed"), "true");
    await pg.click('[data-acc="lineas"]'); await pg.waitForTimeout(200); await toca(pg, '[data-vista="contornos"]'); await pg.click('[data-acc="listo"]');
    eq("2 la etapa recuerda su grosor", await pg.evaluate(() => A.grosor), 3);
    eq("2 las líneas tienen su propia opacidad", await pg.inputValue("#c-op"), "85");
    await mas(pg, "lineas", true); await pg.waitForTimeout(200); eq("2 línea doble de partida", await pg.locator('[data-acc="color"]').innerText(), "Doble");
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
    cierto("3 bloqueada: «Ver papel» y parpadeo", await pg.locator("#c-tira [data-papel]").isVisible() && await pg.locator('#c-tira [data-acc="verfoto"]').isVisible());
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
    await pg.click("#p-ajustes"); await pg.click("#set-borra"); await pg.click("#set-borra-si"); await pg.waitForTimeout(300);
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
    await pg.waitForFunction(() => camOK && A.vp && A.vp.cw > 0);
    const c0 = await enCam(pg);
    await pg.setViewportSize({ width: 844, height: 390 }); await pg.waitForTimeout(300);
    cierto("6 al cambiar la pantalla, la foto sigue en el mismo sitio de la imagen de la cámara", cerca(await enCam(pg), c0), [c0, await enCam(pg)]);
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
    await pg.click('[data-din="A4"]'); await pg.click('[data-ori="v"]'); await pg.click('[data-rec="1"]'); const n = await nCapa(pg); await pg.click("#rc-ok"); await esperaCapa(pg, n);
    const prop = await pg.evaluate(() => BASE.width / BASE.height);
    cierto("7 recorte vertical, como un A4", Math.abs(prop - 1 / Math.SQRT2) < 0.01, prop);
    // Por etapas
    const n2 = await nCapa(pg); await pg.click("#c-bloq"); await esperaCapa(pg, n2);
    eq("7 la primera vez que se dibuja se empieza por el «Encaje»", await pg.evaluate(() => [A.modo, A.detalle, A.grosor]), ["contorno", 2, 3]);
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
    await mete("otra"); await salir(); await pg.click("#p-ajustes"); await pg.click("#set-borra"); await pg.click("#set-borra-si"); await pg.waitForTimeout(300); await pg.keyboard.press("Escape");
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
    await mas(pg, "espejo"); await mas(pg, "grid"); await salir(); await mete("i");
    eq("9 el espejo y la cuadrícula no pasan a otra foto", await pg.evaluate(() => [A.espejo, A.grid]), [false, 0]);
    // Esquinas: se marca la hoja y la foto se coloca dentro sin estirarse
    await pg.waitForTimeout(3000); const te = await tr(pg);
    await esq(pg); await pg.click('[data-acc="listo"]'); await pg.click('[data-acc="deshacer"]'); eq("9 entrar y salir de «Esquinas» y deshacer deja la foto como estaba", [await tr(pg), await pg.evaluate(() => A.papel)], [te, null]);
    await esq(pg); await axe(pg, "esquinas");
    const e = await pg.evaluate(() => hojaPantalla()), dest = e.map(([x, y], i) => [x + [30, -30, 5, -4][i], y + [30, 20, -20, 15][i]]);
    for (let i = 0; i < 4; i++) { await pg.mouse.move(...e[i]); await pg.mouse.down(); await pg.mouse.move(...dest[i], { steps: 3 }); await pg.mouse.up(); }
    const hoja = await pg.evaluate(() => hojaPantalla());
    cierto("9 las esquinas van a su sitio", hoja.every((p, i) => Math.hypot(p[0] - dest[i][0], p[1] - dest[i][1]) < 1), hoja);
    // Medidas de los cuatro lados de la foto sobre la hoja, con una cuenta aparte: de la pantalla a la hoja con las esquinas puestas
    const lados = () => pg.evaluate(() => { const I = inversa(aCuatro(hojaPantalla())), [w, h] = medidaHoja(), p = ESQ0.map(([u, v]) => { const s = aplica(por(matriz(), aPixel()), u * BASE.width, v * BASE.height), q = aplica(I, ...s); return [q[0] * w, q[1] * h]; }); return { l: p.map((a, i) => Math.hypot(a[0] - p[(i + 1) % 4][0], a[1] - p[(i + 1) % 4][1])), dentro: p.every(q => q[0] > -0.01 && q[1] > -0.01 && q[0] < w + 0.01 && q[1] < h + 0.01), w, h }; });
    const rect = o => Math.abs(o.l[0] - o.l[2]) < 0.01 && Math.abs(o.l[1] - o.l[3]) < 0.01 && Math.abs(o.l[0] / o.l[1] - 4 / 3) < 0.001;
    const l0 = await lados(); eq("9 hoja A4 apaisada", [l0.w, l0.h], [29.7, 21]);
    cierto("9 la foto cabe entera en la hoja, sin estirarse", l0.dentro && rect(l0), l0);
    await pg.click('[data-acc="listo"]');
    await pg.mouse.move(195, 300); await pg.mouse.down(); await pg.mouse.move(215, 330, { steps: 4 }); await pg.mouse.up(); await pg.mouse.wheel(0, 400); await pg.waitForTimeout(100);
    const l1 = await lados(); cierto("9 al moverla y reducirla sobre la hoja sigue siendo un rectángulo", l1.l[0] < l0.l[0] * 0.8 && rect(l1), l1);
    const cv = await pg.evaluate(() => { const g = document.querySelector("#capa").getBoundingClientRect(), p = ESQ0.map(([u, v]) => aplica(por(matriz(), aPixel()), u * BASE.width, v * BASE.height)); return [g.left - Math.min(...p.map(q => q[0])), g.bottom - Math.max(...p.map(q => q[1]))]; });
    cierto("9 la imagen en perspectiva cae donde dice la cuenta", cv.every(v => Math.abs(v) < 1.5), cv);
    await pg.evaluate(() => { const t = A.tr; iniGesto(); gesto.p = [{ x: 150, y: 280 }, { x: 250, y: 300 }]; punteros.set(91, { x: 140, y: 300 }); punteros.set(92, { x: 270, y: 270 }); aplicaGesto(); punteros.clear(); gesto = null; });
    cierto("9 con dos dedos, girada y ampliada, también", rect(await lados()), await lados());
    await esq(pg); const q1 = await pg.evaluate(() => hojaPantalla());
    await pg.mouse.move(...q1[0]); await pg.mouse.down(); await pg.mouse.move(q1[2][0] + 5, q1[2][1] + 60, { steps: 4 }); await pg.mouse.up();
    cierto("9 no se puede cruzar una esquina", await pg.evaluate(() => convexo(A.papel.q)));
    await pg.click('[data-acc="listo"]'); await pg.click('[data-acc="recortar"]'); await pg.click('[data-din="A5"]'); await pg.click("#rc-ok"); await pg.waitForTimeout(200); const l2 = await lados(); eq("9 A5", [l2.w, l2.h], [21, 14.8]); cierto("9 en A5 cabe entera", l2.dentro && rect(l2), l2);
    await pg.click('[data-acc="recortar"]'); await pg.click('[data-din="otra"]'); await pg.fill("#oh-a", "2"); await pg.click("#rc-ok"); cierto("9 avisa si la medida no vale", /entre 3 y 200/.test(await pg.locator("#oh-msg").innerText()));
    await pg.fill("#oh-a", "20"); await pg.fill("#oh-b", "20,5"); await pg.click("#rc-ok"); await pg.waitForTimeout(300);
    const l3 = await lados(); cierto("9 hoja a medida", Math.min(l3.w, l3.h) === 20 && Math.max(l3.w, l3.h) === 20.5 && rect(l3), l3);
    // Se guarda y vuelve igual
    const g0 = await enCam(pg); await salir(); await pg.reload(); await pg.waitForSelector("[data-abre]"); await pg.click("[data-abre]"); await pg.waitForFunction(() => camOK && CAPA); await pg.waitForTimeout(300);
    cierto("9 la hoja marcada se guarda con la foto", cerca(await enCam(pg), g0), [g0, await enCam(pg)]);
    // Goma, sobre la foto deformada
    await mas(pg, "lineas", true); await pg.waitForTimeout(200); await pg.click('[data-acc="goma"]'); await pg.click('[data-goma="2"]');
    const antesG = await capa(pg); await pg.mouse.move(90, 300); await pg.mouse.down(); await pg.mouse.move(300, 300, { steps: 12 }); await pg.mouse.up();
    const con = await capa(pg); cierto("9 la goma quita líneas", con < antesG, [antesG, con]);
    const svgL = await pg.evaluate(() => { const a = svgLineas(), g = A.goma; A.goma = []; const b = svgLineas(); A.goma = g; return [a.length, b.length, a.slice(0, 40)]; });
    cierto("9 SVG con líneas", svgL[0] > 500 && /^<svg/.test(svgL[2]), svgL);
    await pg.click('[data-acc="deshacer"]'); cierto("9 la goma se deshace", Math.abs(await capa(pg) - antesG) < 1e-6);
    await pg.click('[data-acc="listo"]');
    // Medidas en centímetros
    await esq(pg); await pg.click('[data-acc="enderezar"]'); eq("9 quitar la hoja", await pg.evaluate(() => A.papel), null);
    await pg.click('[data-acc="recortar"]'); await pg.waitForTimeout(350); await axe(pg, "tu hoja"); await pg.click('[data-din=""]'); await pg.click('[data-din="A5"]'); await pg.click('[data-ori="a"]');
    cierto("9 la vista del recorte no se sale", await pg.evaluate(() => { const b = document.querySelector(".sheet-body"), s = getComputedStyle(b); return document.querySelector("#rc").getBoundingClientRect().right <= b.getBoundingClientRect().right - parseFloat(s.paddingRight) + 1; }));
    await pg.click("#rc-ok"); await pg.waitForTimeout(200);
    eq("9 cuadrícula en centímetros", await pg.evaluate(() => casillas().texto), "2 cm"); eq("9 una foto 4:3 entera en un A5 apaisado mide 19,7 cm", await pg.evaluate(() => A.ancho), 19.7);
    // Dibujar: etapas sin mover la foto, lupa y vídeo
    await pg.click("#c-bloq"); const q0 = await tr(pg); await pg.click('[data-acc="etapas"]'); await axe(pg, "dibujar con etapas"); eq("9 dibujando, botones de 44 px", await pequenos(pg), []);
    while (await pg.evaluate(() => A.vista) !== "detalle") await toca(pg, '[data-acc="sig"],[data-acc="volver"]'); eq("9 cambiar de etapa bloqueada no mueve la foto", [await tr(pg), await pg.evaluate(() => A.detalle)], [q0, 9]);
    await pg.click('[data-acc="video"]'); await pg.waitForTimeout(400); cierto("9 avisa de que graba", await pg.locator("#c-rec").isVisible());
    await pg.click('[data-acc="lupa"]'); await pg.mouse.move(195, 300); await pg.mouse.down(); await pg.mouse.move(150, 260, { steps: 3 }); await pg.mouse.up();
    const lu = await pg.evaluate(() => { const r = document.querySelector("#cam").getBoundingClientRect(); return [LUPA, LX, LY, r.width / W, A.tr]; });
    eq("9 la lupa amplía el papel y la foto a la vez y no toca el encaje", [lu[0], lu[1], lu[2], Math.round(lu[3]), lu[4]], [2, -45, -40, 2, q0]);
    await pg.waitForTimeout(2300);
    const vid = await pg.evaluate(async () => { while (VID.fr.length < 12) VID.fr.push(VID.fr[0]); const b = await creaVideo(() => {}); return [b.type, b.size]; });
    cierto("9 el vídeo se crea", /^video\//.test(vid[0]) && vid[1] > 1000, vid);
    await pg.focus("#c-desbloq"); await pg.keyboard.press("Enter"); eq("9 al desbloquear se quita la lupa y para el vídeo", await pg.evaluate(() => [LUPA, VID.on]), [1, false]);
    await pg.click("#c-bloq"); eq("9 al volver a «Dibujar», el vídeo sigue", [await pg.evaluate(() => VID.on), await pg.locator("#c-rec").isVisible()], [true, true]);
    await pg.focus("#c-desbloq"); await pg.keyboard.press("Enter"); const antesMesa = await tr(pg);
    // Mesa de luz
    await pg.click('[data-acc="mas"]'); await pg.click('[data-acc="mesa"]'); await pg.waitForTimeout(300);
    eq("9 mesa de luz: sin cámara y fondo blanco", await pg.evaluate(() => [!!document.querySelector("#cam").srcObject, getComputedStyle(document.querySelector("#calco")).backgroundColor]), [false, "rgb(255, 255, 255)"]);
    await pg.click("#c-bloq"); eq("9 mesa de luz bloqueada: solo queda el botón de desbloquear", await pg.evaluate(() => [...document.querySelectorAll("#calco button,#calco input")].filter(x => x.offsetParent).map(x => x.id)), ["c-desbloq"]);
    eq("9 y mide 44 px o más", await pequenos(pg), []);
    await pg.focus("#c-desbloq"); await pg.keyboard.press("Enter"); await pg.click('[data-acc="mas"]'); await pg.click('[data-acc="mesa"]'); await pg.waitForFunction(() => camOK);
    eq("9 al volver a la cámara, la foto está donde estaba", await tr(pg), antesMesa);
    cierto("9 sin errores", errs.length === 0, errs);
    await ctx.close(); }

  // 11 · Análisis de la 3.0: giro, ventana, abrir en horizontal, borrar todas, sin sitio y perspectiva
  { const { ctx, pg, errs } = await nuevo({ viewport: { width: 820, height: 1180 } }); await pg.goto(URL); await pg.waitForSelector("#p-foto");
    await pg.setInputFiles("#p-file", FOTO); await pg.waitForFunction(() => enCalco && camOK && CAPA && A.vp.cw > 0);
    await pg.mouse.move(400, 400); await pg.mouse.down(); await pg.mouse.move(450, 430, { steps: 3 }); await pg.mouse.up();
    const c0 = await enCam(pg); await pg.setViewportSize({ width: 820, height: 800 }); await pg.waitForTimeout(300);
    cierto("11 cambiar la ventana del iPad no descoloca la foto", cerca(await enCam(pg), c0), [c0, await enCam(pg)]);
    await pg.click("#c-salir"); await pg.waitForTimeout(300); await pg.setViewportSize({ width: 1180, height: 820 }); await pg.reload(); await pg.waitForSelector("[data-abre]"); await pg.click("[data-abre]"); await pg.waitForFunction(() => camOK && CAPA); await pg.waitForTimeout(300);
    cierto("11 colocada en vertical y abierta en horizontal, sigue en su sitio", cerca(await enCam(pg), c0), [c0, await enCam(pg)]);
    // Giro de verdad: la pantalla y la imagen de la cámara giran a la vez (medidas simuladas). Deshacer respeta el giro
    const giro = await pg.evaluate(() => { const f = (tr, vp) => ({ tr, papel: null, vp, recorte: null }), v0 = { w: 390, h: 844, a: 0, cw: 1080, ch: 1920 }, v1 = { w: 844, h: 390, a: 90, cw: 1920, ch: 1080 }, a = f({ x: 30, y: -80, s: 0.8, r: 0.1 }, v0), b = pasaSitio(a, v1), c = pasaSitio(Object.assign({ recorte: null }, b), v0), k = (t, v) => t.s * fitDe(ORIG.width, ORIG.height, v.w, v.h);
      return { x: b.tr.x, y: b.tr.y, r: b.tr.r, k: k(b.tr, v1) / k(a.tr, v0), ida: Math.hypot(c.tr.x - 30, c.tr.y + 80) + Math.abs(c.tr.s - 0.8) }; });
    cierto("11 girar 90°: gira, no cambia de tamaño y se puede volver", Math.abs(giro.x + 80) < 1e-6 && Math.abs(giro.y + 30) < 1e-6 && Math.abs(giro.r - 0.1 + Math.PI / 2) < 1e-6 && Math.abs(giro.k - 1) < 1e-6 && giro.ida < 1e-6, giro);
    await mas(pg, "espejo"); await pg.evaluate(() => { angulo = () => 90; }); await pg.setViewportSize({ width: 820, height: 1180 }); await pg.waitForTimeout(300);
    const g1 = await tr(pg); await pg.click('[data-acc="deshacer"]'); const g2 = await tr(pg);
    cierto("11 «Deshacer» tras girar la pantalla quita el espejo y conserva el giro", Math.abs(g1.r) > 1.5 && ["x", "y", "s", "r"].every(k => Math.abs(g1[k] - g2[k]) < 1e-6) && !(await pg.evaluate(() => A.espejo)), [g1, g2]);
    await pg.click("#c-salir"); await pg.waitForTimeout(300);
    // Borrar todas: pregunta, dice las fijadas y se deshace
    await pg.click("[data-op-foto]"); await pg.click("#of-fija"); await pg.waitForTimeout(300); await pg.click("#p-ajustes"); await pg.click("#set-borra");
    eq("11 borrar todas pregunta antes", [await pg.evaluate(() => FOTOS.length), /fijada/.test(await pg.locator("#set-borra-z").innerText())], [1, true]); await pg.waitForTimeout(300); await axe(pg, "confirmar borrado");
    await pg.click("#set-borra-no"); eq("11 «No borrar»", await pg.evaluate(() => FOTOS.length), 1);
    await pg.click("#set-borra"); await pg.click("#set-borra-si"); await pg.waitForTimeout(300); eq("11 borradas", await pg.evaluate(() => FOTOS.length), 0);
    await pg.click(".toast-b"); await pg.waitForTimeout(300); await pg.reload(); await pg.waitForSelector("[data-abre]"); eq("11 y recuperadas, también tras recargar", await pg.evaluate(() => [FOTOS.length, FOTOS[0].fija]), [1, true]);
    cierto("11 sin errores", errs.length === 0, errs); await ctx.close(); }
  { const { ctx, pg } = await nuevo(); await pg.goto(URL); await pg.waitForSelector("#p-foto");
    await pg.evaluate(() => { IDBObjectStore.prototype.put = () => { throw new DOMException("lleno", "QuotaExceededError"); }; });
    await pg.setInputFiles("#p-file", FOTO); await pg.waitForFunction(() => enCalco && camOK && CAPA); await pg.waitForTimeout(200);
    cierto("11 avisa si no se puede guardar", /No se ha podido guardar/.test(await pg.locator("#toast").innerText()), await pg.locator("#toast").innerText()); await ctx.close(); }
  // Una foto deformada con las «Esquinas» de la 3.0 se ve igual
  { const { ctx, pg, errs } = await nuevo(); await pg.goto(URL); await pg.click("#p-ejemplo"); await pg.waitForFunction(() => enCalco && camOK && CAPA);
    const d = await pg.evaluate(() => { const e = [[0.05, 0.08], [-0.06, 0.03], [0.02, -0.04], [0, 0.02]], w = BASE.width, h = BASE.height, M = matriz(), antes = ESQ0.map(([u, v], i) => aplica(M, (u - 0.5 + e[i][0]) * w, (v - 0.5 + e[i][1]) * h)); A.esq = e; migraEsq(); const D = matriz(); return Math.max(...ESQ0.map(([u, v], i) => lado(antes[i], aplica(D, (u - 0.5) * w, (v - 0.5) * h)))); });
    cierto("11 las esquinas de la 3.0 se conservan", d < 0.01, d);
    // Líneas de perspectiva
    await pg.evaluate(() => { A.papel = null; coloca(); }); await pg.click('[data-acc="mas"]'); await pg.click('[data-acc="persp"]'); await pg.waitForTimeout(300); await pg.click('[data-fugas="1"]');
    const F = () => pg.evaluate(() => { const f = fugas(); return f && { pts: f.pts, hor: f.hor, n: f.rayos.map(r => r.length), w: BASE.width, h: BASE.height }; });
    let f = await F(); cierto("11 un punto, en el centro de partida", Math.abs(f.pts[0][0]) < 1 && Math.abs(f.pts[0][1]) < 1 && f.n[0] === 12 && f.hor[2] === f.w / 2, f);
    const p = await pg.evaluate(() => puntasPantalla()); await pg.mouse.move(...p[1]); await pg.mouse.down(); await pg.mouse.move(p[1][0] + 20, p[1][1], { steps: 4 }); await pg.mouse.up();
    const m = await pg.evaluate(() => { const q = puntasPantalla(), x = ([a, b], [c, d], [e, g], [i, j]) => { const D = (a - c) * (g - j) - (b - d) * (e - i), A1 = a * d - b * c, B1 = e * j - g * i; return [(A1 * (e - i) - (a - c) * B1) / D, (A1 * (g - j) - (b - d) * B1) / D]; }; return [x(...q), aplica(matriz(), ...fugas().pts[0])]; });
    cierto("11 el punto de fuga está donde se cortan las dos líneas", lado2(m[0], m[1]) < 0.5, m);
    await pg.click('[data-acc="deshacer"]'); f = await F(); cierto("11 mover una línea se deshace", Math.abs(f.pts[0][0]) < 1, f);
    await pg.click('[data-fugas="2"]'); f = await F(); cierto("11 dos puntos, fuera de la foto, con su horizonte", f.pts.length === 0 && f.n.length === 2 && f.n.every(n => n > 7) && Math.abs(f.hor[1]) < 1, f);
    await pg.waitForTimeout(300); await axe(pg, "perspectiva"); eq("11 perspectiva, botones de 44 px", await pequenos(pg), []);
    cierto("11 bordes paralelos no dan error", await pg.evaluate(() => { const g = A.persp; A.persp = { n: 1, ver: true, seg: [[0.1, 0.2, 0.5, 0.2, 0.1, 0.7, 0.5, 0.7], g.seg[1]] }; const f = fugas(); A.persp = g; return f.rayos[0].length > 7 && f.rayos[0].flat().every(isFinite); }));
    await pg.click('[data-acc="listo"]'); await pg.click("#c-bloq"); await pg.click('[data-acc="etapas"]'); await pg.click('[data-acc="fugas"]'); eq("11 dibujando, se quitan y se ponen", await F(), null);
    cierto("11 sin errores", errs.length === 0, errs); await ctx.close(); }

  // 12 · Análisis de la 3.1: dibujos de líneas, etapas, aguadas, seguir donde estabas, vídeo guardado, miniaturas, lupa, nivel, buscar la hoja, comparar y copia
  { const { ctx, pg, errs } = await nuevo(); await ctx.addInitScript(() => { DeviceOrientationEvent.requestPermission = async () => "granted"; }); await pg.goto(URL); await pg.waitForSelector("#p-foto");
    const lista = () => pg.waitForFunction(() => enCalco && camOK && CAPA && (A.modo === "foto" || RES && RES.base === BASE_ID));
    // Diez rayas negras sobre blanco: antes salían veinte
    for (const g of [3, 6, 10]) {
      await pg.evaluate(async g => { const c = document.createElement("canvas"); c.width = 1600; c.height = 1200; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 1600, 1200); x.lineWidth = g; for (let i = 0; i < 10; i++) { x.beginPath(); x.moveTo(150 + i * 140, 100); x.lineTo(150 + i * 140, 1100); x.stroke(); } await abreArchivo(new File([await aBlob(c, "image/png")], "plantilla.png", { type: "image/png" }), false); }, g); await lista();
      const c = await pg.evaluate(() => { const c = compone(RES, "negro", 1), d = c.getContext("2d").getImageData(0, 600, c.width, 1).data, X = []; let on = false; for (let i = 3; i < d.length; i += 4) { const s = d[i] > 100; if (s && !on) X.push((i - 3) / 4); on = s; } return { lineal: A.lineal, n: RES.trazos.lon.length, X, svg: (svgLineas().match(/M/g) || []).length }; });
      cierto(`12 raya de ${g} puntos: una línea por trazo, en su centro, también en el SVG`, c.lineal && c.n === 10 && c.svg === 10 && c.X.length === 10 && c.X.every((x, i) => Math.abs(x - 150 - i * 140) < 3), c);
      if (g === 6) { await pg.click("#c-bloq"); eq("12 una plantilla no tiene etapas", [await pg.locator("#c-etapa-t b").innerText(), await pg.locator('[data-acc="sig"]').count()], ["Líneas", 0]); await pg.focus("#c-desbloq"); await pg.keyboard.press("Enter");
        await mas(pg, "lineas", true); await pg.waitForTimeout(200); await toca(pg, '[data-acc="lineal"]'); eq("12 se puede decir que no es una plantilla", await pg.evaluate(() => [A.lineal, RES.trazos.lon.length]), [false, 10]); await pg.click('[data-acc="listo"]'); }
      await pg.click("#c-salir"); await pg.waitForTimeout(200);
    }
    await pg.setInputFiles("#p-file", TEXTURA); await lista(); eq("12 una foto no es una plantilla", await pg.evaluate(() => A.lineal), false);
    const k0 = await pg.evaluate(async () => { const f = FOTOS[0], i = await createImageBitmap(f.mini); return [i.width, i.height, f.mini.size < 30000]; }); eq("12 miniatura pequeña", k0, [192, 192, true]);
    // Etapas con «Siguiente»
    const ve = []; await pg.click("#c-bloq"); await pg.waitForFunction(() => A.vista === "encaje" && RES.det === 2); ve.push(await pg.locator("#c-etapa-t b").innerText());
    const c0 = await tr(pg); for (let i = 0; i < 3; i++) { await toca(pg, '[data-acc="sig"]'); ve.push(await pg.locator("#c-etapa-t b").innerText()); }
    eq("12 las cuatro etapas, en orden y sin mover la foto", [ve, await tr(pg)], [["1 de 4 · Encaje", "2 de 4 · Contornos", "3 de 4 · Detalle", "4 de 4 · Sombras"], c0]); await axe(pg, "sombras al dibujar");
    // Aguadas: cada una cubre menos que la anterior y la primera, lo mismo que todas
    const ag = []; for (const k of [0, 1, 2]) { await toca(pg, `[data-agu="${k}"]`); ag.push(await capa(pg)); } cierto("12 aguadas, de más a menos papel cubierto", Math.abs(ag[0] - ag[1]) < 0.01 && ag[2] < ag[1] - 0.1 && ag[2] > 0.05, ag);
    await toca(pg, '[data-acc="ant"]'); eq("12 etapa anterior", await pg.evaluate(() => A.vista), "detalle");
    await toca(pg, '[data-acc="verfoto"]'); eq("12 «Ver foto» y volver", [await pg.locator("#c-etapa-t b").innerText(), await pg.locator(".c-sig").innerText()], ["Foto", "Volver a\nDetalle"]); await toca(pg, '[data-acc="volver"]'); eq("12 vuelve a su etapa", await pg.evaluate(() => A.vista), "detalle");
    // Lupa: el grueso en la pantalla no crece
    const gr = () => pg.evaluate(() => ({ z: CAPA_Z, an: CAPA.width / BASE.width })); await pg.click('[data-acc="lupa"]'); await pg.click('[data-acc="lupa"]'); const lz = await gr(); await pg.click('[data-acc="lupa"]'); const l1 = await gr(); cierto("12 con la lupa, línea fina y más nítida", lz.z === 3 && lz.an > 1.5 && l1.z === 1 && l1.an === 1, [lz, l1]);
    // Comparar
    await pg.click('[data-acc="etapas"]'); await pg.click('[data-acc="comparar"]'); eq("12 comparar para la imagen", await pg.evaluate(() => [video.paused, COMP]), [true, "dos"]); await axe(pg, "comparar");
    await pg.click('[data-comp="dibujo"]'); await pg.waitForTimeout(100); const pin = () => pg.evaluate(() => { const d = ctx.getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 3; i < d.length; i += 400) if (d[i]) n++; return n; }); eq("12 «Tu dibujo» quita la foto", await pin(), 0);
    await pg.click('[data-comp="foto"]'); await pg.waitForTimeout(100); cierto("12 «La foto» la enseña entera", await pin() > 500); await pg.click('[data-acc="seguir"]'); await pg.waitForTimeout(150); eq("12 al seguir, la cámara sigue", await pg.evaluate(() => [video.paused, COMP]), [false, ""]);
    // El sistema cierra la app a mitad de dibujo, con el vídeo en marcha
    await pg.click('[data-acc="video"]'); await pg.waitForTimeout(2600); const nv = await pg.evaluate(() => VID.fr.length); const q0 = await enCam(pg);
    await pg.reload(); await pg.waitForFunction(() => enCalco && bloqueado && camOK); await pg.waitForTimeout(400);
    const v = await pg.evaluate(() => [A.nombre, A.vista, VID.on, VID.fr.length]); cierto("12 al volver a abrir, sigue dibujando en la misma etapa y con el vídeo", v[0] === "foto-textura" && v[1] === "detalle" && v[2] && nv >= 2 && v[3] >= nv, [v, nv]); cierto("12 y con el mismo encaje", cerca(await enCam(pg), q0));
    // Movimiento: los avisos del sensor, simulados
    const incl = (b, g, n) => pg.evaluate(async ([b, g, n]) => { for (let i = 0; i < n; i++) { dispatchEvent(new DeviceOrientationEvent("deviceorientation", { alpha: 0, beta: b, gamma: g })); await new Promise(r => setTimeout(r, 40)); } }, [b, g, n]);
    await pg.focus("#c-desbloq"); await pg.keyboard.press("Enter"); await pg.click("#c-nivel"); await incl(1, 0, 20); eq("12 nivel encendido", await pg.evaluate(() => [PREF.nivel, SEN.on]), [true, true]); await pg.click("#c-bloq");
    await pg.waitForTimeout(1500); await incl(1, 0, 12); eq("12 quieto no avisa", await pg.locator("#c-mov").isVisible(), false); await incl(4, 1, 8); await incl(1, 0, 20); eq("12 un toque corto no avisa", await pg.locator("#c-mov").isVisible(), false);
    await incl(5, 0, 45); eq("12 si se inclina y se queda, avisa", await pg.locator("#c-mov").isVisible(), true); await axe(pg, "aviso de movimiento"); await pg.click('[data-acc="movido"]'); eq("12 aviso cerrado", await pg.locator("#c-mov").isVisible(), false);
    await pg.focus("#c-desbloq"); await pg.keyboard.press("Enter"); await incl(6, 0, 40); eq("12 nivel: inclinado 6°", await pg.locator("#c-nivel").innerText(), "6°"); await incl(0.4, 0, 40); eq("12 nivel: plano", await pg.locator("#c-nivel").innerText(), "Plano"); await axe(pg, "nivel"); eq("12 colocar, botones de 44 px", await pequenos(pg), []);
    // Vídeo: salir, borrar
    await pg.click("#c-salir"); await pg.waitForTimeout(500); await pg.keyboard.press("Escape"); await pg.reload(); await pg.waitForTimeout(700); eq("12 al salir ya no se reanuda y el vídeo sigue guardado", await pg.evaluate(() => [enCalco, VID.on, VID.fr.length > 1]), [false, false, true]);
    await pg.click("#p-ajustes"); await pg.click("#vid-borra"); await pg.waitForTimeout(200); eq("12 imágenes del vídeo borradas de verdad", await pg.evaluate(async () => [VID.fr.length, (await DV.todas()).length]), [0, 0]);
    // Copia: guardar, borrar todo y recuperar
    const antes = await pg.evaluate(() => FOTOS.map(f => [f.id, f.nombre, f.tr, f.vista, f.blob.size]));
    const [des] = await Promise.all([pg.waitForEvent("download"), pg.click("#set-copia")]); const fich = await des.path(); cierto("12 nombre de la copia", /^Calco - copia \d{4}-\d\d-\d\d\.json$/.test(des.suggestedFilename()), des.suggestedFilename());
    await pg.waitForTimeout(200); await pg.click("#p-ajustes"); await pg.click("#set-borra"); await pg.click("#set-borra-si"); await pg.waitForTimeout(300);
    await pg.setInputFiles("#set-lee-f", { name: "copia.json", mimeType: "application/json", buffer: fs.readFileSync(fich) }); await pg.waitForFunction(n => FOTOS.length === n, antes.length); await pg.reload(); await pg.waitForSelector("[data-abre]");
    eq("12 la copia devuelve las fotos con su encaje", await pg.evaluate(() => FOTOS.map(f => [f.id, f.nombre, f.tr, f.vista, f.blob.size])), antes);
    await pg.click("#p-ajustes"); await pg.setInputFiles("#set-lee-f", { name: "x.json", mimeType: "application/json", buffer: Buffer.from('{"a":1}') }); await pg.waitForTimeout(150); cierto("12 rechaza lo que no es una copia", /no es una copia/.test(await pg.locator("#toast").innerText()));
    await pg.setInputFiles("#set-lee-f", { name: "x.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ app: "calco", fotos: [{ id: 'f1"><img src=x>', blob: "data:image/png;base64,AAAA" }, { id: "f9", blob: "data:text/html;base64,AAAA" }] })) }); await pg.waitForTimeout(200); cierto("12 y las fotos estropeadas", /2 no se han podido leer/.test(await pg.locator("#toast").innerText()) && await pg.evaluate(() => FOTOS.length) === antes.length, await pg.locator("#toast").innerText());
    cierto("12 sin errores", errs.length === 0, errs); await ctx.close(); }
  // Buscar la hoja: una hoja clara en perspectiva sobre una mesa, puesta en lugar de la cámara
  { const { ctx, pg, errs } = await nuevo(); await pg.goto(URL); await pg.click("#p-ejemplo"); await pg.waitForFunction(() => camOK && CAPA); await esq(pg);
    const f = await pg.evaluate(async () => {
      const c = document.createElement("canvas"); c.width = 1080; c.height = 1920; const x = c.getContext("2d"), Q = [[260, 400], [800, 380], [850, 1230], [220, 1260]]; let s = 7; const az = () => (s = s * 16807 % 2147483647) / 2147483647;
      x.fillStyle = "#6b5a48"; x.fillRect(0, 0, 1080, 1920); for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(${az() > 0.5 ? "255,240,220" : "0,0,0"},.12)`; x.fillRect(0, az() * 1920, 1080, 2 + az() * 9); }
      x.fillStyle = "#e6e2da"; x.beginPath(); Q.forEach(p => x.lineTo(...p)); x.fill(); x.fillStyle = "#9c7a63"; x.beginPath(); x.ellipse(860, 900, 150, 50, 0.4, 0, 7); x.fill();
      const st = c.captureStream(5); video.srcObject = st; await video.play(); for (let i = 0; i < 40 && video.videoWidth !== 1080; i++) { x.fillRect(0, 0, 1, 1); await new Promise(r => setTimeout(r, 100)); }
      ajustaVista(false); buscaHoja(); const z = Math.max(W / 1080, H / 1920); return { d: hojaPantalla().map(([a, b], i) => Math.hypot(a - W / 2 - (Q[i][0] - 540) * z, b - H / 2 - (Q[i][1] - 960) * z)), w: video.videoWidth };
    });
    cierto("12 «Buscar» encuentra las cuatro esquinas (a menos de 4 px)", f.w === 1080 && f.d.every(v => v < 4), f);
    const q = await pg.evaluate(async () => { const c = document.createElement("canvas"); c.width = 1080; c.height = 1920; const x = c.getContext("2d"), antes = JSON.stringify(A.papel.q); x.fillStyle = "#6b5a48"; x.fillRect(0, 0, 1080, 1920); const st = c.captureStream(5); video.srcObject = st; await video.play(); for (let i = 0; i < 6; i++) { x.fillRect(0, 0, 1, 1); await new Promise(r => setTimeout(r, 100)); } buscaHoja(); return [antes === JSON.stringify(A.papel.q), $("#toast").textContent]; });
    cierto("12 sin hoja, lo dice y no cambia nada", q[0] && /No encuentro/.test(q[1]), q); cierto("12 sin errores al buscar", errs.length === 0, errs); await ctx.close(); }

  // 10 · Ningún botón corta su texto ni queda fuera del panel, en todos los tamaños y con cada panel abierto
  for (const [w, h] of [[375, 667], [390, 844], [430, 932], [844, 390], [820, 1180], [1180, 820]]) {
    const { ctx, pg } = await nuevo({ viewport: { width: w, height: h } }); await pg.goto(URL); await pg.click("#p-ejemplo"); await pg.waitForSelector("#calco:not([hidden])"); await esperaCapa(pg, 0);
    const mal = () => pg.evaluate(() => { const P = document.querySelector(bloqueado ? "#c-tira" : "#c-panel"), p = P.getBoundingClientRect(); return [...P.querySelectorAll("button")].filter(b => { const r = document.createRange(); r.selectNodeContents(b.lastChild); const a = r.getBoundingClientRect(), c = b.getBoundingClientRect(); return a.left < c.left - 0.6 || a.right > c.right + 0.6 || a.bottom > c.bottom + 0.6 || c.bottom > p.bottom + 1 || c.top < p.top - 1; }).map(b => b.textContent.trim()); });
    eq(`10 ${w}×${h} colocar`, await mal(), []);
    await mas(pg, "lineas", true); await pg.waitForTimeout(200); await pg.click('[data-vista="sombras"]'); await pg.click('[data-vista="contornos"]'); eq(`10 ${w}×${h} ajustar`, await mal(), []);
    await pg.click('[data-acc="listo"]'); await esq(pg); eq(`10 ${w}×${h} esquinas`, await mal(), []); await pg.click('[data-acc="listo"]');
    await pg.evaluate(() => { A.persp = { n: 2, ver: true, seg: PERSP0[2] }; sub("persp"); }); eq(`10 ${w}×${h} perspectiva`, await mal(), []); await pg.click('[data-acc="listo"]'); await pg.click("#c-bloq"); await pg.click('[data-acc="lupa"]'); eq(`10 ${w}×${h} dibujar`, await mal(), []);
    await pg.evaluate(() => { A.persp = { n: 2, ver: true, seg: PERSP0[2] }; }); await pg.click('[data-acc="etapas"]'); eq(`10 ${w}×${h} ayudas`, await mal(), []);
    await pg.evaluate(() => { A.tonos = 5; cambiaVista("sombras"); A.tonos = 5; pintaPanel(); }); eq(`10 ${w}×${h} sombras con ayudas`, await mal(), []); eq(`10 ${w}×${h} dibujar, 44 px`, await pequenos(pg), []);
    await pg.waitForFunction(() => camOK); await pg.click('#c-tira [data-acc="comparar"] >> nth=0'); eq(`10 ${w}×${h} comparar`, await mal(), []); await pg.click('[data-acc="seguir"]');
    await ctx.close(); }

  // 8 · Sin conexión: la app abre y calcula las líneas desde la copia guardada
  { const { ctx, pg } = await nuevo(); await pg.goto(URL); await pg.waitForSelector("#p-foto");
    await pg.evaluate(() => navigator.serviceWorker.ready); await pg.reload(); await pg.waitForTimeout(500);
    await ctx.setOffline(true); await pg.reload(); await pg.waitForSelector("#p-foto", { timeout: 6000 });
    cierto("8 abre sin conexión", await pg.locator("#p-ejemplo").isVisible());
    await pg.click("#p-ejemplo"); await pg.waitForSelector("#calco:not([hidden])"); await esperaCapa(pg, 0);
    await mas(pg, "lineas", true); await pg.waitForTimeout(200); await toca(pg, '[data-vista="lapiz"]'); cierto("8 calcula sin conexión", (await capa(pg)) > 0.005);
    await ctx.close(); }

  await br.close(); srv.close();
  console.log(`${ok} comprobaciones correctas, ${fallos.length} fallos`);
  fallos.forEach(f => console.log("  ✗ " + f));
  process.exit(fallos.length ? 1 : 0);
})().catch(e => { console.error(e); fallos.forEach(f => console.log("  ✗ " + f)); process.exit(1); });
