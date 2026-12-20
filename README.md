# Calco · Dibuja una foto mirando la cámara

© 2026 **Carlos Moreno Otto**. Todos los derechos reservados (ver [LICENSE](LICENSE)).

App para dibujar del natural con ayuda, como Da Vinci Eye o Camera Lucida: pones el móvil quieto sobre el papel (en un vaso, unos libros o un trípode), eliges una foto y la pantalla enseña la cámara con la foto encima, medio transparente. Dibujas en el papel mirando la pantalla y siguiendo sus líneas. Pensada para urban sketching.

- **La foto encima de la cámara**, con transparencia. Un dedo la mueve; dos cambian el tamaño y la giran (en el ordenador, rueda y flechas). «Bloquear» la deja quieta; se desbloquea manteniendo pulsado.
- **Foto a líneas**: «Foto», «A lápiz» (sobreexposición del gris con su negativo desenfocado) o «Contornos» (gradiente de Sobel, adelgazado y umbral doble, como el detector de Canny), con mandos de detalle y grosor y línea negra o blanca.
- **Ayudas**: cuadrícula de 3, 4, 6 u 8 casillas, espejo, parpadeo, «Ver mi papel» (mantener pulsado), girar 90°, centrar, ocultar los controles y pantalla siempre encendida mientras se calca.
- La última foto se guarda en el móvil (IndexedDB), con su tamaño y su sitio, para seguir otro día.

Se publica con GitHub Pages: https://indalo-apps.github.io/calco/

Para sacar una versión nueva: subir el número en `<meta name="app-version">` (index.html) y en `VERSION` (app.js), añadir sus novedades en `NOVEDADES` (app.js) y ejecutar `node herramientas/sellar.js`, que pone la huella `?r=` en index.html, el nombre de la caché y la lista de archivos en sw.js y el número en `version.json`. Las pruebas fallan si algo está sin sellar. La app no se actualiza mientras se está calcando.

## Archivos
`index.html` (la página), `app.css` (estilos), `app.js` (lógica, textos y novedades), `sw.js` (sin conexión), `herramientas/` (sellado e iconos) y `tests/` (pruebas).

## Pruebas
```
npm i playwright axe-core   (una vez)
node tests/prueba.js
```
Prueba con una cámara falsa: portada y Ajustes (axe en claro y oscuro, letra «Muy grande»), la pantalla de calcar (modos, transparencia, cuadrícula, espejo, parpadeo, ocultar controles, que el panel no pase de un tercio de la pantalla, botones de 44 px), gestos y bloqueo, foto propia guardada y recuperada, sin permiso de cámara, móvil en horizontal y sin conexión.

## Autores
Carlos Moreno Otto.

## Fuentes
La idea es la de la cámara lúcida (William Hyde Wollaston, 1806). Código, iconos, dibujos y ejemplo propios. No se usan tipos de letra ni librerías de terceros.

## Licencia
Todos los derechos reservados. Se permite usar la app publicada con fines personales; no se permite copiar, modificar ni distribuir el código o los contenidos sin autorización del autor. Texto completo en [LICENSE](LICENSE).

## Aviso
Calco es una ayuda para dibujar. «A lápiz» y «Contornos» se calculan solos y pueden perder o inventar líneas. La imagen de la cámara no se graba ni se envía; la última foto se guarda solo en el móvil.
