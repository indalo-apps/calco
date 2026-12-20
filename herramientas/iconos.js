// © 2026 Carlos Moreno Otto. Todos los derechos reservados.
// Genera los iconos y og.png con sharp:  node herramientas/iconos.js
const sharp = require("sharp"), fs = require("fs"), path = require("path");
const RAIZ = path.join(__dirname, "..");
const FONDO = "#1f5f6e", PAPEL = "#f7f2e6", TINTA = "#1d2a2e", CLARO = "#9fc9d1", MADERA = "#e7b36a";
// Una hoja con una casa a medio calcar (trazo continuo y trazo de puntos) y un lápiz
const motivo = (k = 1) => `<g transform="translate(512 512) scale(${k}) translate(-512 -512)">
  <g transform="rotate(-6 512 520)">
    <rect x="200" y="210" width="560" height="620" rx="26" fill="${PAPEL}"/>
    <g fill="none" stroke="${TINTA}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round">
      <path d="M300 690V470l180-140"/>
      <path d="M430 690V580h100v110"/>
      <path d="M270 690h260"/>
    </g>
    <g fill="none" stroke="${CLARO}" stroke-width="22" stroke-linecap="round" stroke-dasharray="1 46">
      <path d="M480 330l180 140v220H530"/>
    </g>
  </g>
  <g transform="rotate(38 700 640)">
    <rect x="660" y="300" width="84" height="420" rx="10" fill="${MADERA}"/>
    <rect x="660" y="300" width="84" height="60" rx="10" fill="#c8664a"/>
    <path d="M660 720h84l-42 110z" fill="#d9a877"/>
    <path d="M686 788h32l-16 42z" fill="${TINTA}"/>
  </g>
</g>`;
const icono = (k, relleno = true) => `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${relleno ? `<rect width="1024" height="1024" fill="${FONDO}"/>` : ""}${motivo(k)}</svg>`;
(async () => {
  const w = (n, buf) => fs.writeFileSync(path.join(RAIZ, n), buf);
  const png = (svg, s) => sharp(Buffer.from(svg)).resize(s, s).png().toBuffer();
  for (const [n, s] of [["icon-1024.png", 1024], ["icon-512.png", 512], ["icon-192.png", 192], ["apple-touch-icon.png", 180], ["icon-167.png", 167], ["icon-152.png", 152], ["favicon-32.png", 32]]) w(n, await png(icono(0.92), s));
  w("icon-maskable-512.png", await png(icono(0.74), 512));
  const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="${FONDO}"/>
    <g transform="translate(20 20) scale(.58)">${motivo(1)}</g>
    <text x="610" y="280" font-family="DejaVu Sans, Arial, sans-serif" font-weight="700" font-size="130" fill="${PAPEL}">Calco</text>
    <text x="614" y="360" font-family="DejaVu Sans, Arial, sans-serif" font-size="40" fill="${PAPEL}">Dibuja una foto</text>
    <text x="614" y="410" font-family="DejaVu Sans, Arial, sans-serif" font-size="40" fill="${PAPEL}">mirando la cámara</text>
    <text x="614" y="480" font-family="DejaVu Sans, Arial, sans-serif" font-size="26" fill="${CLARO}">Foto, lápiz o contornos. Sin registrarte.</text></svg>`;
  w("og.png", await sharp(Buffer.from(og)).png().toBuffer());
  console.log("iconos listos");
})();
