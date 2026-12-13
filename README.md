# Sitio academico de Dorcas Caicedo

Sitio construido con Quarto y publicado en GitHub Pages.

## Estructura

- `_cabecera.html`: configuracion general del sitio.
- `_header.html` y `_footer.html`: encabezado y pie comunes a todas las paginas.
- `estilos.css`: diseno visual (colores, tipografia, componentes).
- `movimiento.js`: transiciones, filtros de graficos y marca del menu activo.
- `*.qmd`: una pagina por archivo (inicio, sobre mi, investigacion, documentos,
  publicaciones, graficos, datos y codigo, CV y ficha).
- `img/`: retrato, fotografias y graficos. `fonts/`: tipografias locales.

## Ver el sitio en el computador

```
quarto preview
```

## Publicar cambios

Cada vez que se suben cambios a la rama `main`, GitHub construye y publica el
sitio automaticamente (ver `.github/workflows/publicar.yml`).

## Agregar una investigacion nueva

1. Abrir `investigacion.qmd` y copiar un bloque `<li class="trabajo">...</li>`
   de la linea de investigacion que corresponda.
2. Cambiar titulo, autores, estado y resumen. Estados validos: Manuscrito en
   preparacion, Listo para envio, Enviado, En evaluacion, Aceptado, Publicado.
3. Si el trabajo cambia de estado, actualizar tambien `documentos.qmd` y los
   conteos de la leyenda en `index.qmd`.
4. Para agregar un grafico, guardar la imagen en `img/` y copiar un bloque
   `<section class="grafico">` en `graficos.qmd`.

## Reglas de contenido

- No publicar manuscritos completos, PDF, bases de datos ni certificados.
- No presentar un trabajo enviado como publicado ni inventar revistas o DOI.
- Antes de abrir el sitio a buscadores, quitar la linea
  `<meta name="robots" content="noindex">` de `_cabecera.html`.

## Cache del navegador

GitHub Pages guarda estilos.css y movimiento.js en cache unos 10 minutos. Cuando cambies
cualquiera de los dos, sube el numero de version en _cabecera.html (por ejemplo ?v=20261212b a
?v=20261213a) para que los visitantes vean el cambio de inmediato.

## Visitas

El sitio cuenta visitas con GoatCounter (sin cookies). Las estadisticas se ven en
https://dorcascaicedo.goatcounter.com con la cuenta de la autora. El codigo del contador esta en
_cabecera.html, dentro de include-in-header.
