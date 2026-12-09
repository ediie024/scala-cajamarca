// Genera assets/repertorio-bodas-scala.pdf: el repertorio con campos rellenables.
//
//   cd fuentes/repertorio && npm install      (solo la primera vez)
//   node fuentes/repertorio/generar.mjs
//
// 1. Arma el HTML con plantilla.mjs y los datos de repertorio.mjs.
// 2. Abre Chrome sin ventana (protocolo DevTools), reparte el contenido en páginas A4,
//    mide cada línea para escribir e imprime el PDF, todo en la misma carga.
// 3. Con pdf-lib pone un campo de texto encima de cada línea medida.
// Necesita internet: las fuentes vienen de Google Fonts, igual que en la web.

import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PDFDocument, PDFHexString, PDFName, StandardFonts, rgb } from 'pdf-lib';
import * as datos from './repertorio.mjs';
import { plantilla } from './plantilla.mjs';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, '..', '..');
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const VISTA_PREVIA = path.join(aqui, 'vista-previa.html');
const SALIDA = path.join(raiz, 'assets', 'repertorio-bodas-scala.pdf');

const PX_A_PT = 72 / 96; // CSS px → puntos PDF
const AZUL = rgb(0x23 / 255, 0x31 / 255, 0x60 / 255);

// --- Chrome por el protocolo DevTools (WebSocket nativo de Node) ------------

async function conChrome(trabajo) {
  const perfil = await mkdtemp(path.join(tmpdir(), 'scala-chrome-'));
  const chrome = spawn(
    CHROME,
    ['--headless', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run', '--no-default-browser-check', 'about:blank'],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );

  try {
    const direccion = await new Promise((resolve, reject) => {
      let salida = '';
      const plazo = setTimeout(() => reject(new Error('Chrome no respondió en 20 s')), 20_000);
      chrome.stderr.on('data', (trozo) => {
        salida += trozo;
        const encontrado = salida.match(/DevTools listening on (ws:\/\/\S+)/);
        if (encontrado) {
          clearTimeout(plazo);
          resolve(encontrado[1]);
        }
      });
      chrome.on('exit', (codigo) => reject(new Error(`Chrome se cerró (código ${codigo}):\n${salida}`)));
    });

    const socket = new WebSocket(direccion);
    await new Promise((resolve, reject) => {
      socket.onopen = resolve;
      socket.onerror = () => reject(new Error('No se pudo conectar con Chrome'));
    });

    let siguienteId = 0;
    const pendientes = new Map();
    const oyentes = new Set();
    socket.onmessage = ({ data }) => {
      const mensaje = JSON.parse(data);
      if (mensaje.id && pendientes.has(mensaje.id)) {
        const { resolve, reject } = pendientes.get(mensaje.id);
        pendientes.delete(mensaje.id);
        if (mensaje.error) reject(new Error(mensaje.error.message));
        else resolve(mensaje.result);
      } else if (mensaje.method) {
        oyentes.forEach((oyente) => oyente(mensaje));
      }
    };
    const enviar = (method, params = {}, sessionId) =>
      new Promise((resolve, reject) => {
        const id = ++siguienteId;
        pendientes.set(id, { resolve, reject });
        socket.send(JSON.stringify({ id, method, params, sessionId }));
      });
    const esperar = (sessionId, metodo) =>
      new Promise((resolve) => {
        const oyente = (m) => {
          if (m.sessionId === sessionId && m.method === metodo) {
            oyentes.delete(oyente);
            resolve(m.params);
          }
        };
        oyentes.add(oyente);
      });

    const { targetId } = await enviar('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await enviar('Target.attachToTarget', { targetId, flatten: true });
    const pagina = (method, params) => enviar(method, params, sessionId);

    const resultado = await trabajo({ pagina, esperar: (metodo) => esperar(sessionId, metodo) });
    await enviar('Browser.close').catch(() => {});
    socket.close();
    return resultado;
  } finally {
    // Esperar a que Chrome suelte su perfil temporal antes de borrarlo
    if (chrome.exitCode === null) {
      const cerrado = new Promise((resolve) => chrome.once('exit', resolve));
      chrome.kill();
      await cerrado;
    }
    await rm(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
  }
}

// --- 1. HTML ---------------------------------------------------------------

await writeFile(VISTA_PREVIA, plantilla(datos));

// --- 2. Maquetar, medir e imprimir -------------------------------------------

const { medidas, pdfBase64 } = await conChrome(async ({ pagina, esperar }) => {
  await pagina('Page.enable');
  await pagina('Emulation.setEmulatedMedia', { media: 'print' });
  const cargada = esperar('Page.loadEventFired');
  await pagina('Page.navigate', { url: pathToFileURL(VISTA_PREVIA).href });
  await cargada;

  const { result, exceptionDetails } = await pagina('Runtime.evaluate', {
    expression: 'window.__maquetar()',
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
  return { medidas: result.value, pdfBase64: data };
});

// --- 3. Campos rellenables ---------------------------------------------------

const pdf = await PDFDocument.load(Buffer.from(pdfBase64, 'base64'));
const paginas = pdf.getPages();

if (paginas.length !== medidas.paginas) {
  throw new Error(`Chrome imprimió ${paginas.length} páginas pero se maquetaron ${medidas.paginas}`);
}
const anchoPt = medidas.anchoPagina * PX_A_PT;
if (Math.abs(anchoPt - paginas[0].getWidth()) > 1) {
  throw new Error(`El ancho medido (${anchoPt.toFixed(1)} pt) no coincide con el del PDF (${paginas[0].getWidth()} pt)`);
}

const formulario = pdf.getForm();
const fuente = await pdf.embedFont(StandardFonts.Helvetica);

for (const c of medidas.campos) {
  const hoja = paginas[c.pagina];
  const altoCampo = c.alto * PX_A_PT;
  const campo = formulario.createTextField(c.nombre);
  campo.addToPage(hoja, {
    x: c.x * PX_A_PT,
    y: hoja.getHeight() - (c.y * PX_A_PT + altoCampo) + 1.5, // sobre la línea, no encima de ella
    width: c.ancho * PX_A_PT,
    height: altoCampo - 1.5,
    font: fuente,
    textColor: AZUL,
    backgroundColor: undefined, // transparente: se ve la línea dibujada
    borderColor: undefined,
    borderWidth: 0,
  });
  campo.setFontSize(10); // después de addToPage: ahí se crea la apariencia (/DA) del campo
  // Descripción que leen los lectores de pantalla y que aparece al pasar el cursor
  campo.acroField.dict.set(PDFName.of('TU'), PDFHexString.fromText(c.etiqueta));
}

pdf.setTitle(`Eucaristías matrimoniales ${datos.AÑO} | Agrupación Musical Scala`, { showInWindowTitleBar: true });
pdf.setAuthor('Agrupación Musical Scala');
pdf.setSubject('Repertorio para elegir la música de la Misa de matrimonio');
pdf.setKeywords(['Scala', 'Cajamarca', 'repertorio', 'matrimonio', String(datos.AÑO)]);
pdf.setLanguage('es-PE');
pdf.setCreator('Agrupación Musical Scala');
pdf.setProducer('Agrupación Musical Scala');

await writeFile(SALIDA, await pdf.save());

const kb = Math.round((await import('node:fs')).statSync(SALIDA).size / 1024);
console.log(`Listo: ${path.relative(raiz, SALIDA)} (${medidas.paginas} páginas, ${medidas.campos.length} campos, ${kb} KB)`);
