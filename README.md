# Calco · Dibuja una foto mirando la cámara

© 2026 **Carlos Moreno Otto**. Todos los derechos reservados (ver [LICENSE](LICENSE)).

App para dibujar del natural con ayuda, como Da Vinci Eye o Camera Lucida: pones el móvil quieto sobre el papel (en un vaso, unos libros o un trípode), eliges una foto y la pantalla enseña la cámara con la foto encima, medio transparente. Dibujas en el papel mirando la pantalla y siguiendo sus líneas. Pensada para urban sketching.

- **La foto encima de la cámara**, con su opacidad. Un dedo la mueve; dos cambian el tamaño y la giran (en el ordenador, rueda y flechas). Se coloca sola en el hueco que dejan los controles. «Bloquear» la deja quieta y deja a mano la opacidad, «Ver papel» y el parpadeo; se desbloquea manteniendo pulsado. Si se gira la pantalla, la foto conserva su tamaño y gira con la imagen de la cámara.
- **Foto a líneas**: «Foto», «A lápiz», «Contornos» y «Manchas» (2 a 5 tonos planos). Antes de buscar las líneas, la foto se alisa respetando los bordes (filtro bilateral) y después se borran los trozos sueltos, para que la textura (adoquines, hojas, ruido) no llene el dibujo. Los contornos siguen el método de Canny (Sobel, adelgazado y umbral doble). Se calculan en segundo plano (`trabajo.js` con `lineas.js`), guardando los pasos para que cambiar el grosor sea rápido. Línea doble (oscura con borde claro), negra o blanca.
- **Ayudas, todas a la vista**: «Ver papel», parpadeo, cuadrícula de 3, 4, 6 u 8 casillas, marcas en las esquinas, espejo, color de la línea, girar 90°, centrar, otra foto y «Más»: por etapas (encaje, contornos, detalle y sombras), recortar con la forma de la hoja, elegir cámara y linterna (si el navegador lo permite) y guardar o imprimir las líneas. Zoom si la cámara lo ofrece. Pantalla siempre encendida mientras se calca; si el sistema corta la cámara, se vuelve a encender sola.
- Las seis últimas fotos se guardan en el móvil (IndexedDB), cada una con su sitio, su modo, sus ajustes y su recorte.

Se publica con GitHub Pages: https://indalo-apps.github.io/calco/

Para sacar una versión nueva: subir el número en `<meta name="app-version">` (index.html) y en `VERSION` (app.js), añadir sus novedades en `NOVEDADES` (app.js) y ejecutar `node herramientas/sellar.js`, que pone la huella `?r=` en index.html, el nombre de la caché y la lista de archivos en sw.js y el número en `version.json`. Las pruebas fallan si algo está sin sellar. La app no se actualiza mientras se está calcando.

## Archivos
`index.html` (la página), `app.css` (estilos), `app.js` (lógica, textos y novedades), `lineas.js` (cálculo de las líneas), `trabajo.js` (lo calcula en segundo plano), `sw.js` (sin conexión), `herramientas/` (sellado e iconos) y `tests/` (pruebas).

## Pruebas
```
npm i playwright axe-core   (una vez)
node tests/prueba.js
```
Prueba con una cámara falsa: portada y Ajustes (axe en claro y oscuro, letra «Muy grande» que crece también en los botones, «atrás»), la pantalla de calcar (los cuatro modos, mandos − y +, opacidad, ayudas enteras a la vista, panel de un tercio como mucho, botones de 44 px, la foto encima de los controles), gestos, bloqueo con su tira y «atrás» bloqueada, varias fotos con su sitio (el ejemplo no lo pisa), la foto de la 1.0, sin permiso de cámara, horizontal y giro de pantalla, una foto con textura (`foto-textura.jpg`, propia), guardar, recortar, etapas y sin conexión.

## Autores
Carlos Moreno Otto.

## Fuentes
La idea es la de la cámara lúcida (William Hyde Wollaston, 1806). Contornos según J. Canny, «A Computational Approach to Edge Detection» (1986); alisado bilateral según C. Tomasi y R. Manduchi (1998). Código, iconos, dibujos y ejemplo propios. No se usan tipos de letra ni librerías de terceros.

## Licencia
Todos los derechos reservados. Se permite usar la app publicada con fines personales; no se permite copiar, modificar ni distribuir el código o los contenidos sin autorización del autor. Texto completo en [LICENSE](LICENSE).

## Aviso
Calco es una ayuda para dibujar. «A lápiz», «Contornos» y «Manchas» se calculan solos y pueden perder o inventar líneas. La imagen de la cámara no se graba ni se envía; las últimas fotos se guardan solo en el móvil.
