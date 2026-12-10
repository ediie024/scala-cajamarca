# Proforma (PDF para descargar)

Genera `assets/proforma-scala-2026.pdf`, la proforma que se descarga desde la web.

| Archivo | Qué contiene |
|---|---|
| `proforma.html` | El texto y el diseño (dos hojas A4) |
| `generar.mjs` | Abre la página en Chrome, comprueba que todo quepa e imprime el PDF |

Misa y Eucaristía van siempre con la primera letra en mayúscula (Misa, Misas, Eucaristía, Eucaristías).

## Cambiar un texto o un precio

1. Editar `proforma.html`.
2. Si cambian los precios, cambiarlos también en `app.js` (la calculadora de la web).
3. Regenerar el PDF:

```bash
cd fuentes/repertorio && npm install   # solo la primera vez: instala pdf-lib
node fuentes/proforma/generar.mjs      # desde la raíz del proyecto
```

4. En `index.html`, actualizar el tamaño que muestra el botón «Descargar proforma 2026 (PDF, … KB)».

## Cambiar de año

Además de los pasos anteriores: cambiar el año en `proforma.html` (título de la página y
encabezado), en el nombre del archivo de salida (`generar.mjs`) y en los enlaces y
atributos `download` de la proforma en `index.html`.

Necesita Google Chrome instalado e internet (las fuentes vienen de Google Fonts).
El script se detiene con un mensaje si una fuente no carga o si una hoja se pasa de su A4.
