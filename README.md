# La página de Pascal

[English](README.en.md)

Presenta el firmware, deja elegir los complementos y los instala por cable desde el navegador. El CPS va dentro de la misma página y descarga solo la última versión publicada del firmware.

## Verla en tu Mac

Doble clic en `ver-en-mi-mac.command`. Se abre en Chrome, en `http://localhost:3000`, y ahí también funciona el cable. Si macOS no deja abrirlo, en Terminal, dentro de esta carpeta: `npm start`.

## Cambiar el nombre

Está solo en `sitio.json`, en `nombre`. Cámbialo y vuelve a abrir la página: cambia en todas partes. El perro es `pagina/img/mascota.svg`: reemplaza ese archivo y cambia en la portada, el menú, la barra del CPS y la pestaña. Si el tuyo es PNG, ponlo en `pagina/img/` y escribe su ruta en `mascota`. La imagen que sale al compartir el enlace, `pagina/img/compartir.png`, se cambia aparte.

En el mismo archivo:

| Campo | Para qué |
|---|---|
| `indicativo` | Quién lo hace |
| `por_que_el_nombre` | La línea de la portada sobre el nombre. Vacía, no sale |
| `sobre_mi`, `foto` | Tu texto y tu foto, al pie. Vacíos, no salen. La foto va en `pagina/img/`, y aquí se escribe `img/foto.jpg` |
| `apoyo`, `apoyo_logo` | La línea y el logo de quien apoya el proyecto, al pie. Vacío, no sale |
| `contador` | El código de tu sitio en [GoatCounter](https://www.goatcounter.com), para contar visitas: `pascal` si tu panel es `pascal.goatcounter.com`. Vacío, no se cuenta nada. Para no contar las tuyas, abre la página una vez con `#toggle-goatcounter` al final de la dirección |
| `direccion` | La dirección publicada. En GitHub Pages se llena sola; escríbela solo si publicas en otro sitio |
| `estado_version` | Qué tan probada está la versión actual. **Revísalo cada vez que salga un firmware** |
| `manual`, `descarga`, `repo_…` | Los enlaces |
| `en` | Los mismos textos en inglés: `por_que_el_nombre`, `sobre_mi`, `apoyo`, `manual` y `estado_version` |

Los colores están al comienzo de `pagina/estilo.css`, en variables. Los textos de cada complemento están en `complementos.json`, en español y, dentro de `en`, en inglés. Los tamaños, la RAM y los iconos salen solos de los archivos `.mod`.

## Español e inglés

`pagina/index.html` es la página en español y `pagina/en.html`, en inglés. El enlace de arriba cambia de una a otra, y el CPS se abre en el idioma de la página. Si cambias un texto en una, cámbialo en la otra. Las pantallas del radio en inglés están en `pagina/img/en/`.

## Publicarla en GitHub Pages

En el repositorio, en **Settings > Pages > Build and deployment**, elige **Source: GitHub Actions**. Después, en **Actions > Publicar la página**, pulsa **Run workflow**. Queda en `https://vargasmiguel.github.io/pascal/`. En una cuenta gratuita, Pages solo funciona si el repositorio es público.

El cable solo funciona con `https` (GitHub Pages lo da) o en `localhost`, con Chrome o Edge.

## Cuando salga un firmware nuevo

Se instala desde el primer momento: el CPS descarga lo que haya en la rama `publicado` de [OpenDMR](https://github.com/vargasmiguel/OpenDMR/tree/publicado) cada vez que alguien abre la página, y revisa cada archivo antes de usarlo.

Las fichas de los complementos y el CPS se ponen al día solos: varias veces al día, GitHub Actions trae el último paquete y el último CPS, y publica la página otra vez solo si algo cambió. Un complemento nuevo sale con el nombre que trae su `.mod` hasta que escribas su texto en `complementos.json`.

Si algo falla, queda publicada la versión anterior y GitHub te manda un correo. Si el repositorio pasa 60 días sin cambios, GitHub detiene esa revisión y avisa por correo: se vuelve a activar con un botón en **Actions**.

En tu Mac, `npm run actualizar` hace lo mismo.

## Qué hay en la carpeta

| Carpeta o archivo | Qué es |
|---|---|
| `pagina/` | La página: texto, estilos, imágenes |
| `cps/` | El CPS de tu fork, sin cambios. Se descarga solo; no está en el repositorio |
| `cps-web/` | La barra verde de arriba del CPS y lo que marca los complementos elegidos |
| `paquete/` | El último paquete que trajo `npm run actualizar`: de ahí salen las fichas de los complementos y las licencias. No es lo que se instala. Se descarga solo; no está en el repositorio |
| `construir.js` | Junta todo en `publico/` |
| `publico/` | Lo que se publica. Se arma solo; no está en el repositorio |
| `.github/workflows/pagina.yml` | La revisión automática y la publicación |

## Licencia

Pascal es un proyecto aparte, basado en OpenDMR. OpenDMR no lo hizo, no lo avala ni le da soporte.

El firmware y el CPS parten de OpenDMR (VA3BPF / BG8AM) y de Peperina (LU8HPA): uso no comercial, manteniendo los créditos y sin usar los nombres de sus autores para promocionar esta versión. Por eso la página no debe llevar publicidad ni cobrar. Las tipografías son libres (`pagina/fuentes/LICENCIA.txt`).
