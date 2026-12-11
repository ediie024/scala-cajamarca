// Chrome sin ventana, manejado por el protocolo DevTools (WebSocket nativo de Node).
// Lo usan los generadores de PDF del repertorio y de la proforma.
//
//   const resultado = await conChrome(async ({ pagina, esperar }) => { ... });
//
// `pagina(método, parámetros)` envía un comando a la pestaña; `esperar(evento)` espera un evento suyo;
// `escuchar(evento, función)` recibe cada vez que el evento se repite.

import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export async function conChrome(trabajo, { argumentos = [] } = {}) {
  const perfil = await mkdtemp(path.join(tmpdir(), 'scala-chrome-'));
  const chrome = spawn(
    CHROME,
    ['--headless', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run', '--no-default-browser-check', ...argumentos, 'about:blank'],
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

    // Para eventos que llegan muchas veces (los cuadros del video)
    const escuchar = (metodo, alRecibir) =>
      oyentes.add((m) => m.sessionId === sessionId && m.method === metodo && alRecibir(m.params));

    const resultado = await trabajo({ pagina, esperar: (metodo) => esperar(sessionId, metodo), escuchar });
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
