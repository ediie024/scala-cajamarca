// Graba recorridos del sitio, en computadora y en celular, para el video de presentación.
//
//   node fuentes/video/grabar.mjs                 (graba el sitio publicado)
//   node fuentes/video/grabar.mjs http://localhost:4321/
//
// Deja en fuentes/video/tomas/ un MP4 por dispositivo y un JSON con el segundo en que
// empieza cada sección (los usa componer.mjs para sincronizar los textos).
// Necesita ffmpeg (brew install ffmpeg).

import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { conChrome } from '../chrome.mjs';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const SITIO = process.argv[2] ?? 'https://scalacajamarca.com/';
const TOMAS = path.join(aqui, 'tomas');

const DISPOSITIVOS = {
  escritorio: { ancho: 1280, alto: 800, escala: 1.5, movil: false },
  celular: { ancho: 390, alto: 844, escala: 2, movil: true },
};

// Ayudas dentro de la página: desplazamiento suave, cursor de mouse y círculo de toque
const AYUDAS = `
  window.__ir = (destino, ms) => new Promise((listo) => {
    const inicio = scrollY;
    const meta = typeof destino === 'number' ? destino
      : document.querySelector(destino).getBoundingClientRect().top + scrollY - 76;
    const fin = Math.max(0, Math.min(meta, document.documentElement.scrollHeight - innerHeight));
    const t0 = performance.now();
    const curva = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    (function paso(ahora) {
      const t = Math.min(1, (ahora - t0) / ms);
      scrollTo(0, inicio + (fin - inicio) * curva(t));
      t < 1 ? requestAnimationFrame(paso) : listo(true);
    })(t0);
  });

  const anillo = (x, y) => {
    const a = document.createElement('div');
    a.style.cssText = 'position:fixed;z-index:99998;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;'
      + 'background:rgba(255,255,255,.5);border:2px solid rgba(35,49,96,.55);pointer-events:none;left:' + x + 'px;top:' + y + 'px';
    document.body.append(a);
    a.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: .3 }, { transform: 'scale(1.5)', opacity: 0 }],
      { duration: 650, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }).finished.then(() => a.remove());
  };
  const centro = (selector) => {
    const r = document.querySelector(selector).getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };

  window.__tocar = (selector, clic = true) => {
    const [x, y] = centro(selector);
    anillo(x, y);
    if (clic) setTimeout(() => document.querySelector(selector).click(), 120);
    return true;
  };

  let cursor;
  window.__cursor = (x, y) => {
    cursor = document.createElement('div');
    cursor.innerHTML = '<svg width="26" height="34" viewBox="0 0 26 34"><path d="M2 2v26l7-6.5 4.6 10 4.2-1.9-4.5-9.8H23Z" fill="#fff" stroke="#141c3f" stroke-width="2" stroke-linejoin="round"/></svg>';
    cursor.style.cssText = 'position:fixed;z-index:99999;left:0;top:0;pointer-events:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.3));transform:translate(' + x + 'px,' + y + 'px)';
    cursor.dataset.x = x; cursor.dataset.y = y;
    document.body.append(cursor);
    return true;
  };
  window.__clic = async (selector, clic = true) => {
    const [x, y] = centro(selector);
    const [x0, y0] = [Number(cursor.dataset.x), Number(cursor.dataset.y)];
    await cursor.animate([{ transform: 'translate(' + x0 + 'px,' + y0 + 'px)' }, { transform: 'translate(' + x + 'px,' + y + 'px)' }],
      { duration: 700, easing: 'cubic-bezier(0.77, 0, 0.175, 1)', fill: 'forwards' }).finished;
    cursor.dataset.x = x; cursor.dataset.y = y;
    anillo(x, y);
    if (clic) document.querySelector(selector).click();
    return true;
  };
  true;
`;

