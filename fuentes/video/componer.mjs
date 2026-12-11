// Arma el video de presentación: portada, la web en computadora, la web en celular y cierre,
// con textos que explican cada sección, y le pone la música.
//
//   node fuentes/video/grabar.mjs        (primero: graba las tomas)
//   node fuentes/video/componer.mjs      (luego: arma el video)
//   node fuentes/video/componer.mjs --prueba 3,12,50   (solo esos segundos, en PNG, para revisar)
//
// Resultado: fuentes/video/scala-presentacion.mp4 (1920 × 1080, no se sube a la web).

import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { conChrome } from '../chrome.mjs';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const SITIO = 'scalacajamarca.com';
const FPS = 30;
const MUDO = path.join(aqui, 'tomas', 'presentacion-muda.mp4');
const SALIDA = path.join(aqui, 'scala-presentacion.mp4');

const iPrueba = process.argv.indexOf('--prueba');
const prueba = iPrueba > 0 ? process.argv[iPrueba + 1].split(',').map(Number) : null;

const tomas = {};
for (const d of ['escritorio', 'celular']) tomas[d] = JSON.parse(await readFile(path.join(aqui, 'tomas', `${d}.json`), 'utf8'));

const carpeta = await mkdtemp(path.join(tmpdir(), 'scala-composicion-'));
try {
  const inicio = Date.now();
  const total = await conChrome(async ({ pagina, esperar }) => {
    const js = async (codigo) => {
      const { result, exceptionDetails } = await pagina('Runtime.evaluate', { expression: codigo, awaitPromise: true, returnByValue: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    };
    await pagina('Page.enable');
    await pagina('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
    const cargada = esperar('Page.loadEventFired');
    await pagina('Page.navigate', { url: pathToFileURL(path.join(aqui, 'composicion.html')).href });
    await cargada;
    const duracion = await js(`__preparar(${JSON.stringify({ tomas, sitio: SITIO })})`);

    const instantes = prueba ?? Array.from({ length: Math.round(duracion * FPS) }, (_, i) => i / FPS);
    for (let i = 0; i < instantes.length; i++) {
      await js(`__en(${instantes[i]})`);
      const { data } = await pagina('Page.captureScreenshot', prueba ? { format: 'png' } : { format: 'jpeg', quality: 92 });
      const nombre = prueba ? path.join(aqui, 'tomas', `prueba-${instantes[i]}.png`) : path.join(carpeta, `${String(i).padStart(5, '0')}.jpg`);
      await writeFile(nombre, Buffer.from(data, 'base64'));
      if (!prueba && i % 300 === 0) console.log(`  cuadro ${i} de ${instantes.length}`);
    }
    return duracion;
  }, { argumentos: ['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'] });

  if (prueba) {
    console.log(`Pruebas en fuentes/video/tomas/ (duración total ${total.toFixed(1)} s)`);
  } else {
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(carpeta, '%05d.jpg'),
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', MUDO,
    ]);
    execFileSync('node', [path.join(aqui, 'musica.mjs'), MUDO, SALIDA], { stdio: 'inherit' });
    console.log(`Listo: ${path.relative(process.cwd(), SALIDA)} (${total.toFixed(1)} s, armado en ${((Date.now() - inicio) / 1000).toFixed(0)} s)`);
  }
} finally {
  await rm(carpeta, { recursive: true, force: true });
}
