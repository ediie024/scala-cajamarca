// Genera assets/proforma-scala-2026.pdf a partir de proforma.html.
//
//   node fuentes/proforma/generar.mjs
//
// Chrome sin ventana abre la página, espera las fuentes, comprueba que cada hoja quepa
// en su A4 e imprime el PDF; pdf-lib le pone título, autor e idioma.
// Necesita internet (las fuentes vienen de Google Fonts) y el pdf-lib del repertorio
// (cd fuentes/repertorio && npm install, solo la primera vez).

import { createRequire } from 'node:module';
import { stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { conChrome } from '../chrome.mjs';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, '..', '..');
const require = createRequire(path.join(raiz, 'fuentes', 'repertorio', 'package.json'));
const { PDFDocument } = require('pdf-lib');

const PAGINA = path.join(aqui, 'proforma.html');
const SALIDA = path.join(raiz, 'assets', 'proforma-scala-2026.pdf');

const { info, pdfBase64 } = await conChrome(async ({ pagina, esperar }) => {
  await pagina('Page.enable');
  await pagina('Emulation.setEmulatedMedia', { media: 'print' });
  const cargada = esperar('Page.loadEventFired');
  await pagina('Page.navigate', { url: pathToFileURL(PAGINA).href });
  await cargada;

  const { result, exceptionDetails } = await pagina('Runtime.evaluate', {
    expression: 'window.__listo()',
    awaitPromise: true,
    returnByValue: true,
  });
  if (exceptionDetails) {
    throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
  }

  const { data } = await pagina('Page.printToPDF', {
    printBackground: true,
    preferCSSPageSize: true,
    generateTaggedPDF: true,
    marginTop: 0,
    marginBottom: 0,
    marginLeft: 0,
    marginRight: 0,
  });
  return { info: result.value, pdfBase64: data };
});

const pdf = await PDFDocument.load(Buffer.from(pdfBase64, 'base64'));
if (pdf.getPageCount() !== info.paginas) {
  throw new Error(`Chrome imprimió ${pdf.getPageCount()} páginas y la proforma tiene ${info.paginas}`);
}

pdf.setTitle(info.titulo, { showInWindowTitleBar: true });
pdf.setAuthor('Agrupación Musical Scala');
pdf.setSubject('Servicios, integrantes y tarifas de la Agrupación Musical Scala');
pdf.setKeywords(['Scala', 'Cajamarca', 'proforma', 'Misas', 'Eucaristías']);
pdf.setLanguage('es-PE');
pdf.setCreator('Agrupación Musical Scala');
pdf.setProducer('Agrupación Musical Scala');

await writeFile(SALIDA, await pdf.save());

const kb = Math.round((await stat(SALIDA)).size / 1024);
console.log(`Listo: ${path.relative(raiz, SALIDA)} (${info.paginas} páginas, ${kb} KB)`);
