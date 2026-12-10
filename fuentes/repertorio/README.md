# Repertorio para Eucaristías matrimoniales (PDF rellenable)

Genera `assets/repertorio-bodas-scala.pdf`, el documento que los novios descargan
de la web, llenan y envían por WhatsApp.

| Archivo | Qué contiene |
|---|---|
| `repertorio.mjs` | El año, el WhatsApp y las canciones de cada momento de la Misa |
| `plantilla.mjs` | El diseño (HTML y CSS en tamaño A4) |
| `generar.mjs` | Arma el PDF con Chrome y le pone los campos rellenables |

## Cambiar de año

Solo cambia el año; las canciones se mantienen.

1. En `repertorio.mjs`, cambiar `AÑO`.
2. En `index.html`, cambiar el año en el texto «Elija la música de su boda», en
   «Repertorio para bodas» (Contacto) y en los dos atributos `download` del repertorio.
3. Regenerar el PDF:

```bash
cd fuentes/repertorio && npm install   # solo la primera vez
node generar.mjs
```

Necesita Google Chrome instalado e internet (las fuentes vienen de Google Fonts).
El script se detiene con un mensaje si una fuente no carga o si algo no cabe en la página.
