// Pone música al video del recorrido: el Canon de Pachelbel (dominio público),
// arreglado y sintetizado aquí mismo en piano y cuerdas, a la medida del video.
//
//   node fuentes/video/musica.mjs [video de entrada] [video de salida]
//
// Sin argumentos lee fuentes/video/scala-recorrido.mp4 y escribe scala-recorrido-con-musica.mp4.
// componer.mjs la usa para el video de presentación. La música se estira a la duración del video.
// Si algún día hay una grabación real del ensamble, conviene usarla en lugar de esta pista.

import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const [entradaArg, salidaArg] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const VIDEO = path.resolve(entradaArg ?? path.join(aqui, 'scala-recorrido.mp4'));
const SALIDA = path.resolve(salidaArg ?? path.join(aqui, 'scala-recorrido-con-musica.mp4'));
const SR = 44100;

const duracionVideo = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', VIDEO]).toString());

// Las vueltas del bajo que quepan a un tempo cercano a 64 por minuto, y un acorde final
const FINAL = 4.5;
const VUELTAS = Math.max(5, Math.round((duracionVideo - FINAL) / (8 * 0.94)));
const negra = (duracionVideo - FINAL) / (VUELTAS * 8);

const largo = Math.ceil(duracionVideo * SR) + SR;
const izq = new Float32Array(largo);
const der = new Float32Array(largo);

