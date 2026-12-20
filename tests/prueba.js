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
const FOTO = path.join(__dirname, "foto-prueba.jpg");

(async () => {
  try { cp.execFileSync("node", [path.join(ROOT, "herramientas/sellar.js"), "--comprobar"], { stdio: "pipe" }); ok++; } catch (e) { fallos.push("sellado: " + String(e.stderr || e.message)); }
  await new Promise(r => srv.listen(0, r));
  const URL = `http://localhost:${srv.address().port}/`;
  const args = ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"];
  const br = await chromium.launch({ executablePath: process.env.CHROME || undefined, args });
  const nuevo = async (o = {}, b = br) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, locale: "es-ES", permissions: b === br ? ["camera"] : [], ...o });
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
  const sale = pg => pg.evaluate(() => [...document.querySelectorAll("body *")].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !e.closest(".c-herr"); }).map(e => e.id || e.className || e.tagName).slice(0, 5));
  const capa = pg => pg.evaluate(() => { if (!CAPA) return null; const d = CAPA.getContext("2d").getImageData(0, 0, CAPA.width, CAPA.height).data; let n = 0, t = 0; for (let i = 3; i < d.length; i += 16) { t++; if (d[i] > 60) n++; } return n / t; });

  // 1 · Portada: sin errores, accesible en claro y oscuro, con Ajustes abierto, y nada se sale con letra «Muy grande»
  { const { ctx, pg, errs } = await nuevo(); await pg.goto(URL); await pg.waitForSelector("#p-foto");
    cierto("1 sin errores", errs.length === 0, errs);
    cierto("1 título", /Calco/.test(await pg.locator("h1").innerText()));
    cierto("1 tres pasos", await pg.locator("main .steps-list li").count() === 4);
    eq("1 botones de 44 px", await pequenos(pg), []);
    await axe(pg, "portada claro");
    await pg.click("#p-ajustes"); await pg.waitForSelector("#sheet .sheet");
    eq("1 Ajustes en orden", await pg.locator("#sheet .set h2").allInnerTexts(), ["Apariencia", "Instalar en el móvil", "Acerca de", "Aviso", "Versión", "Datos"]);
    await pg.click('[data-theme-set="dark"]');
    eq("1 tema oscuro", await pg.evaluate(() => document.documentElement.dataset.theme), "dark");
    await axe(pg, "ajustes oscuro");
    await pg.click('[data-fsz="1.3"]'); await pg.keyboard.press("Escape");
    eq("1 con «Muy grande» nada se sale", await sale(pg), []);
    await axe(pg, "portada oscuro");
    await ctx.close(); }

  // 2 · Ejemplo: se abre la pantalla de calcar con la cámara; modos, panel y accesibilidad
  { const { ctx, pg, errs } = await nuevo(); await pg.goto(URL); await pg.waitForSelector("#p-ejemplo");
    await pg.click("#p-ejemplo"); await pg.waitForSelector("#calco:not([hidden])");
    await pg.waitForFunction(() => document.querySelector("#cam").videoWidth > 0, null, { timeout: 8000 });
    cierto("2 cámara encendida", !(await pg.locator("#calco").getAttribute("class") || "").includes("sin-cam"));
    eq("2 la portada no se ve", await pg.locator("#app").isVisible(), false);
    const alto = await pg.evaluate(() => document.querySelector("#c-panel").getBoundingClientRect().height);
    cierto("2 los controles no pasan de un tercio de la pantalla", alto <= 844 / 3 + 1, alto);
    eq("2 botones de 44 px", await pequenos(pg), []);
    eq("2 nada se sale por la derecha", await sale(pg), []);
    const lap = await capa(pg); cierto("2 «A lápiz» dibuja líneas, no todo", lap > 0.005 && lap < 0.45, lap);
    await pg.click('[data-modo="contorno"]'); await pg.waitForTimeout(150);
    const con = await capa(pg); cierto("2 «Contornos» dibuja líneas", con > 0.005 && con < 0.35, con);
    await pg.fill("#c-gro", "5"); await pg.dispatchEvent("#c-gro", "input"); await pg.waitForTimeout(400);
    const con5 = await capa(pg); cierto("2 más grosor, más línea", con5 > con, [con, con5]);
    await pg.click('[data-modo="foto"]'); await pg.waitForTimeout(100);
    eq("2 «Foto» la enseña entera", await capa(pg), 1);
    eq("2 en «Foto» no hay Detalle", await pg.locator("#c-det").count(), 0);
    await pg.fill("#c-op", "80"); await pg.dispatchEvent("#c-op", "input");
    eq("2 transparencia guardada", await pg.evaluate(() => PREF.op), 80);
    await pg.click("#c-grid"); eq("2 cuadrícula 3 × 3", await pg.evaluate(() => PREF.grid), 3);
    cierto("2 el botón dice la cuadrícula", /3 × 3/.test(await pg.locator("#c-grid").innerText()));
    await pg.click("#c-esp"); eq("2 espejo", await pg.locator("#c-esp").getAttribute("aria-pressed"), "true");
    await pg.click("#c-parp"); eq("2 parpadeo", await pg.locator("#c-parp").getAttribute("aria-pressed"), "true"); await pg.click("#c-parp");
    await axe(pg, "pantalla de calcar");
    // Ocultar y mostrar controles
    await pg.click("#c-ocultar"); cierto("2 controles ocultos", await pg.locator("#c-mostrar").isVisible());
    const altoMin = await pg.evaluate(() => document.querySelector("#c-panel").getBoundingClientRect().height);
    cierto("2 plegado ocupa poco", altoMin < 90, altoMin);
    await pg.click("#c-mostrar"); cierto("2 controles de vuelta", await pg.locator("#c-op").isVisible());
    cierto("2 sin errores", errs.length === 0, errs);
    await pg.click("#c-salir"); await pg.waitForSelector("#p-foto");
    eq("2 al salir se apaga la cámara", await pg.evaluate(() => !!document.querySelector("#cam").srcObject), false);
    await ctx.close(); }

  // 3 · Gestos: arrastrar mueve; bloqueada no se mueve; desbloquear con Intro; flechas del teclado
  { const { ctx, pg } = await nuevo(); await pg.goto(URL); await pg.click("#p-ejemplo"); await pg.waitForSelector("#calco:not([hidden])");
    const tr = () => pg.evaluate(() => Object.assign({}, PREF.tr));
    await pg.mouse.move(195, 400); await pg.mouse.down(); await pg.mouse.move(255, 430, { steps: 5 }); await pg.mouse.up();
    let t = await tr(); cierto("3 arrastrar mueve la foto", Math.abs(t.x - 60) < 2 && Math.abs(t.y - 30) < 2, t);
    await pg.mouse.move(195, 400); await pg.mouse.wheel(0, -300); await pg.waitForTimeout(50);
    cierto("3 la rueda la agranda", (await tr()).s > 1.2);
    await pg.click("#c-bloq"); cierto("3 bloqueada: sin controles", !(await pg.locator("#c-panel").isVisible()));
    cierto("3 bloqueada: botón de desbloquear", await pg.locator("#c-desbloq").isVisible());
    const antes = await tr();
    await pg.mouse.move(195, 300); await pg.mouse.down(); await pg.mouse.move(100, 200, { steps: 5 }); await pg.mouse.up();
    eq("3 bloqueada no se mueve", await tr(), antes);
    await pg.click("#c-desbloq"); cierto("3 un toque no desbloquea", await pg.locator("#c-desbloq").isVisible());
    await pg.focus("#c-desbloq"); await pg.keyboard.press("Enter");
    cierto("3 Intro desbloquea", await pg.locator("#c-panel").isVisible());
    await pg.focus("#lienzo"); const x0 = (await tr()).x; await pg.keyboard.press("ArrowRight");
    eq("3 flecha mueve 8 px", Math.round((await tr()).x - x0), 8);
    await pg.click("#c-centrar"); eq("3 centrar", await tr(), { x: 0, y: 0, s: 1, r: 0 });
    await pg.click("#c-girar"); cierto("3 girar 90°", Math.abs((await tr()).r - Math.PI / 2) < 1e-6);
    await ctx.close(); }

  // 4 · Foto propia: se abre, se guarda y al volver se puede seguir con ella, en el mismo sitio
  { const { ctx, pg, errs } = await nuevo(); await pg.goto(URL); await pg.waitForSelector("#p-foto");
    await pg.setInputFiles("#p-file", FOTO); await pg.waitForSelector("#calco:not([hidden])");
    eq("4 nombre de la foto", await pg.evaluate(() => NOMBRE), "foto-prueba");
    eq("4 tamaño de trabajo", await pg.evaluate(() => [BASE.width, BASE.height]), [1000, 750]);
    await pg.mouse.move(195, 400); await pg.mouse.down(); await pg.mouse.move(215, 400, { steps: 3 }); await pg.mouse.up();
    await pg.waitForTimeout(600);
    await pg.reload(); await pg.waitForSelector("#p-ultima", { timeout: 5000 });
    cierto("4 «Seguir con la última foto»", /foto-prueba/.test(await pg.locator("#p-ultima").innerText()));
    await pg.click("#p-ultima"); await pg.waitForSelector("#calco:not([hidden])");
    cierto("4 conserva el sitio de la foto", Math.abs(await pg.evaluate(() => PREF.tr.x) - 20) < 2);
    // Cambiar de foto desde la pantalla de calcar
    await pg.setInputFiles("#c-file", FOTO); await pg.waitForTimeout(300);
    eq("4 otra foto, centrada", await pg.evaluate(() => PREF.tr.x), 0);
    await pg.click("#c-salir"); await pg.click("#p-ajustes"); await pg.click("#set-borra");
    cierto("4 borrar la foto guardada", (await pg.locator("#p-ultima").count()) === 0);
    // Un archivo que no es imagen
    await pg.keyboard.press("Escape");
    await pg.setInputFiles("#p-file", { name: "nota.txt", mimeType: "text/plain", buffer: Buffer.from("hola") });
    cierto("4 aviso si no es imagen", /no es una imagen/.test(await pg.locator("#toast").innerText()));
    cierto("4 sin errores", errs.length === 0, errs);
    await ctx.close(); }

  // 5 · Sin permiso de cámara: aviso y seguir sin cámara
  { const br2 = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ["--use-fake-device-for-media-stream", "--deny-permission-prompts"] });
    const { ctx, pg } = await nuevo({}, br2); await pg.goto(URL); await pg.click("#p-ejemplo");
    await pg.waitForSelector("#c-aviso:not([hidden])", { timeout: 8000 });
    cierto("5 explica el permiso", /permiso|cámara/i.test(await pg.locator("#c-aviso").innerText()));
    cierto("5 fondo blanco sin cámara", (await pg.locator("#calco").getAttribute("class")).includes("sin-cam"));
    await axe(pg, "sin cámara");
    await pg.click("#c-sincam"); cierto("5 se puede seguir", await pg.locator("#c-aviso").isHidden());
    await ctx.close(); await br2.close(); }

  // 6 · Horizontal en el móvil: los controles van a la derecha y dejan la foto a la vista
  { const { ctx, pg } = await nuevo({ viewport: { width: 844, height: 390 } }); await pg.goto(URL); await pg.click("#p-ejemplo"); await pg.waitForSelector("#calco:not([hidden])");
    const r = await pg.evaluate(() => { const b = document.querySelector("#c-panel").getBoundingClientRect(); return { w: b.width, h: b.height }; });
    cierto("6 panel a la derecha, como mucho el 45 %", r.w <= 844 * 0.45 + 1, r);
    eq("6 botones de 44 px", await pequenos(pg), []);
    await ctx.close(); }

  // 7 · Sin conexión: la app abre desde la copia guardada
  { const { ctx, pg } = await nuevo(); await pg.goto(URL); await pg.waitForSelector("#p-foto");
    await pg.evaluate(() => navigator.serviceWorker.ready); await pg.reload(); await pg.waitForTimeout(500);
    await ctx.setOffline(true); await pg.reload(); await pg.waitForSelector("#p-foto", { timeout: 6000 });
    cierto("7 abre sin conexión", await pg.locator("#p-ejemplo").isVisible());
    await ctx.close(); }

  await br.close(); srv.close();
  console.log(`${ok} comprobaciones correctas, ${fallos.length} fallos`);
  fallos.forEach(f => console.log("  ✗ " + f));
  process.exit(fallos.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
