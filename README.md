# Calco · Dibuja una foto mirando la cámara

© 2026 **Carlos Moreno Otto**. Todos los derechos reservados (ver [LICENSE](LICENSE)).

App para dibujar del natural con ayuda, como Da Vinci Eye o Camera Lucida: pones el móvil quieto sobre el papel (en un vaso, unos libros o un trípode), eliges una foto y la pantalla enseña la cámara con la foto encima, medio transparente. Dibujas en el papel mirando la pantalla y siguiendo sus líneas. Pensada para urban sketching.

- **Colocar.** La foto sale encima de la cámara, con su opacidad. Un dedo la mueve; dos cambian el tamaño y la giran (en el ordenador, rueda y flechas). A la vista solo quedan Deshacer, Centrar, Girar 90°, Tu hoja, Más y Dibujar.
- **Tu hoja.** Qué papel (A5, A4, A3, otro o sin medida) y qué parte de la foto (toda o la que llena la hoja), con el ancho del dibujo en centímetros. Desde ahí se marcan las cuatro esquinas: la foto se coloca dentro con sus proporciones y se mueve sobre el plano del papel (homografía de cuatro puntos; la dibuja el navegador con `matrix3d`). «Buscar» las propone: la mancha clara más grande de la imagen de la cámara (umbral de Otsu) y el cuadrilátero de más área dentro de su envolvente. El sitio se guarda respecto a la imagen de la cámara, así que aguanta el giro de la pantalla y los cambios de ventana.
- **Dibujar.** La foto queda quieta y se va por etapas con «Siguiente»: Encaje, Contornos, Detalle y Sombras (todas o por aguadas). A mano: opacidad, «Ver papel», «Ver foto», lupa y «Ayudas» (parpadeo, cuadrícula, marcas, color de la línea, a lápiz, fugas, vídeo y comparar). Se desbloquea manteniendo pulsado. Si el sistema cierra la app, al abrirla se vuelve a la misma foto y etapa (hasta doce horas después).
- **Líneas.** La foto se alisa respetando los bordes (bilateral); los contornos se buscan con el método de Canny, se adelgazan (Zhang y Suen), se recorren, se simplifican (Ramer, Douglas y Peucker) y se pintan con las uniones redondeadas. Si la imagen es un dibujo de líneas (se reconoce solo; se cambia con «Plantilla»), se recorre el eje de cada trazo en lugar de sus dos bordes. Se calcula en segundo plano (`trabajo.js` con `lineas.js`), con un tope de 24 MB para lo guardado.
- **Nivel**: burbuja con el sensor de inclinación (pide permiso) y aviso si el móvil se inclina 1,5° o más mientras se dibuja. No nota si solo se desliza.
- **Más**: otra foto, espejo, ajustar las líneas (detalle, grosor, color, tonos y goma), cuadrícula, marcas, líneas de perspectiva (horizonte y uno o dos puntos de fuga), cámara, zoom, linterna, mesa de luz y guardar: PNG, SVG (en centímetros si hay medida), imprimir en A4 y vídeo.
- **Mesa de luz**: sin cámara, con el papel encima de la pantalla; bloqueada, solo queda el botón de desbloquear.
- Las seis últimas fotos, más las fijadas, se guardan en el móvil (IndexedDB `calco`), cada una con su miniatura, su encaje y sus ajustes; las imágenes del vídeo, en `calco-video`. En Ajustes › Datos se guarda y se recupera una copia (JSON con las fotos dentro).

Se publica con GitHub Pages: https://indalo-apps.github.io/calco/

Para sacar una versión nueva: subir el número en `<meta name="app-version">` (index.html) y en `VERSION` (app.js), añadir sus novedades en `NOVEDADES` (app.js) y ejecutar `node herramientas/sellar.js`, que pone la huella `?r=` en index.html, el nombre de la caché y la lista de archivos en sw.js y el número en `version.json`. Las pruebas fallan si algo está sin sellar. La app no se actualiza mientras se está calcando.

## Archivos
`index.html` (la página), `app.css` (estilos), `app.js` (lógica, textos y novedades), `lineas.js` (cálculo de las líneas), `trabajo.js` (lo calcula en segundo plano), `sw.js` (sin conexión), `herramientas/` (sellado e iconos) y `tests/` (pruebas).

## Pruebas
```
npm i playwright axe-core   (una vez)
node tests/prueba.js
```
Prueba con una cámara falsa (los apartados 9 y 10 recogen la auditoría de la 2.0: borrado, deshacer, esquinas, lupa, goma, medidas, vídeo y textos enteros en seis tamaños; el 11, el análisis de la 3.0: giro, ventana, abrir en horizontal, borrar todas, sin sitio para guardar y perspectiva; el 12, el de la 3.1: plantillas, etapas, aguadas, seguir donde estabas, vídeo guardado, miniaturas, lupa, nivel, buscar la hoja, comparar y copia): portada y Ajustes (axe en claro y oscuro, letra «Muy grande» que crece también en los botones, «atrás»), la pantalla de calcar (los cuatro modos, mandos − y +, opacidad, ayudas enteras a la vista, panel de un tercio como mucho, botones de 44 px, la foto encima de los controles), gestos, bloqueo con su tira y «atrás» bloqueada, varias fotos con su sitio (el ejemplo no lo pisa), la foto de la 1.0, sin permiso de cámara, horizontal y giro de pantalla, una foto con textura (`foto-textura.jpg`, propia), guardar, recortar, etapas y sin conexión.

## Autores
Carlos Moreno Otto.

## Fuentes
La idea es la de la cámara lúcida (William Hyde Wollaston, 1806). Contornos según J. Canny, «A Computational Approach to Edge Detection» (1986); alisado bilateral según C. Tomasi y R. Manduchi (1998); umbral según N. Otsu (1979). Código, iconos, dibujos y ejemplo propios. No se usan tipos de letra ni librerías de terceros.

## Licencia
Todos los derechos reservados. Se permite usar la app publicada con fines personales; no se permite copiar, modificar ni distribuir el código o los contenidos sin autorización del autor. Texto completo en [LICENSE](LICENSE).

## Aviso
Calco es una ayuda para dibujar. «A lápiz», «Contornos» y «Manchas» se calculan solos y pueden perder o inventar líneas. La imagen de la cámara no se envía y solo se graba, en el propio móvil, si se empieza el vídeo; las últimas fotos se guardan solo en el móvil.
