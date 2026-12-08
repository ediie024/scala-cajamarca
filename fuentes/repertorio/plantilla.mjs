// Diseño del PDF del repertorio. Mismo lenguaje visual que la proforma y la web:
// azul del emblema, oro viejo, Bodoni Moda para títulos y Jost para el texto.
// Las páginas miden exactamente A4 también en pantalla, así lo que se mide aquí
// es lo que Chrome imprime, y los campos rellenables caen sobre sus líneas.

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const SEP = '<span class="sep" aria-hidden="true"></span>';
const CORTO = 30; // caracteres: un título así de corto nunca se parte entre dos líneas

// Une las opciones con un rombo dorado. El rombo va pegado a la última palabra
// de cada título (nunca empieza una línea) y el corte de línea cae en el espacio que sigue.
function listaDeOpciones(opciones) {
  return opciones
    .map((texto, i) => {
      const final = i < opciones.length - 1 ? SEP : '';
      if (texto.length <= CORTO) return `<span class="nw">${esc(texto)}${final}</span>`;
      const corte = texto.lastIndexOf(' ');
      return `${esc(texto.slice(0, corte))} <span class="nw">${esc(texto.slice(corte + 1))}${final}</span>`;
    })
    .join(' ');
}

const campo = (nombre, etiqueta) =>
  `<span class="campo" data-campo="${esc(nombre)}" data-etiqueta="${esc(etiqueta)}"></span>`;