// Guiones: cada `marca` señala dónde empieza la sección que explica un texto del video
const GUIONES = {
  async escritorio({ js, pausa, marca }) {
    await js('__cursor(900, 620)');
    marca('portada');
    await pausa(4200);
    await js(`__clic('.portada .boton--oro', false)`); await pausa(1200);
    marca('servicios');
    await js(`__ir('#servicios', 1500)`); await pausa(1800);
    await js(`__ir(scrollY + 520, 1300)`); await pausa(1500);
    marca('ensamble');
    await js(`__ir('#ensamble', 1500)`); await pausa(2600);
    marca('calculadora');
    await js(`__ir('#presupuesto', 1500)`); await pausa(900);
    await js(`__ir('.celebraciones', 900)`); await pausa(400);
    await js(`__clic('input[value="bautizo"] + span')`); await pausa(1300);
    await js(`__clic('input[value="matrimonio"] + span')`); await pausa(1300);
    await js(`__ir('.formaciones', 900)`); await pausa(300);
    await js(`__clic('[data-formacion="completo"]')`); await pausa(2600);
    marca('resumen');
    await js(`__ir('#resumen', 1300)`); await pausa(1000);
    await js(`__clic('[data-enviar]', false)`); await pausa(1800);
    marca('contacto');
    await js(`__ir('#contacto', 1500)`); await pausa(1000);
    await js(`__clic('.contacto [data-whatsapp]', false)`); await pausa(2600);
  },

  async celular({ js, pausa, marca }) {
    marca('portada');
    await pausa(3200);
    marca('calculadora');
    await js(`__ir('.celebraciones', 1800)`); await pausa(600);
    await js(`__tocar('input[value="bautizo"] + span')`); await pausa(1400);
    await js(`__tocar('input[value="matrimonio"] + span')`); await pausa(1300);
    await js(`__ir('.formaciones', 900)`); await pausa(400);
    await js(`__tocar('[data-formacion="completo"]')`); await pausa(1600);
    marca('barra');
    await js(`__ir(scrollY + 900, 1600)`); await pausa(2200);
    marca('contacto');
    await js(`__ir('#contacto', 1600)`); await pausa(1200);
    await js(`__tocar('.contacto [data-whatsapp]', false)`); await pausa(1100);
    await js(`__tocar('.contacto a[href^="tel:"]', false)`); await pausa(2000);
  },
};

await mkdir(TOMAS, { recursive: true });

for (const [nombre, d] of Object.entries(DISPOSITIVOS)) {
  const cuadros = [];
  const marcas = [];

  await conChrome(async ({ pagina, esperar, escuchar }) => {
    const js = async (codigo) => {
      const { result, exceptionDetails } = await pagina('Runtime.evaluate', { expression: codigo, awaitPromise: true, returnByValue: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    };
    const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
    const marca = (seccion) => marcas.push({ seccion, reloj: Date.now() / 1000 });

    await pagina('Page.enable');
    await pagina('Emulation.setDeviceMetricsOverride', { width: d.ancho, height: d.alto, deviceScaleFactor: d.escala, mobile: d.movil });
    if (d.movil) await pagina('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });

    const cargada = esperar('Page.loadEventFired');
    await pagina('Page.navigate', { url: SITIO });
    await cargada;
    await js('document.fonts.ready.then(() => true)');
    await js(AYUDAS);

    escuchar('Page.screencastFrame', ({ data, metadata, sessionId }) => {
      cuadros.push({ data, t: metadata.timestamp });
      pagina('Page.screencastFrameAck', { sessionId }).catch(() => {});
    });
    await pagina('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: d.ancho * d.escala, maxHeight: d.alto * d.escala });
    await GUIONES[nombre]({ js, pausa, marca });
    await pagina('Page.stopScreencast');
  }, { argumentos: [`--force-device-scale-factor=${d.escala}`] }); // sin esto los cuadros salen a 1×

  if (cuadros.length < 30) throw new Error(`Muy pocos cuadros grabados en ${nombre} (${cuadros.length})`);

  // Cada cuadro dura hasta que llega el siguiente: así el video va a la misma velocidad que la página
  const carpeta = await mkdtemp(path.join(tmpdir(), 'scala-video-'));
  const salida = path.join(TOMAS, `${nombre}.mp4`);
  try {
    let lista = '';
    for (let i = 0; i < cuadros.length; i++) {
      const archivo = path.join(carpeta, `${String(i).padStart(5, '0')}.jpg`);
      await writeFile(archivo, Buffer.from(cuadros[i].data, 'base64'));
      const dura = i + 1 < cuadros.length ? cuadros[i + 1].t - cuadros[i].t : 1;
      lista += `file '${archivo}'\nduration ${dura.toFixed(4)}\n`;
    }
    lista += `file '${path.join(carpeta, `${String(cuadros.length - 1).padStart(5, '0')}.jpg`)}'\n`;
    await writeFile(path.join(carpeta, 'lista.txt'), lista);

    // Un cuadro clave cada 10 para que la composición pueda saltar a cualquier instante rápido
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(carpeta, 'lista.txt'),
      '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2,fps=30', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-g', '10',
      '-pix_fmt', 'yuv420p', '-movflags', '+faststart', salida,
    ]);
  } finally {
    await rm(carpeta, { recursive: true, force: true });
  }

  const t0 = cuadros[0].t;
  const duracion = cuadros.at(-1).t - t0 + 1;
  const datos = {
    duracion: Number(duracion.toFixed(3)),
    marcas: marcas.map((m) => ({ seccion: m.seccion, t: Number(Math.max(0, m.reloj - t0).toFixed(3)) })),
  };
  await writeFile(path.join(TOMAS, `${nombre}.json`), JSON.stringify(datos, null, 2) + '\n');
  console.log(`${nombre}: ${path.relative(process.cwd(), salida)} (${cuadros.length} cuadros, ${duracion.toFixed(1)} s)`, datos.marcas.map((m) => `${m.seccion}@${m.t}`).join(' '));
}
