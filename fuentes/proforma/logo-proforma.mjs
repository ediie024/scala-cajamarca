// Deja en la proforma solo el logotipo «Scala Grupo Musical» (sin el emblema de la S).
//
// Quita las imágenes de la cabecera de la página 1 (emblema y logotipo en baja resolución)
// y pone en su lugar el logotipo vectorial, centrado en la página y a la misma altura.
// El resto del documento no se toca.
//
//   node fuentes/proforma/logo-proforma.mjs [entrada.pdf] [salida.pdf]
//
// Por defecto lee y reescribe assets/proforma-scala-2026.pdf.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, '../..');
const require = createRequire(path.join(raiz, 'fuentes/repertorio/package.json'));
const { PDFDocument, PDFName, PDFArray, decodePDFRawStream } = require('pdf-lib');

const entrada = path.resolve(process.argv[2] ?? path.join(raiz, 'assets/proforma-scala-2026.pdf'));
const salida = path.resolve(process.argv[3] ?? entrada);
const ANCHO_LOGO = 205; // puntos (≈ 72 mm)
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// 1. Logotipo vectorial: Chrome imprime la página del logotipo como PDF
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'logo-'));
const pdfLogo = path.join(tmp, 'logotipo.pdf');
execFileSync(CHROME, ['--headless', '--no-pdf-header-footer', `--print-to-pdf=${pdfLogo}`,
  `file://${path.join(aqui, 'logotipo.html')}`], { stdio: 'ignore' });

const doc = await PDFDocument.load(fs.readFileSync(entrada));
const [logo] = await doc.embedPdf(fs.readFileSync(pdfLogo));
fs.rmSync(tmp, { recursive: true, force: true });

// 2. Contenido de la página 1
const pag = doc.getPage(0);
const { width: anchoPag, height: altoPag } = pag.getSize();
// LibreOffice guarda un solo flujo; un PDF ya pasado por pdf-lib lo tiene entre otros dos (q … Q).
// Se trabaja sobre el flujo que dibuja imágenes.
const leer = (ref) => Buffer.from(decodePDFRawStream(doc.context.lookup(ref)).decode()).toString('latin1');
const refPagina = pag.node.get(PDFName.of('Contents'));
const lista = doc.context.lookup(refPagina);
const refs = lista instanceof PDFArray ? lista.asArray() : [refPagina];
const refContenido = refs.find((r) => / Do\b/.test(leer(r))) ?? refs[0];
let txt = leer(refContenido);

// Cada imagen la dibuja LibreOffice así:  Q q x y w h re\nW* n\nq w 0 0 h x y cm\n/ImN Do Q
const patron = /Q q ([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+) re\nW\* n\nq ([\d.]+) 0 0 ([\d.]+) ([\d.]+) ([\d.]+) cm\n\/(Im\d+) Do Q\n/g;
const imagenes = [...txt.matchAll(patron)]
  .map((m) => ({ texto: m[0], ancho: +m[5], alto: +m[6], x: +m[7], y: +m[8], nombre: m[9] }))
  .filter((im) => im.y + im.alto > altoPag - 130); // solo la cabecera
if (!imagenes.length) throw new Error('No encontré imágenes en la cabecera: puede que ya tenga solo el logotipo.');

// 3. El logotipo va centrado en la página y a la altura media de lo que había
const arriba = Math.max(...imagenes.map((im) => im.y + im.alto));
const abajo = Math.min(...imagenes.map((im) => im.y));
const escala = ANCHO_LOGO / logo.width;
const altoLogo = logo.height * escala;
const x = (anchoPag - ANCHO_LOGO) / 2;
const y = (arriba + abajo) / 2 - altoLogo / 2;
const nombreLogo = pag.node.newXObject('Logotipo', logo.ref);

const f = (n) => n.toFixed(3);
imagenes.forEach((im, i) => {
  // La primera imagen (y su etiqueta de figura) pasa a ser el logotipo; las demás se vacían
  const nuevo = i === 0
    ? `Q q ${f(x)} ${f(y)} ${f(ANCHO_LOGO)} ${f(altoLogo)} re\nW* n\nq ${f(escala)} 0 0 ${f(escala)} ${f(x)} ${f(y)} cm\n${nombreLogo.toString()} Do Q\n`
    : 'Q q\n';
  txt = txt.replace(im.texto, nuevo);
});

// 4. Guardar el flujo nuevo y borrar las imágenes viejas
doc.context.assign(refContenido, doc.context.flateStream(Buffer.from(txt, 'latin1')));
const xobjetos = pag.node.Resources().lookup(PDFName.of('XObject'));
for (const im of imagenes) {
  const ref = xobjetos.get(PDFName.of(im.nombre));
  const imagen = doc.context.lookup(ref);
  const mascara = imagen?.dict?.get(PDFName.of('SMask'));
  if (mascara) doc.context.delete(mascara);
  doc.context.delete(ref);
  xobjetos.delete(PDFName.of(im.nombre));
}

fs.writeFileSync(salida, await doc.save({ useObjectStreams: false }));
console.log(`Listo: ${path.relative(raiz, salida)} (se reemplazaron ${imagenes.map((im) => im.nombre).join(' y ')} por el logotipo vectorial)`);