export function plantilla({ AÑO, WHATSAPP, DIRECTOR, MOMENTOS, FOTOS, IDIOMAS }) {
  const mensaje = encodeURIComponent('Hola, les envío el repertorio de nuestra boda.');
  const enlaceWhatsApp = `https://wa.me/${WHATSAPP.numero}?text=${mensaje}`;
  const telefono = esc(WHATSAPP.visible).replace(/ /g, '&nbsp;');

  const momentos = MOMENTOS.map(
    (m) => `
      <section class="momento" id="${esc(m.id)}">
        <h3 class="momento__titulo">
          <span class="momento__numero">${m.numero ?? '<span class="rombo" aria-hidden="true"></span>'}</span>
          <span>${esc(m.titulo)}</span>
        </h3>
        <div class="momento__cuerpo">
          <p class="momento__opciones">${listaDeOpciones(m.opciones)}</p>
          ${m.nota ? `<p class="momento__nota">${esc(m.nota)}</p>` : ''}
          <div class="eleccion">
            <span class="eleccion__etiqueta">Elegimos</span>
            ${campo(m.id, `${m.titulo}: canción elegida`)}
          </div>
        </div>
      </section>`,
  ).join('');

  const fotos = FOTOS.map((grupo) => `<li>${grupo.map(esc).join(' <span class="barra">/</span> ')}</li>`).join('');

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Eucaristías matrimoniales ${AÑO} | Agrupación Musical Scala</title>
<link href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400..700;1,6..96,400..700&family=Jost:wght@400;500;600&display=block" rel="stylesheet">
<style>
  @page { size: A4; margin: 0; }

  :root {
    --azul: #233160;
    --noche: #141c3f;
    --tinta: #1a2042;
    --texto: #3b4266;
    --suave: #6a7090;
    --oro: #b8955a;
    --oro-oscuro: #80622c;
    --oro-claro: #d9bf8c;
    --linea: #e3e6ef;
    --porcelana: #f5f6fa;
    --serif: "Bodoni Moda", Georgia, serif;
    --sans: "Jost", "Futura", sans-serif;
  }

  * { box-sizing: border-box; }

  html, body {
    margin: 0;
    padding: 0;
    background: #fff;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  body {
    font-family: var(--sans);
    font-size: 9.2pt;
    line-height: 1.45;
    color: var(--texto);
    font-kerning: normal;
    text-rendering: optimizeLegibility;
  }

  a { color: inherit; text-decoration: none; }
  h1, h2, h3, p, ol, ul { margin: 0; padding: 0; }

  /* --- Página A4 ------------------------------------------------------- */

  .pagina {
    position: relative;
    width: 210mm;
    height: 297mm;
    padding: 13mm 17mm 20mm;
    overflow: hidden;
    break-after: page;
  }

  .pagina:last-child { break-after: auto; }

  .pagina__cuerpo {
    height: 100%;
    overflow: hidden;
  }

  .pie {
    position: absolute;
    left: 17mm;
    right: 17mm;
    bottom: 9mm;
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    padding-top: 2.2mm;
    border-top: 0.5pt solid var(--oro-claro);
    font-size: 7.6pt;
    color: var(--suave);
  }

  .pie a { color: var(--oro-oscuro); }

  /* --- Encabezado (solo en la primera página) -------------------------- */

  .encabezado {
    text-align: center;
  }

  .marca {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 4mm;
    margin-bottom: 4mm;
  }

  .marca__emblema { width: 15mm; height: 15mm; }
  .marca__logotipo { width: 45mm; height: auto; }

  h1 {
    font-family: var(--serif);
    font-weight: 600;
    font-size: 24pt;
    line-height: 1.1;
    letter-spacing: 0.005em;
    color: var(--azul);
  }

  .encabezado__bajada {
    margin-top: 1.6mm;
    font-family: var(--serif);
    font-style: italic;
    font-size: 11.5pt;
    color: var(--oro-oscuro);
  }

  /* El pentagrama: cinco líneas de oro, el mismo motivo de la página web */
  .pentagrama {
    height: calc(4 * 1.25mm + 0.4pt);
    margin: 4.5mm 0 5mm;
    background: repeating-linear-gradient(
      to bottom,
      var(--oro) 0 0.4pt,
      transparent 0.4pt 1.25mm
    );
    opacity: 0.55;
  }

  /* --- Instrucciones --------------------------------------------------- */

  .pasos {
    padding: 3.8mm 5mm 3.6mm;
    background: var(--porcelana);
    border-left: 0.9mm solid var(--oro);
  }

  .pasos h2,
  .bloque h2 {
    font-family: var(--serif);
    font-weight: 600;
    font-size: 12.5pt;
    line-height: 1.2;
    color: var(--azul);
  }

  .pasos ol {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 5mm;
    margin-top: 2.6mm;
    list-style: none;
    counter-reset: paso;
  }

  .pasos li {
    position: relative;
    padding-left: 6.5mm;
    font-size: 8.8pt;
    line-height: 1.42;
    color: var(--tinta);
    counter-increment: paso;
  }

  .pasos li::before {
    content: counter(paso);
    position: absolute;
    left: 0;
    top: -1.2mm;
    font-family: var(--serif);
    font-weight: 600;
    font-size: 17pt;
    line-height: 1;
    color: var(--oro);
  }

  .pasos strong { font-weight: 600; color: var(--azul); }

  .pasos__ayuda {
    margin-top: 2.8mm;
    font-size: 7.8pt;
    color: var(--suave);
  }

  /* --- Bloques con título ---------------------------------------------- */

  .bloque { padding-top: 5.5mm; }

  .bloque__texto {
    margin-top: 1.4mm;
    max-width: 150mm;
    font-size: 8.8pt;
    color: var(--suave);
  }

  /* --- Datos de la boda ------------------------------------------------- */

  .datos {
    display: grid;
    grid-template-columns: 1fr 1fr;
    column-gap: 7mm;
    margin-top: 1mm;
  }

  .dato {
    display: flex;
    align-items: flex-end;
    gap: 2.5mm;
    padding-top: 1.8mm;
  }

  .dato--ancho { grid-column: 1 / -1; }

  .dato__etiqueta {
    flex: none;
    padding-bottom: 1.3mm;
    font-size: 8.8pt;
    color: var(--suave);
  }

  /* Línea para escribir: el campo rellenable del PDF cae exactamente aquí */
  .campo {
    display: block;
    flex: 1;
    height: 6.6mm;
    border-bottom: 0.6pt solid var(--oro-claro);
  }

  /* --- Repertorio: un momento por fila ---------------------------------- */

  .momento {
    display: grid;
    grid-template-columns: 43mm 1fr;
    column-gap: 5mm;
    padding: 2.6mm 0 2.3mm;
    border-top: 0.5pt solid var(--linea);
  }

  .bloque + .momento { margin-top: 2.5mm; }

  .momento__titulo {
    display: flex;
    align-items: baseline;
    gap: 2.2mm;
    font-family: var(--serif);
    font-weight: 600;
    font-size: 11pt;
    line-height: 1.25;
    color: var(--azul);
  }

  .momento__numero {
    flex: none;
    width: 5mm;
    font-size: 11pt;
    color: var(--oro);
  }

  .rombo {
    display: inline-block;
    width: 1.6mm;
    height: 1.6mm;
    margin-left: 0.6mm;
    background: var(--oro);
    transform: translateY(-0.5mm) rotate(45deg);
  }

  .momento__opciones {
    font-size: 9pt;
    line-height: 1.46;
    color: var(--texto);
  }

  /* Rombo dorado entre opciones (los títulos tienen comas: la coma no sirve de separador) */
  .nw { white-space: nowrap; }

  .sep {
    display: inline-block;
    width: 1.15mm;
    height: 1.15mm;
    margin: 0 0.6mm 0 1.9mm;
    background: var(--oro);
    transform: translateY(-0.45mm) rotate(45deg);
  }

  .momento__nota {
    margin-top: 0.8mm;
    font-family: var(--serif);
    font-style: italic;
    font-size: 9pt;
    color: var(--oro-oscuro);
  }

  .eleccion {
    display: flex;
    align-items: flex-end;
    gap: 2.5mm;
    margin-top: 0.4mm;
  }

  .eleccion__etiqueta {
    flex: none;
    padding-bottom: 1.2mm;
    font-family: var(--serif);
    font-style: italic;
    font-size: 9.5pt;
    color: var(--oro-oscuro);
  }

  /* --- Fotos y otras canciones ------------------------------------------ */

  .fotos {
    columns: 2;
    column-gap: 8mm;
    margin-top: 2.2mm;
    list-style: none;
    counter-reset: foto;
  }

  .fotos li {
    position: relative;
    padding: 0.5mm 0 0.5mm 7mm;
    break-inside: avoid;
    font-size: 9.1pt;
    line-height: 1.45;
    counter-increment: foto;
  }

  .fotos li::before {
    content: counter(foto);
    position: absolute;
    left: 0;
    font-family: var(--serif);
    font-weight: 600;
    color: var(--oro);
  }

  .barra { color: var(--oro); }

  .lineas .eleccion + .eleccion,
  .lineas .campo + .campo { margin-top: 1mm; }

  .lineas--solas { padding-top: 1.5mm; }

  /* --- Cierre ------------------------------------------------------------ */

  .idiomas {
    padding-top: 3.5mm;
    font-size: 8.8pt;
    color: var(--suave);
  }

  .bendicion {
    padding-top: 4.2mm;
    text-align: center;
    font-family: var(--serif);
    font-style: italic;
    font-size: 11.5pt;
    line-height: 1.5;
    color: var(--azul);
  }

  .bendicion small {
    display: block;
    margin-top: 1.6mm;
    font-family: var(--sans);
    font-style: normal;
    font-size: 8.8pt;
    color: var(--suave);
  }

  .envio {
    margin-top: 4.2mm;
    padding: 4.6mm 6mm 4.3mm;
    background: var(--azul);
    color: #fff;
    text-align: center;
  }

  .envio__frase {
    font-family: var(--serif);
    font-weight: 500;
    font-size: 14.5pt;
    line-height: 1.3;
  }

  .envio__frase a {
    color: var(--oro-claro);
    border-bottom: 0.6pt solid currentColor;
  }

  .envio__firma {
    margin-top: 1.6mm;
    font-size: 8.8pt;
    color: rgba(255, 255, 255, 0.75);
  }
</style>
</head>
<body>

<template id="plantilla-pagina">
  <div class="pagina">
    <div class="pagina__cuerpo"></div>
    <footer class="pie">
      <a href="${enlaceWhatsApp}">Envíen este documento por WhatsApp al ${telefono}</a>
      <span data-pagina></span>
    </footer>
  </div>
</template>

<div id="flujo">
  <header class="encabezado">
    <div class="marca">
      <img class="marca__emblema" src="../../assets/scala-emblema.svg" alt="">
      <img class="marca__logotipo" src="../../assets/scala-logotipo.svg" alt="Scala Grupo Musical">
    </div>
    <h1>Eucaristías matrimoniales ${AÑO}</h1>
    <p class="encabezado__bajada">Repertorio de la Agrupación Musical Scala, Cajamarca</p>
    <div class="pentagrama" aria-hidden="true"></div>
  </header>

  <section class="pasos">
    <h2>Cómo enviarnos su elección</h2>
    <ol>
      <li>Llenen este documento en el celular o la computadora, o imprímanlo y escriban a mano.</li>
      <li>Elijan una canción para cada momento de la misa. Si desean otra, anótenla en la última página.</li>
      <li>Envíenlo por <strong>WhatsApp al <a href="${enlaceWhatsApp}">${telefono}</a></strong>. Si lo llenaron a mano, basta una foto clara de cada página.</li>
    </ol>
    <p class="pasos__ayuda">Para escribir desde el celular, abran el archivo con Adobe Acrobat Reader, Google Drive o la app Archivos del iPhone.</p>
  </section>

  <section class="bloque">
    <h2>Datos de la boda</h2>
    <div class="datos">
      <div class="dato dato--ancho"><span class="dato__etiqueta">Nombres de los novios</span>${campo('novios', 'Nombres de los novios')}</div>
      <div class="dato dato--ancho"><span class="dato__etiqueta">Lugar</span>${campo('lugar', 'Lugar de la ceremonia')}</div>
      <div class="dato"><span class="dato__etiqueta">Fecha</span>${campo('fecha', 'Fecha')}</div>
      <div class="dato"><span class="dato__etiqueta">Hora</span>${campo('hora', 'Hora')}</div>
      <div class="dato dato--ancho"><span class="dato__etiqueta">Sacerdote celebrante</span>${campo('sacerdote', 'Sacerdote celebrante')}</div>
    </div>
  </section>

  <section class="bloque" data-con-siguiente>
    <h2>Repertorio</h2>
    <p class="bloque__texto">Estas son algunas de nuestras opciones para cada momento de la misa; tenemos muchas más canciones y melodías para coordinar con los novios, sus familiares y amigos. Las obras marcadas con (JCC) son composiciones de José Collantes Cubas, nuestro director.</p>
  </section>

  ${momentos}

  <section class="bloque" data-con-siguiente>
    <h2>Canciones durante las fotos</h2>
    <p class="bloque__texto">Al terminar la misa, mientras se toman las fotos.</p>
    <ol class="fotos">${fotos}</ol>
  </section>

  <section class="lineas">
    <div class="eleccion" style="margin-top: 2.5mm"><span class="eleccion__etiqueta">Elegimos</span>${campo('fotos-1', 'Canciones para las fotos')}</div>
    <div class="eleccion"><span class="eleccion__etiqueta" style="visibility: hidden">Elegimos</span>${campo('fotos-2', 'Canciones para las fotos (continuación)')}</div>
  </section>

  <section class="bloque" data-con-siguiente>
    <h2>Otras canciones o comentarios</h2>
    <p class="bloque__texto">Si desean una canción que no está en nuestro repertorio, escríbanla aquí y avísennos pronto para poder interpretarla en su matrimonio.</p>
  </section>

  <section class="lineas lineas--solas">
    ${campo('otras-1', 'Otras canciones o comentarios')}
    ${campo('otras-2', 'Otras canciones o comentarios (línea 2)')}
    ${campo('otras-3', 'Otras canciones o comentarios (línea 3)')}
  </section>

  <p class="idiomas">Interpretamos canciones en ${esc(IDIOMAS)}.</p>

  <section class="cierre">
    <p class="bendicion">Que Dios nos bendiga y que nuestra Madrecita, la Virgen María,<br>nos cubra siempre con su santo manto. La paz.<small>Muchas gracias y bendiciones.</small></p>
    <div class="envio">
      <p class="envio__frase">Envíen este documento por WhatsApp al <a href="${enlaceWhatsApp}">${telefono}</a></p>
      <p class="envio__firma">${esc(DIRECTOR)}</p>
    </div>
  </section>
</div>

<script>
  // Reparte los bloques en páginas A4 y mide dónde quedó cada línea para escribir.
  window.__maquetar = async () => {
    await document.fonts.ready;
    const pedidas = ['600 20px "Bodoni Moda"', 'italic 400 12px "Bodoni Moda"', '400 12px "Jost"', '600 12px "Jost"'];
    await Promise.all(pedidas.map((f) => document.fonts.load(f)));
    const cargadas = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, ''));
    for (const familia of ['Bodoni Moda', 'Jost']) {
      if (!cargadas.includes(familia)) throw new Error('No cargó la fuente ' + familia + ' (¿sin internet?)');
    }
    await Promise.all([...document.images].map((img) => img.decode()));

    const flujo = document.getElementById('flujo');
    const bloques = [...flujo.children];
    flujo.remove();

    const molde = document.getElementById('plantilla-pagina').content.firstElementChild;
    const paginas = [];
    const nueva = () => {
      const pagina = molde.cloneNode(true);
      document.body.append(pagina);
      paginas.push(pagina);
      return pagina.querySelector('.pagina__cuerpo');
    };
    const desborda = (cuerpo) => cuerpo.scrollHeight > cuerpo.clientHeight + 1;

    let cuerpo = nueva();
    for (const bloque of bloques) {
      cuerpo.append(bloque);
      if (!desborda(cuerpo)) continue;
      const mover = [bloque];
      const previo = bloque.previousElementSibling;
      if (previo && previo.hasAttribute('data-con-siguiente')) mover.unshift(previo);
      cuerpo = nueva();
      cuerpo.append(...mover);
      if (desborda(cuerpo)) throw new Error('Un bloque no cabe en una página: ' + (bloque.id || bloque.className));
    }
    paginas.forEach((p, i) => {
      p.querySelector('[data-pagina]').textContent = 'Página ' + (i + 1) + ' de ' + paginas.length;
    });

    const caja = (el) => el.getBoundingClientRect();
    return {
      paginas: paginas.length,
      anchoPagina: caja(paginas[0]).width,
      altoPagina: caja(paginas[0]).height,
      campos: [...document.querySelectorAll('.campo')].map((el) => {
        const pagina = el.closest('.pagina');
        const p = caja(pagina);
        const r = caja(el);
        return {
          nombre: el.dataset.campo,
          etiqueta: el.dataset.etiqueta,
          pagina: paginas.indexOf(pagina),
          x: r.left - p.left,
          y: r.top - p.top,
          ancho: r.width,
          alto: r.height,
        };
      }),
    };
  };
</script>
</body>
</html>`;
}