const NOTAS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function hz(nombre) {
  const [, letra, alter, octava] = nombre.match(/^([A-G])(#|b)?(-?\d)$/);
  const midi = 12 * (Number(octava) + 1) + NOTAS[letra] + (alter === '#' ? 1 : alter === 'b' ? -1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
}

function sumar(muestra, valor, pan) {
  if (muestra < 0 || muestra >= largo) return;
  izq[muestra] += valor * Math.cos(pan * Math.PI / 2);
  der[muestra] += valor * Math.sin(pan * Math.PI / 2);
}

// Piano: armónicos levemente inarmónicos que se apagan solos, los agudos antes
function piano(nota, inicio, dura, vol, pan = 0.45) {
  const f = hz(nota);
  const suena = dura + 1.6;
  const n0 = Math.round(inicio * SR);
  const armonicos = [];
  for (let n = 1; n <= 8; n++) {
    const fn = n * f * Math.sqrt(1 + 0.0004 * n * n);
    if (fn < SR / 2.2) armonicos.push({ fn, a: 1 / n ** 1.6, d: 0.9 + n * 0.55 + f / 900 });
  }
  for (let i = 0; i < suena * SR; i++) {
    const t = i / SR;
    let v = 0;
    for (const { fn, a, d } of armonicos) v += a * Math.exp(-t * d) * Math.sin(2 * Math.PI * fn * t);
    const ataque = Math.min(1, t / 0.004);
    const suelta = t > dura + 1.2 ? Math.max(0, 1 - (t - dura - 1.2) / 0.4) : 1;
    sumar(n0 + i, v * vol * ataque * suelta, pan);
  }
}

// Cuerda frotada: arco que entra suave, vibrato que llega tarde, dos instrumentos apenas desafinados
function cuerda(nota, inicio, dura, vol, pan) {
  const f = hz(nota);
  const n0 = Math.round(inicio * SR);
  const ataque = Math.min(0.14, dura * 0.4);
  const suelta = 0.28;
  const voces = [{ d: 1, fase: 0 }, { d: 1.0035, fase: 1.3 }];
  for (const voz of voces) {
    let fase = voz.fase;
    for (let i = 0; i < (dura + suelta) * SR; i++) {
      const t = i / SR;
      const vib = 1 + 0.0045 * Math.min(1, Math.max(0, (t - 0.18) / 0.3)) * Math.sin(2 * Math.PI * 5.4 * t + voz.fase);
      fase += (2 * Math.PI * f * voz.d * vib) / SR;
      let v = 0;
      for (let n = 1; n <= 9; n++) {
        if (n * f > SR / 2.2) break;
        const brillo = n === 1 ? 1 : n <= 4 ? 0.62 / n ** 0.8 : 0.5 / n ** 1.4;
        v += brillo * Math.sin(n * fase);
      }
      const env = t < ataque ? (1 - Math.cos(Math.PI * t / ataque)) / 2
        : t < dura ? 1 - 0.12 * (t - ataque) / Math.max(dura, 0.01)
          : 0.88 * Math.max(0, 1 - (t - dura) / suelta);
      sumar(n0 + i, v * env * vol * 0.5, pan);
    }
  }
}

// --- Partitura (re mayor) ---
const BAJO = ['D2', 'A1', 'B1', 'F#1', 'G1', 'D1', 'G1', 'A1'];
const ACORDES = [
  ['F#3', 'A3', 'D4'], ['E3', 'A3', 'C#4'], ['F#3', 'B3', 'D4'], ['F#3', 'A3', 'C#4'],
  ['G3', 'B3', 'D4'], ['F#3', 'A3', 'D4'], ['G3', 'B3', 'D4'], ['E3', 'A3', 'C#4'],
];
const VOZ1 = ['F#5', 'E5', 'D5', 'C#5', 'B4', 'A4', 'B4', 'C#5'];
const VOZ2 = ['D5', 'C#5', 'B4', 'A4', 'G4', 'F#4', 'G4', 'E4'];
// Corcheas sobre cada acorde
const CORCHEAS = [
  ['D5', 'F#5'], ['E5', 'C#5'], ['D5', 'B4'], ['C#5', 'A4'],
  ['B4', 'D5'], ['A4', 'F#5'], ['G5', 'B5'], ['A5', 'C#6'],
];
const SEMICORCHEAS = [
  ['D6', 'C#6', 'D6', 'A5'], ['C#6', 'B5', 'C#6', 'A5'], ['B5', 'A5', 'B5', 'F#5'], ['A5', 'G#5', 'A5', 'C#6'],
  ['B5', 'A5', 'G5', 'B5'], ['A5', 'G5', 'F#5', 'A5'], ['G5', 'F#5', 'E5', 'G5'], ['F#5', 'E5', 'E5', 'C#5'],
];

// Qué toca cada vuelta: piano solo, entra el violín, canon a dos voces, corcheas, semicorcheas.
// En videos largos se alternan las dos más movidas y la última vuelve al canon, más tranquila.
const capa = (v) => (v < 5 ? v : v === VUELTAS - 1 ? 2 : v % 2 ? 3 : 4);

for (let vuelta = 0; vuelta < VUELTAS; vuelta++) {
  const v = capa(vuelta);
  for (let i = 0; i < 8; i++) {
    const t = (vuelta * 8 + i) * negra;
    const crece = 0.75 + 0.25 * Math.min(1, vuelta / 4);
    piano(BAJO[i], t, negra, 0.17 * crece, 0.42);
    piano(BAJO[i].replace(/\d/, (o) => Number(o) + 1), t, negra, 0.09 * crece, 0.42);
    // Acorde arpegiado del piano
    ACORDES[i].forEach((n, k) => piano(n, t + k * negra / 6, negra * 0.8, 0.075 * crece, 0.5));
    // Colchón de violas desde la segunda vuelta
    if (v >= 1) cuerda(ACORDES[i][1], t, negra, 0.045, 0.35);

    if (v === 1) cuerda(VOZ1[i], t, negra, 0.11, 0.7);
    if (v === 2) { cuerda(VOZ2[i], t, negra, 0.11, 0.7); cuerda(VOZ1[i], t, negra, 0.08, 0.28); }
    if (v === 3) {
      CORCHEAS[i].forEach((n, k) => cuerda(n, t + k * negra / 2, negra / 2, 0.10, 0.7));
      cuerda(VOZ2[i], t, negra, 0.075, 0.28);
    }
    if (v === 4) {
      SEMICORCHEAS[i].forEach((n, k) => cuerda(n, t + k * negra / 4, negra / 4, 0.085, 0.7));
      CORCHEAS[i].forEach((n, k) => cuerda(n, t + k * negra / 2, negra / 2, 0.07, 0.28));
    }
  }
}
// Acorde final de re mayor
const tFinal = VUELTAS * 8 * negra;
['D2', 'D3', 'A3', 'D4', 'F#4'].forEach((n, k) => piano(n, tFinal + k * 0.05, FINAL - 1.5, k ? 0.1 : 0.17, 0.45));
cuerda('D5', tFinal, FINAL - 1.6, 0.1, 0.7);
cuerda('A4', tFinal, FINAL - 1.6, 0.08, 0.28);
cuerda('F#4', tFinal, FINAL - 1.6, 0.05, 0.35);

// --- Sala: reverberación tipo Freeverb (peines y pasatodos) ---
function sala(entrada, desfase) {
  const peines = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map((d) => ({ b: new Float32Array(d + desfase), i: 0, f: 0 }));
  const pasas = [556, 441, 341, 225].map((d) => ({ b: new Float32Array(d + desfase), i: 0 }));
  const salida = new Float32Array(entrada.length);
  const realim = 0.86, amort = 0.3;
  for (let n = 0; n < entrada.length; n++) {
    const x = entrada[n] * 0.015;
    let y = 0;
    for (const c of peines) {
      const o = c.b[c.i];
      c.f = o * (1 - amort) + c.f * amort;
      c.b[c.i] = x + c.f * realim;
      c.i = (c.i + 1) % c.b.length;
      y += o;
    }
    for (const p of pasas) {
      const o = p.b[p.i];
      p.b[p.i] = y + o * 0.5;
      p.i = (p.i + 1) % p.b.length;
      y = o - y;
    }
    salida[n] = y;
  }
  return salida;
}
const salaI = sala(izq, 0);
const salaD = sala(der, 23);

// Mezcla, fundidos y normalización
const total = Math.round(duracionVideo * SR);
const mezcla = new Int16Array(total * 2);
let pico = 0;
const fI = new Float32Array(total), fD = new Float32Array(total);
for (let n = 0; n < total; n++) {
  const t = n / SR;
  const fundido = Math.min(1, t / 1.2) * Math.min(1, (duracionVideo - t) / 2.5);
  fI[n] = (izq[n] * 0.78 + salaI[n] * 0.9) * fundido;
  fD[n] = (der[n] * 0.78 + salaD[n] * 0.9) * fundido;
  pico = Math.max(pico, Math.abs(fI[n]), Math.abs(fD[n]));
}
const ganancia = 0.85 / pico;
for (let n = 0; n < total; n++) {
  mezcla[2 * n] = Math.round(fI[n] * ganancia * 32767);
  mezcla[2 * n + 1] = Math.round(fD[n] * ganancia * 32767);
}

const carpeta = await mkdtemp(path.join(tmpdir(), 'scala-musica-'));
try {
  const cabecera = Buffer.alloc(44);
  const bytes = mezcla.length * 2;
  cabecera.write('RIFF', 0); cabecera.writeUInt32LE(36 + bytes, 4); cabecera.write('WAVE', 8);
  cabecera.write('fmt ', 12); cabecera.writeUInt32LE(16, 16); cabecera.writeUInt16LE(1, 20); cabecera.writeUInt16LE(2, 22);
  cabecera.writeUInt32LE(SR, 24); cabecera.writeUInt32LE(SR * 4, 28); cabecera.writeUInt16LE(4, 32); cabecera.writeUInt16LE(16, 34);
  cabecera.write('data', 36); cabecera.writeUInt32LE(bytes, 40);
  const wav = path.join(carpeta, 'canon.wav');
  await writeFile(wav, Buffer.concat([cabecera, Buffer.from(mezcla.buffer)]));
  if (process.argv.includes('--wav')) await writeFile(path.join(aqui, 'canon.wav'), Buffer.concat([cabecera, Buffer.from(mezcla.buffer)]));

  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error', '-i', VIDEO, '-i', wav,
    '-map', '0:v', '-map', '1:a', '-af', 'highpass=f=70,lowshelf=f=180:g=-3', // graves que en un celular solo ensucian
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', SALIDA,
  ]);
} finally {
  await rm(carpeta, { recursive: true, force: true });
}
console.log(`Listo: ${path.relative(process.cwd(), SALIDA)} (negra = ${negra.toFixed(3)} s, ${(60 / negra).toFixed(0)} por minuto)`);
