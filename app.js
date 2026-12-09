(() => {
  'use strict';

  /* ======================================================================
     DATOS DE LA PROFORMA 2026
     Para cambiar precios, celebraciones o instrumentos, edite solo esta parte.
       r1 = Rubro 1, por hora: Misas de honras, bautizos y similares
       r2 = Rubro 2, por Misa: matrimonios, aniversarios, fiestas patronales
       null = tarifa a coordinar
     ====================================================================== */

  const WHATSAPP = '51976851811';

  const CELEBRACIONES = [
    { id: 'honras', nombre: 'Honras o defunción', rubro: 1 },
    { id: 'bautizo', nombre: 'Bautizo', rubro: 1 },
    { id: 'comunion', nombre: 'Primera comunión', rubro: 1 },
    { id: 'confirmacion', nombre: 'Confirmación', rubro: 1 },
    { id: 'novena', nombre: 'Novena', rubro: 1 },
    { id: 'matrimonio', nombre: 'Matrimonio', rubro: 2 },
    { id: 'aniversario', nombre: 'Aniversario de bodas', rubro: 2 },
    { id: 'patronal', nombre: 'Fiesta patronal', rubro: 2 },
    { id: 'institucional', nombre: 'Clausura, apertura o aniversario', rubro: 2 },
    { id: 'social', nombre: 'Recepción, pedida de mano o matrimonio civil', rubro: 3 },
    { id: 'concierto', nombre: 'Recital o concierto', rubro: 3 },
  ];

  const GRUPOS = [
    { rubro: 1, titulo: 'Misas que se cobran por hora' },
    { rubro: 2, titulo: 'Misas con tarifa por celebración' },
    { rubro: 3, titulo: 'Eventos sociales y conciertos' },
  ];

  // motivo: las notas que aparecen en el pentagrama (0 = línea inferior, 8 = línea superior)
  const MUSICOS = [
    // El director va siempre primero y viene marcado por defecto
    {
      id: 'piano', nombre: 'Tenor lírico ligero y piano', detalle: 'Dirección musical', r1: 150, r2: 200, variable: true, porDefecto: true, figura: 'negra',
      motivo: [[0, 2, 4], [1, 3, 5], [2, 4, 6], [1, 3, 5], [0, 2, 4], [-1, 1, 3], [0, 2, 4]],
    },
    {
      id: 'violin', nombre: 'Violín', r1: 100, r2: 130, figura: 'negra',
      motivo: [[6], [8], [7], [9], [8], [6], [7], [5], [6], [8]],
    },
    {
      id: 'cello', nombre: 'Violoncello', r1: 100, r2: 130, figura: 'blanca',
      motivo: [[0], [-2], [1], [-1], [2], [0], [-1]],
    },
    {
      id: 'flauta', nombre: 'Flauta traversa', detalle: 'Incluye clarinete', r1: 100, r2: 130, figura: 'negra',
      motivo: [[7], [9], [8], [10], [9], [7], [8], [6], [7], [9]],
    },
    {
      id: 'voces', nombre: 'Voz blanca femenina', detalle: 'Hasta tres voces', r1: 100, r2: 130, max: 3, figura: 'blanca',
      motivo: [[8, 6, 4], [9, 7, 5], [7, 5, 3], [8, 6, 4], [9, 7, 5], [8, 6, 4]],
    },
    {
      id: 'soprano', nombre: 'Soprano', detalle: 'Viaja desde Lima', r1: null, r2: null, figura: 'blanca',
      motivo: [[7], [9], [8], [10], [9], [8]],
    },
    {
      id: 'tenor', nombre: 'Tenor lírico-dramático', r1: 100, r2: 130, figura: 'negra',
      motivo: [[3], [5], [4], [6], [5], [3], [4], [2]],
    },
  ];

  const FORMACIONES = {
    'tenor-piano': { piano: 1 },
    'cuerdas-piano': { violin: 1, cello: 1, piano: 1 },
    'voces-piano': { voces: 3, piano: 1 },
    completo: { violin: 1, cello: 1, flauta: 1, voces: 3, tenor: 1, piano: 1 },
    reiniciar: { piano: 1 },
  };

  const HORAS_MIN = 1;
  const HORAS_MAX = 6;

  // Las horas se piden siempre; solo en el rubro 1 multiplican la tarifa
  const AYUDA_HORAS = {
    1: 'Estas Misas se cobran por hora.',
    2: 'La tarifa cubre la Misa. Si desea más tiempo, el director confirma el monto adicional.',
    3: 'Nos ayuda a coordinar el costo según la duración de su evento.',
  };

  /* ====================================================================== */

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
  const soles = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN', minimumFractionDigits: 2 });
  const dinero = (n) => soles.format(n);
  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
  const punteroFino = window.matchMedia('(hover: hover) and (pointer: fine)');
  const conMovimiento = () => !reducirMovimiento.matches;
  const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)'; // igual que --ease-out en styles.css

  const estado = {
    celebracion: 'matrimonio',
    horas: 1,
    seleccion: Object.fromEntries(MUSICOS.map((m) => [m.id, m.porDefecto ? 1 : 0])),
    nombre: '',
    fecha: '',
    hora: '',
    sitio: '',
    lugar: 'ciudad',
    intentoEnvio: false,
    arreglos: false,
    nArreglos: 1,
  };

  const celebracionActual = () => CELEBRACIONES.find((c) => c.id === estado.celebracion);

  /* --- Enlaces de WhatsApp ------------------------------------------------ */

  const enlaceWhatsApp = (texto) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;

  $$('[data-whatsapp]').forEach((a) => {
    a.href = enlaceWhatsApp('Hola, quisiera información sobre la Agrupación Musical Scala.');
  });

  /* --- Menú móvil --------------------------------------------------------- */

  const botonMenu = $('.navegacion__boton');
  const listaMenu = $('#menu');

  const cerrarMenu = () => {
    botonMenu.setAttribute('aria-expanded', 'false');
    listaMenu.classList.remove('is-abierta');
  };

  botonMenu.addEventListener('click', () => {
    const abrir = botonMenu.getAttribute('aria-expanded') !== 'true';
    botonMenu.setAttribute('aria-expanded', String(abrir));
    listaMenu.classList.toggle('is-abierta', abrir);
  });

  listaMenu.addEventListener('click', (e) => {
    if (e.target.closest('a')) cerrarMenu();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') cerrarMenu();
  });

  /* --- Animaciones al desplazarse ---------------------------------------- */

  // Índice de cada hijo para escalonar su entrada (--n)
  $$('[data-escalonar]').forEach((padre) => {
    [...padre.children].forEach((hijo, n) => hijo.style.setProperty('--n', n));
  });

  const revelables = $$('[data-revelar]');
  if ('IntersectionObserver' in window) {
    const observador = new IntersectionObserver((entradas) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        entrada.target.classList.add('is-visible');
        observador.unobserve(entrada.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0 });
    revelables.forEach((el) => observador.observe(el));
  } else {
    revelables.forEach((el) => el.classList.add('is-visible'));
  }

  // La marca de la cabecera aparece cuando el logo grande sale de vista
  const cabecera = $('.cabecera');
  const logoPortada = $('.logo-animado');
  if (cabecera && logoPortada && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entrada]) => {
      cabecera.classList.toggle('con-marca', !entrada.isIntersecting);
    }, { rootMargin: '-72px 0px 0px 0px' }).observe(logoPortada);
  } else if (cabecera) {
    cabecera.classList.add('con-marca');
  }

  /* --- Movimiento ---------------------------------------------------------
     Todo efecto continuo trabaja con transform/opacity y se detiene cuando ya
     no hay nada que mover. Con "reducir movimiento" activado no se inicia. */

  const portada = $('.portada');

  // Un solo manejador de desplazamiento por cuadro para todos los efectos
  const alDesplazar = [];
  let desplazamientoPendiente = false;
  window.addEventListener('scroll', () => {
    if (desplazamientoPendiente) return;
    desplazamientoPendiente = true;
    requestAnimationFrame(() => {
      desplazamientoPendiente = false;
      alDesplazar.forEach((f) => f());
    });
  }, { passive: true });

  // Parallax suave: el logo se aleja y se desvanece un poco al bajar.
  // Se escribe el transform en cada elemento (no una variable en el padre, que
  // obligaría a recalcular el estilo de toda la portada en cada cuadro).
  if (portada && conMovimiento()) {
    const logo = $('.logo-animado', portada);
    const texto = $('.portada__texto', portada);
    // Las claves de sol van más lento que el contenido: parecen estar más al fondo
    const claves = $$('.clave', portada).map((el, i) => ({ el, recorrido: i === 0 ? 150 : 80 }));
    let previo = -1;
    const mover = () => {
      const p = Math.min(1, Math.max(0, window.scrollY / (portada.offsetHeight || 1)));
      if (Math.abs(p - previo) < 0.001) return;
      previo = p;
      logo.style.transform = `translateY(${(p * 66).toFixed(1)}px)`;
      logo.style.opacity = (1 - p * 0.75).toFixed(3);
      texto.style.transform = `translateY(${(p * 16).toFixed(1)}px)`;
      claves.forEach((c) => { c.el.style.transform = `translateY(${(p * c.recorrido).toFixed(1)}px)`; });
    };
    alDesplazar.push(mover);
    mover();
  }

  // Progreso de lectura: con CSS (animation-timeline) donde se puede; si no, aquí
  const progreso = $('.cabecera__progreso');
  if (progreso && !(window.CSS && CSS.supports('animation-timeline: scroll()'))) {
    const avanzar = () => {
      const recorrido = document.documentElement.scrollHeight - window.innerHeight;
      const p = recorrido > 0 ? Math.min(1, window.scrollY / recorrido) : 0;
      progreso.style.transform = `scaleX(${p.toFixed(4)})`;
    };
    alDesplazar.push(avanzar);
    avanzar();
  }

  /* Título de la portada: cada palabra sube desde detrás de una máscara.
     El lector de pantalla recibe el título completo por aria-label. */
  const titulo = $('#titulo-portada');
  if (titulo && conMovimiento()) {
    const frase = titulo.textContent.trim().replace(/\s+/g, ' ');
    titulo.setAttribute('aria-label', frase);
    titulo.innerHTML = frase.split(' ')
      .map((p, i) => `<span class="palabra" aria-hidden="true"><span style="--p:${i}">${p}</span></span>`)
      .join(' ');
    titulo.classList.add('dividido');
  }

  /* Pentagrama de cuerdas: cada línea de la portada es una cuerda. Al cruzarla con
     el cursor (o al desplazar la página con el cursor encima) se pulsa y vibra con
     una oscilación amortiguada alrededor del punto tocado. En táctil, con un toque. */
  const svgCuerdas = $('[data-cuerdas]');
  if (svgCuerdas && portada && conMovimiento()) iniciarCuerdas(svgCuerdas);

  function iniciarCuerdas(svg) {
    const MARGEN = 12;      // px que el SVG sobresale por arriba del pentagrama
    const ALCANCE = 460;    // px de cuerda que vibran alrededor del toque
    const CAIDA = 0.42;     // s: constante de amortiguación
    const PASO = 8;         // px entre los puntos del trazo
    const ALTURAS = [0.5, 10.5, 20.5, 30.5, 40.5];
    const FRECUENCIAS = [7.4, 6.6, 5.9, 5.2, 4.6]; // Hz: la línea superior es la más aguda

    const compases = $$('.compas', svg);
    const cuerdas = $$('.cuerda', svg).map((trazo, i) => ({
      trazo, y: ALTURAS[i], f: FRECUENCIAS[i], pulsos: [], relativa: null,
    }));

    let ancho = 1000;
    let cuadro = 0;
    let puntero = null;
    let revisar = false;
    let ultimo = performance.now();

    const recta = (c) => `M0 ${c.y}H${ancho}`;

    // El viewBox sigue al ancho real: 1 unidad = 1 px, así las cuerdas nunca se deforman
    function medir() {
      ancho = Math.max(1, Math.round(svg.getBoundingClientRect().width));
      svg.setAttribute('viewBox', `0 ${-MARGEN} ${ancho} 65`);
      compases.forEach((c, k) => {
        const x = Math.round((ancho * (k + 1)) / 4) + 0.5;
        c.setAttribute('d', `M${x} 0.5V40.5`);
      });
      cuerdas.forEach((c) => {
        if (!c.pulsos.length) c.trazo.setAttribute('d', recta(c));
      });
    }

    function arrancar() {
      if (!cuadro) cuadro = requestAnimationFrame(tick);
    }

    function pulsar(c, x, amplitud) {
      c.pulsos.push({ x, a: amplitud, t0: performance.now() });
      if (c.pulsos.length > 4) c.pulsos.shift();
      arrancar();
    }

    // ¿El cursor cruzó alguna cuerda desde la última revisión? La fuerza del
    // pulso depende de la velocidad del cruce; el sentido, de su dirección.
    function detectarCruces(ahora) {
      if (!revisar || !puntero) return;
      revisar = false;
      const caja = svg.getBoundingClientRect();
      const x = puntero.x - caja.left;
      const dentro = x >= 0 && x <= caja.width;
      const dt = Math.max(8, ahora - ultimo);
      ultimo = ahora;

      for (const c of cuerdas) {
        const relativa = puntero.y - (caja.top + MARGEN + c.y);
        const previa = c.relativa;
        c.relativa = relativa;
        if (!dentro || previa === null || (previa < 0) === (relativa < 0)) continue;
        const salto = relativa - previa;
        if (Math.abs(salto) > 160) continue;
        const amplitud = Math.min(8, 1.8 + (Math.abs(salto) / dt) * 5);
        pulsar(c, x, amplitud * Math.sign(salto));
      }
    }

    // Suma de los pulsos activos: cada uno es una campana (coseno al cuadrado)
    // que oscila y se apaga. Solo se calculan puntos donde la cuerda se mueve.
    function forma(c, ahora) {
      c.pulsos = c.pulsos.filter((p) => ahora - p.t0 < CAIDA * 7000);
      if (!c.pulsos.length) return { d: recta(c), fuerza: 0 };

      const ondas = c.pulsos.map((p) => {
        const t = (ahora - p.t0) / 1000;
        return { x: p.x, d: p.a * Math.exp(-t / CAIDA) * Math.cos(2 * Math.PI * c.f * t) };
      });
      const desde = Math.max(0, Math.min(...ondas.map((o) => o.x)) - ALCANCE / 2);
      const hasta = Math.min(ancho, Math.max(...ondas.map((o) => o.x)) + ALCANCE / 2);

      let d = `M0 ${c.y}L${desde.toFixed(1)} ${c.y}`;
      let fuerza = 0;
      for (let x = desde + PASO; x < hasta; x += PASO) {
        let y = 0;
        for (const o of ondas) {
          const u = (x - o.x) / ALCANCE;
          if (u > -0.5 && u < 0.5) {
            const s = Math.cos(Math.PI * u);
            y += o.d * s * s;
          }
        }
        fuerza = Math.max(fuerza, Math.abs(y));
        d += `L${x.toFixed(1)} ${(c.y + y).toFixed(2)}`;
      }
      return { d: `${d}L${hasta.toFixed(1)} ${c.y}H${ancho}`, fuerza };
    }

    function tick(ahora) {
      cuadro = 0;
      detectarCruces(ahora);
      let sonando = false;
      for (const c of cuerdas) {
        const { d, fuerza } = forma(c, ahora);
        c.trazo.setAttribute('d', d);
        // La cuerda se ilumina mientras suena
        c.trazo.style.strokeOpacity = fuerza > 0.05 ? (0.4 + Math.min(0.5, fuerza / 10)).toFixed(3) : '';
        if (c.pulsos.length) sonando = true;
      }
      if (sonando) arrancar();
    }

    portada.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      puntero = { x: e.clientX, y: e.clientY };
      revisar = true;
      arrancar();
    }, { passive: true });

    portada.addEventListener('pointerleave', () => {
      puntero = null;
      cuerdas.forEach((c) => { c.relativa = null; });
    });

    // Con el cursor quieto, al desplazar la página las cuerdas pasan bajo él y suenan
    alDesplazar.push(() => {
      if (!puntero) return;
      revisar = true;
      arrancar();
    });

    // Táctil: un toque cerca del pentagrama pulsa la cuerda más próxima
    portada.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      const caja = svg.getBoundingClientRect();
      const relativa = e.clientY - (caja.top + MARGEN);
      let cercana = null;
      let distancia = Infinity;
      cuerdas.forEach((c) => {
        const d = Math.abs(relativa - c.y);
        if (d < distancia) { distancia = d; cercana = c; }
      });
      if (cercana && distancia < 22) pulsar(cercana, e.clientX - caja.left, 5);
    }, { passive: true });

    medir();
    if ('ResizeObserver' in window) new ResizeObserver(medir).observe(svg);
    else window.addEventListener('resize', medir);

    // Arpegio inicial: al terminar de dibujarse, las cuerdas suenan solas de grave a
    // agudo. Es el momento final de la portada y enseña que se pueden tocar.
    setTimeout(() => {
      const caja = svg.getBoundingClientRect();
      if (caja.bottom < 0 || caja.top > window.innerHeight) return;
      [4, 3, 2, 1, 0].forEach((i, k) => {
        setTimeout(() => pulsar(cuerdas[i], ancho * (0.22 + k * 0.14), k % 2 ? -3.4 : 3.4), k * 120);
      });
    }, 2900);
  }

  // Luz de la portada: sigue al cursor con un retardo suave (independiente de los fps)
  const luz = $('.portada__luz');
  if (luz && portada && punteroFino.matches && conMovimiento()) {
    const actual = { x: 0, y: 0 };
    const objetivo = { x: 0, y: 0 };
    let cuadroLuz = 0;
    let previo = 0;

    const seguir = (ahora) => {
      const k = 1 - Math.pow(0.91, Math.min(64, ahora - (previo || ahora - 16.7)) / 16.7);
      previo = ahora;
      actual.x += (objetivo.x - actual.x) * k;
      actual.y += (objetivo.y - actual.y) * k;
      luz.style.transform = `translate3d(${actual.x.toFixed(1)}px, ${actual.y.toFixed(1)}px, 0)`;
      const resta = Math.abs(objetivo.x - actual.x) + Math.abs(objetivo.y - actual.y);
      cuadroLuz = resta > 0.5 ? requestAnimationFrame(seguir) : 0;
      if (!cuadroLuz) previo = 0;
    };
    const mover = () => {
      if (!cuadroLuz) cuadroLuz = requestAnimationFrame(seguir);
    };

    portada.addEventListener('pointermove', (e) => {
      const caja = portada.getBoundingClientRect();
      objetivo.x = e.clientX - (caja.left + caja.width * 0.5);
      objetivo.y = e.clientY - (caja.top + caja.height * 0.36);
      mover();
    }, { passive: true });

    portada.addEventListener('pointerleave', () => {
      objetivo.x = 0;
      objetivo.y = 0;
      mover();
    });
  }

  /* Cinta de celebraciones: se desliza sola; al desplazar la página acelera con la
     velocidad del gesto y vuelve a su paso. Con el cursor encima se detiene suavemente. */
  const pista = $('[data-cinta]');
  if (pista && pista.animate && conMovimiento()) iniciarCinta(pista);

  function iniciarCinta(pista) {
    const VELOCIDAD = 42; // px por segundo
    const cinta = pista.parentElement;
    const grupo = $('.cinta__grupo', pista);
    let animacion = null;
    let tasa = 1;
    let base = 1;
    let impulso = 0;
    let cuadro = 0;
    let ultimaY = window.scrollY;
    let ultimaT = performance.now();

    // Copias suficientes para cubrir la pantalla; el bucle avanza exactamente un grupo
    function montar() {
      $$('.cinta__grupo', pista).slice(1).forEach((g) => g.remove());
      const largo = grupo.getBoundingClientRect().width;
      if (!largo) return;
      const copias = Math.max(2, Math.ceil(window.innerWidth / largo) + 1);
      for (let k = 1; k < copias; k++) pista.append(grupo.cloneNode(true));

      const duracion = (largo / VELOCIDAD) * 1000;
      let fase = 0;
      if (animacion) {
        const anterior = animacion.effect.getTiming().duration;
        fase = ((animacion.currentTime || 0) % anterior) / anterior;
        animacion.cancel();
      }
      animacion = pista.animate(
        [{ transform: 'translateX(0)' }, { transform: `translateX(${-largo}px)` }],
        { duration: duracion, iterations: Infinity },
      );
      animacion.currentTime = fase * duracion;
      animacion.playbackRate = tasa;
    }

    function ajustar(ahora) {
      const dt = Math.max(1, ahora - ultimaT);
      const v = Math.abs(window.scrollY - ultimaY) / dt; // px/ms
      ultimaY = window.scrollY;
      ultimaT = ahora;
      impulso = Math.max(impulso * Math.pow(0.9, dt / 16.7), Math.min(5, v * 4));
      const objetivo = base + impulso;
      tasa += (objetivo - tasa) * (1 - Math.pow(0.88, dt / 16.7));
      if (animacion) {
        if (animacion.updatePlaybackRate) animacion.updatePlaybackRate(tasa);
        else animacion.playbackRate = tasa;
      }
      cuadro = Math.abs(objetivo - tasa) > 0.01 || impulso > 0.01 ? requestAnimationFrame(ajustar) : 0;
    }

    function avivar() {
      if (cuadro) return;
      ultimaT = performance.now();
      cuadro = requestAnimationFrame(ajustar);
    }

    alDesplazar.push(avivar);

    if (punteroFino.matches) {
      cinta.addEventListener('pointerenter', () => { base = 0; avivar(); });
      cinta.addEventListener('pointerleave', () => { base = 1; avivar(); });
    }

    // Fuera de pantalla no gasta cuadros
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entrada]) => {
        if (!animacion) return;
        if (entrada.isIntersecting) animacion.play();
        else animacion.pause();
      }).observe(cinta);
    }

    let anchoVentana = window.innerWidth;
    window.addEventListener('resize', () => {
      if (window.innerWidth === anchoVentana) return; // en móvil, la barra de direcciones cambia solo el alto
      anchoVentana = window.innerWidth;
      montar();
    });

    montar();
    if (document.fonts) document.fonts.ready.then(montar);
  }

  /* Menú: indica la sección en pantalla. Una copia del menú en blanco y oro se
     recorta sobre el enlace activo y el recorte se desliza de un enlace a otro. */
  if (listaMenu && 'IntersectionObserver' in window) {
    const copia = listaMenu.cloneNode(true);
    copia.removeAttribute('id');
    copia.classList.add('navegacion__activa');
    copia.setAttribute('aria-hidden', 'true');
    $$('a', copia).forEach((a) => { a.tabIndex = -1; });
    listaMenu.after(copia);

    const enlaces = $$('a', listaMenu);
    const SECCIONES = {
      inicio: null,
      servicios: '#servicios',
      ensamble: '#ensamble',
      presupuesto: '#presupuesto',
      condiciones: '#presupuesto',
      contacto: '#contacto',
    };
    let enBanda = 'inicio';
    let actual;

    const recortar = () => {
      const enlace = enlaces.find((a) => a.hash === actual);
      copia.classList.toggle('is-visible', Boolean(enlace));
      if (!enlace) return;
      const lista = listaMenu.getBoundingClientRect();
      const caja = enlace.getBoundingClientRect();
      if (!lista.width) return; // menú móvil cerrado
      copia.style.clipPath = `inset(-14px ${(lista.right - caja.right).toFixed(1)}px -14px ${(caja.left - lista.left).toFixed(1)}px)`;
    };

    // Al final de la página el pie no siempre alcanza la franja central: cuenta como Contacto
    const decidir = () => {
      const alFinal = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const nueva = alFinal ? '#contacto' : SECCIONES[enBanda];
      if (nueva === actual) return;
      actual = nueva;
      recortar();
    };

    const observador = new IntersectionObserver((entradas) => {
      // Primero las salidas: si la franja queda sobre la cinta (sin sección), no se marca nada
      entradas.forEach((e) => { if (!e.isIntersecting && e.target.id === enBanda) enBanda = 'inicio'; });
      entradas.forEach((e) => { if (e.isIntersecting) enBanda = e.target.id; });
      decidir();
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(SECCIONES).forEach((id) => {
      const seccion = document.getElementById(id);
      if (seccion) observador.observe(seccion);
    });

    alDesplazar.push(decidir);
    if ('ResizeObserver' in window) new ResizeObserver(recortar).observe(listaMenu);
    if (document.fonts) document.fonts.ready.then(recortar);
  }

  /* --- Calculadora -------------------------------------------------------- */

  const raiz = $('[data-calculadora]');
  if (!raiz) return;

  function pintarCelebraciones() {
    $('[data-celebraciones]').innerHTML = GRUPOS.map((g) => `
      <div class="grupo-celebracion" role="radiogroup" aria-labelledby="grupo-${g.rubro}">
        <p class="grupo-celebracion__titulo" id="grupo-${g.rubro}">${g.titulo}</p>
        <div class="chips">
          ${CELEBRACIONES.filter((c) => c.rubro === g.rubro).map((c) => `
            <label class="chip">
              <input type="radio" name="celebracion" value="${c.id}"${c.id === estado.celebracion ? ' checked' : ''}>
              <span>${c.nombre}</span>
            </label>`).join('')}
        </div>
      </div>`).join('');
  }

  // Dibuja las notas de un instrumento sobre su pentagrama
  function notasHTML(m) {
    const capas = m.max ? Math.max(1, estado.seleccion[m.id]) : Infinity;
    const total = m.motivo.length;

    return m.motivo.map((acorde, i) => {
      const alturas = acorde.slice(0, capas);
      const ys = alturas.map((p) => 48 - p * 4);
      const yMin = Math.min(...ys);
      const yMax = Math.max(...ys);
      const media = alturas.reduce((a, b) => a + b, 0) / alturas.length;
      const x = 5 + (i * 86) / (total - 1);

      const plica = media < 4
        ? `<i class="plica plica--arriba" style="top:${yMin - 26}px;height:${yMax - yMin + 26}px"></i>`
        : `<i class="plica plica--abajo" style="top:${yMin}px;height:${yMax - yMin + 26}px"></i>`;

      let adicionales = '';
      const pMin = Math.min(...alturas);
      const pMax = Math.max(...alturas);
      for (let q = -2; q >= pMin; q -= 2) adicionales += `<i class="linea-adicional" style="top:${48 - q * 4}px"></i>`;
      for (let q = 10; q <= pMax; q += 2) adicionales += `<i class="linea-adicional" style="top:${48 - q * 4}px"></i>`;

      const cabezas = ys.map((y) => `<i class="cabeza cabeza--${m.figura}" style="top:${y}px"></i>`).join('');

      // --t: posición relativa; la nota aparece cuando el cabezal de lectura pasa por ella
      return `<span class="nota" style="left:calc(${x.toFixed(2)}% - 5px);--t:${(x / 100).toFixed(3)}">${adicionales}${cabezas}${plica}</span>`;
    }).join('');
  }

  function filaHTML(m, indice) {
    const nombre = `
      <span class="fila__nombre">
        <span class="fila__indicador" aria-hidden="true"></span>
        <span>${m.nombre}${m.detalle ? `<small>${m.detalle}</small>` : ''}</span>
      </span>`;
    const pentagrama = `
      <span class="pentagrama" aria-hidden="true">
        <span class="pentagrama__lineas"></span>
        <span data-notas>${notasHTML(m)}</span>
      </span>`;

    if (m.max) {
      return `
        <li class="fila fila--cantidad" data-id="${m.id}" style="--fila:${indice}">
          <div class="fila__cuerpo" data-alternar>
            ${nombre}
            ${pentagrama}
            <span class="fila__precio">
              <span data-precio></span>
              <span class="contador contador--pequeno" role="group" aria-label="Cantidad de voces blancas">
                <button type="button" data-cantidad="-1" aria-label="Quitar una voz">−</button>
                <output data-cantidad-valor>0</output>
                <button type="button" data-cantidad="1" aria-label="Agregar una voz">+</button>
              </span>
            </span>
          </div>
        </li>`;
    }

    return `
      <li class="fila" data-id="${m.id}" style="--fila:${indice}">
        <input type="checkbox" class="fila__check" id="musico-${m.id}" data-musico="${m.id}">
        <label class="fila__cuerpo" for="musico-${m.id}">
          ${nombre}
          ${pentagrama}
          <span class="fila__precio" data-precio></span>
        </label>
      </li>`;
  }

  function pintarSistema() {
    $('[data-sistema]').innerHTML = MUSICOS.map((m, i) => filaHTML(m, i)).join('');
  }

  const filaDe = (id) => $(`.fila[data-id="${id}"]`);

  function repintarNotas(id) {
    const m = MUSICOS.find((x) => x.id === id);
    const fila = filaDe(id);
    if (m && fila) $('[data-notas]', fila).innerHTML = notasHTML(m);
  }

  // Un instrumento elegido a mano entra sin esperar (el retardo es solo para el tutti)
  const sinRetardo = (id) => filaDe(id).style.setProperty('--retardo', '0ms');

  /* --- Respuestas visuales ------------------------------------------------ */

  const ultimoContenido = new WeakMap();
  const ultimoNumero = new WeakMap();

  // Cambia el contenido y, solo si de verdad cambió, lo hace entrar rodando:
  // desde abajo si el valor sube, desde arriba si baja.
  function rodar(el, html, direccion = -1) {
    if (ultimoContenido.get(el) === html) return;
    const habia = ultimoContenido.has(el);
    ultimoContenido.set(el, html);
    el.innerHTML = html;
    if (!habia || !conMovimiento() || !el.animate) return;
    el.animate(
      [{ opacity: 0, transform: `translateY(${direccion * 0.45}em)` }, { opacity: 1, transform: 'none' }],
      { duration: 220, easing: EASE_OUT },
    );
  }

  function rodarNumero(el, numero, texto) {
    const previo = ultimoNumero.get(el);
    ultimoNumero.set(el, numero);
    rodar(el, texto, previo === undefined || numero >= previo ? 1 : -1);
  }

  // Repinta una lista solo si cambió, y marca como nuevas las filas que no estaban
  function pintarLista(ul, items, plantilla) {
    const html = items.map(plantilla).join('');
    if (ultimoContenido.get(ul) === html) return;
    const habia = ultimoContenido.has(ul);
    const previas = new Set($$('[data-clave]', ul).map((li) => li.dataset.clave));
    ultimoContenido.set(ul, html);
    ul.innerHTML = html;
    if (!habia || !conMovimiento()) return;
    let n = 0;
    $$('[data-clave]', ul).forEach((li) => {
      if (previas.has(li.dataset.clave)) return;
      li.style.setProperty('--n', n++);
      li.classList.add('is-nueva');
    });
  }

  function sacudir(el) {
    if (!conMovimiento() || !el.animate) return;
    el.animate(
      [
        { transform: 'none' },
        { transform: 'translateX(-6px)' },
        { transform: 'translateX(5px)' },
        { transform: 'translateX(-3px)' },
        { transform: 'translateX(2px)' },
        { transform: 'none' },
      ],
      { duration: 300, easing: 'ease-out' },
    );
  }

  function textoPrecio(m, rubro) {
    if (m.r1 == null) return 'A coordinar<small>tarifa y viaje</small>';
    const precio = rubro === 1 ? m.r1 : m.r2;
    const unidad = rubro === 1 ? 'por hora' : rubro === 2 ? 'por Misa' : 'desde';
    return `${dinero(precio)}<small>${m.max ? 'cada voz, ' : ''}${unidad}</small>`;
  }

  function calcular() {
    const cel = celebracionActual();
    const horas = cel.rubro === 1 ? estado.horas : 1;
    const lineas = [];
    const pendientes = [];
    let total = 0;

    if (cel.rubro === 3) {
      pendientes.push('En eventos sociales y conciertos el costo se coordina según sus requerimientos y puede ser igual o mayor al de una Misa.');
    }
    if (cel.rubro === 2 && estado.horas > 1) {
      pendientes.push(`Pidió ${plural(estado.horas, 'hora', 'horas')} de música: la tarifa cubre la Misa y el director confirma el monto del tiempo adicional.`);
    }

    for (const m of MUSICOS) {
      const cantidad = estado.seleccion[m.id];
      if (!cantidad) continue;

      if (m.r1 == null) {
        lineas.push({ clave: m.id, nombre: m.nombre, detalle: m.detalle, monto: null });
        pendientes.push('La soprano reside en Lima: su tarifa y su viaje se coordinan aparte.');
        continue;
      }

      const unitario = cel.rubro === 1 ? m.r1 : m.r2;
      const subtotal = unitario * cantidad * horas;
      const partes = [cantidad > 1 ? `${cantidad} × ${dinero(unitario)}` : dinero(unitario)];
      if (cel.rubro === 1) partes.push(plural(horas, 'hora', 'horas'));

      total += subtotal;
      lineas.push({
        clave: m.id,
        nombre: cantidad > 1 ? `${m.nombre} (${cantidad})` : m.nombre,
        detalle: partes.join(' × '),
        monto: subtotal,
      });

      if (m.variable) pendientes.push('La tarifa de tenor y piano puede variar según el tipo de Eucaristía o evento.');
    }

    if (estado.lugar === 'fuera') {
      pendientes.push('Fuera de la ciudad se coordina un monto adicional por movilidad.');
    }
    if (estado.arreglos) {
      pendientes.push(`Arreglos musicales (${plural(estado.nArreglos, 'canción', 'canciones')}): se suma un costo simbólico por cada uno.`);
    }

    return { cel, horas, lineas, pendientes, total };
  }

  function contexto(cel) {
    if (cel.rubro === 1) return `${cel.nombre}, tarifa por hora`;
    if (cel.rubro === 2) return `${cel.nombre}, tarifa por Misa`;
    return `${cel.nombre}, monto a coordinar`;
  }

  function fechaLegible(iso) {
    const [a, m, d] = iso.split('-').map(Number);
    if (!a || !m || !d) return iso;
    return new Date(a, m - 1, d).toLocaleDateString('es-PE', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    });
  }

  function horaLegible(hhmm) {
    const [h, m] = hhmm.split(':').map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
    return new Date(2000, 0, 1, h, m).toLocaleTimeString('es-PE', { hour: 'numeric', minute: '2-digit' });
  }

  const zona = () => (estado.lugar === 'fuera' ? 'fuera de la ciudad de Cajamarca' : 'ciudad de Cajamarca');

  const lugarCompleto = () => `${estado.sitio.trim()} (${zona()})`;

  const escapar = (texto) => texto.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Fecha, hora y lugar son obligatorios para enviar la cotización
  function camposFaltantes() {
    const faltan = [];
    if (!estado.fecha || estado.fecha < campoFecha.min) faltan.push('fecha');
    if (!estado.hora) faltan.push('hora');
    if (!estado.sitio.trim()) faltan.push('sitio');
    return faltan;
  }

  function mensajeWhatsApp(r) {
    const l = ['Hola, quisiera cotizar a la Agrupación Musical Scala.'];
    if (estado.nombre.trim()) l.push(`Mi nombre es ${estado.nombre.trim()}.`);
    l.push('');
    l.push(`Celebración: ${r.cel.nombre}`);
    l.push(`Fecha: ${estado.fecha ? fechaLegible(estado.fecha) : 'por indicar'}`);
    l.push(`Hora: ${estado.hora ? horaLegible(estado.hora) : 'por indicar'}`);
    l.push(`Lugar: ${estado.sitio.trim() ? lugarCompleto() : zona()}`);
    l.push(`Duración: ${plural(estado.horas, 'hora', 'horas')}`);

    if (r.lineas.length) {
      l.push('', 'Formación:');
      r.lineas.forEach((x) => l.push(`- ${x.nombre}`));
      l.push('', `Total referencial de la calculadora: ${r.cel.rubro === 3 ? 'desde ' : ''}${dinero(r.total)}`);
    }
    if (estado.arreglos) {
      l.push(`Arreglos: ${plural(estado.nArreglos, 'canción', 'canciones')} fuera del repertorio`);
    }
    l.push('', 'Gracias.');
    return l.join('\n');
  }

  // El total cambia con un conteo breve; el lector de pantalla oye solo el valor final
  let totalMostrado = 0;
  let totalPintado = false;
  let cuadro = 0;
  let avisoPendiente = 0;
  let respaldo = 0;

  function mostrarTotal(valor, prefijo) {
    const salidas = [$('[data-total]'), $('[data-barra-total]')];
    const pintar = (v) => {
      totalMostrado = v;
      const texto = dinero(Math.round(v));
      salidas.forEach((s) => { s.textContent = texto; });
    };

    cancelAnimationFrame(cuadro);
    const desde = totalMostrado;

    // El total late una vez desde su borde cuando cambia (no al cargar)
    if (totalPintado && desde !== valor && conMovimiento()) {
      salidas.forEach((s) => s.animate?.(
        [{ transform: 'scale(1.06)' }, { transform: 'none' }],
        { duration: 280, easing: EASE_OUT },
      ));
    }
    totalPintado = true;

    if (reducirMovimiento.matches || desde === valor) {
      pintar(valor);
    } else {
      const inicio = performance.now();
      const duracion = 420;
      const paso = (t) => {
        const k = Math.min(1, (t - inicio) / duracion);
        pintar(desde + (valor - desde) * (1 - Math.pow(1 - k, 3)));
        if (k < 1) cuadro = requestAnimationFrame(paso);
      };
      cuadro = requestAnimationFrame(paso);
    }

    // Respaldo: si el navegador pausa los cuadros (pestaña en segundo plano), fija el valor final
    clearTimeout(respaldo);
    respaldo = setTimeout(() => {
      cancelAnimationFrame(cuadro);
      pintar(valor);
    }, 520);

    clearTimeout(avisoPendiente);
    avisoPendiente = setTimeout(() => {
      $('[data-anuncio]').textContent = `${prefijo}: ${dinero(valor)}`;
    }, 500);
  }

  let listoAntes = null;

  function actualizar() {
    const r = calcular();
    const rubro = r.cel.rubro;

    // Filas de la partitura
    for (const m of MUSICOS) {
      const fila = $(`.fila[data-id="${m.id}"]`);
      const cantidad = estado.seleccion[m.id];
      fila.classList.toggle('is-activa', cantidad > 0);
      rodar($('[data-precio]', fila), textoPrecio(m, rubro));

      if (m.max) {
        rodarNumero($('[data-cantidad-valor]', fila), cantidad, String(cantidad));
        $('[data-cantidad="-1"]', fila).disabled = cantidad <= 0;
        $('[data-cantidad="1"]', fila).disabled = cantidad >= m.max;
      } else {
        $('.fila__check', fila).checked = cantidad > 0;
      }
    }

    // Horas de música: visibles siempre; la ayuda explica cómo influyen en el precio
    $('[data-duracion-ayuda]').textContent = AYUDA_HORAS[rubro];
    rodarNumero($('[data-horas-valor]'), estado.horas, plural(estado.horas, 'hora', 'horas'));
    $('[data-horas="-1"]').disabled = estado.horas <= HORAS_MIN;
    $('[data-horas="1"]').disabled = estado.horas >= HORAS_MAX;

    // Resumen
    $('[data-resumen-contexto]').textContent = contexto(r.cel);

    const dato = (titulo, valor) => `
      <div>
        <dt>${titulo}</dt>
        <dd${valor ? '' : ' class="por-indicar"'}>${valor ? escapar(valor) : 'Por indicar'}</dd>
      </div>`;
    $('[data-resumen-evento]').innerHTML =
      dato('Fecha', estado.fecha ? fechaLegible(estado.fecha) : '') +
      dato('Hora', estado.hora ? horaLegible(estado.hora) : '') +
      dato('Duración', plural(estado.horas, 'hora', 'horas')) +
      dato('Lugar', estado.sitio.trim() ? lugarCompleto() : '');

    // Errores: solo después del primer intento de envío
    const faltan = camposFaltantes();
    ['fecha', 'hora', 'sitio'].forEach((campo) => {
      const entrada = $(`[data-campo="${campo}"]`);
      const error = $(`[data-error="${campo}"]`);
      const mostrar = estado.intentoEnvio && faltan.includes(campo);
      error.hidden = !mostrar;
      if (campo === 'fecha' && estado.fecha && estado.fecha < campoFecha.min) {
        error.textContent = 'Esa fecha ya pasó. Elija una fecha próxima.';
      } else if (campo === 'fecha') {
        error.textContent = 'Indique la fecha del evento.';
      }
      if (mostrar) {
        entrada.setAttribute('aria-invalid', 'true');
        entrada.setAttribute('aria-describedby', error.id);
      } else {
        entrada.removeAttribute('aria-invalid');
        entrada.removeAttribute('aria-describedby');
      }
    });
    $('[data-aviso-envio]').hidden = !(estado.intentoEnvio && faltan.length);

    // Con fecha, hora y lugar completos, el botón de envío destella una vez
    const listo = faltan.length === 0;
    if (listo && listoAntes === false && conMovimiento()) {
      const enviar = $('[data-enviar]');
      enviar.classList.remove('is-lista');
      void enviar.offsetWidth; // reinicia la animación si ya había corrido
      enviar.classList.add('is-lista');
    }
    listoAntes = listo;

    pintarLista(
      $('[data-resumen-lineas]'),
      r.lineas.length ? r.lineas : [{ clave: 'vacio' }],
      (x) => (x.clave === 'vacio'
        ? '<li class="resumen__vacio" data-clave="vacio">Elija los músicos en la partitura para ver el total.</li>'
        : `
          <li data-clave="${escapar(x.clave)}">
            <span>${x.nombre}${x.detalle ? `<small>${x.detalle}</small>` : ''}</span>
            <span class="resumen__monto">${x.monto == null ? 'A coordinar' : dinero(x.monto)}</span>
          </li>`),
    );

    pintarLista(
      $('[data-resumen-pendientes]'),
      r.pendientes,
      (p) => `<li data-clave="${escapar(p)}">${p}</li>`,
    );

    const etiqueta = rubro === 3 ? 'Desde' : 'Total referencial';
    $('[data-total-etiqueta]').textContent = etiqueta;
    $('[data-barra-etiqueta]').textContent = etiqueta;
    mostrarTotal(r.total, etiqueta);

    $('[data-enviar]').href = enlaceWhatsApp(mensajeWhatsApp(r));
  }

  function fijarCantidad(id, valor) {
    const m = MUSICOS.find((x) => x.id === id);
    const tope = m.max || 1;
    const nuevo = Math.min(tope, Math.max(0, valor));
    if (nuevo === estado.seleccion[id]) return;
    estado.seleccion[id] = nuevo;
    if (m.max && nuevo > 0) repintarNotas(id);
  }

  /* --- Eventos ------------------------------------------------------------ */

  pintarCelebraciones();
  pintarSistema();

  const campoFecha = $('[data-campo="fecha"]');
  const hoy = new Date();
  campoFecha.min = new Date(hoy.getTime() - hoy.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  raiz.addEventListener('change', (e) => {
    const t = e.target;

    if (t.name === 'celebracion') {
      estado.celebracion = t.value;
    } else if (t.matches('[data-musico]')) {
      sinRetardo(t.dataset.musico);
      fijarCantidad(t.dataset.musico, t.checked ? 1 : 0);
    } else if (t.matches('[data-campo="lugar"]')) {
      estado.lugar = t.value;
    } else if (t.matches('[data-campo="arreglos"]')) {
      estado.arreglos = t.checked;
      $('[data-arreglos-cantidad]').hidden = !t.checked;
    } else {
      return;
    }
    actualizar();
  });

  raiz.addEventListener('input', (e) => {
    const t = e.target;
    if (t.matches('[data-campo="nombre"]')) estado.nombre = t.value;
    else if (t.matches('[data-campo="fecha"]')) estado.fecha = t.value;
    else if (t.matches('[data-campo="hora"]')) estado.hora = t.value;
    else if (t.matches('[data-campo="sitio"]')) estado.sitio = t.value;
    else if (t.matches('[data-campo="nArreglos"]')) estado.nArreglos = Math.min(30, Math.max(1, parseInt(t.value, 10) || 1));
    else return;
    actualizar();
  });

  raiz.addEventListener('click', (e) => {
    const t = e.target;

    const botonHoras = t.closest('[data-horas]');
    if (botonHoras) {
      estado.horas = Math.min(HORAS_MAX, Math.max(HORAS_MIN, estado.horas + Number(botonHoras.dataset.horas)));
      actualizar();
      return;
    }

    const botonCantidad = t.closest('[data-cantidad]');
    if (botonCantidad) {
      const id = botonCantidad.closest('.fila').dataset.id;
      sinRetardo(id);
      fijarCantidad(id, estado.seleccion[id] + Number(botonCantidad.dataset.cantidad));
      actualizar();
      return;
    }

    // Tocar la fila de voces (fuera del contador) agrega una voz o las quita todas
    const filaAlternable = t.closest('[data-alternar]');
    if (filaAlternable && !t.closest('.contador')) {
      const id = filaAlternable.closest('.fila').dataset.id;
      sinRetardo(id);
      fijarCantidad(id, estado.seleccion[id] > 0 ? 0 : 1);
      actualizar();
      return;
    }

    const botonFormacion = t.closest('[data-formacion]');
    if (botonFormacion) {
      const formacion = FORMACIONES[botonFormacion.dataset.formacion] || {};
      const antes = { ...estado.seleccion };
      MUSICOS.forEach((m) => fijarCantidad(m.id, formacion[m.id] || 0));

      // Tutti: los instrumentos que se suman entran uno tras otro, como una orquesta que se une
      let orden = 0;
      MUSICOS.forEach((m) => {
        const entra = !antes[m.id] && estado.seleccion[m.id] > 0;
        filaDe(m.id).style.setProperty('--retardo', entra ? `${orden++ * 90}ms` : '0ms');
      });
      actualizar();
    }
  });

  $('#formulario-presupuesto').addEventListener('submit', (e) => e.preventDefault());

  $('[data-enviar]').addEventListener('animationend', (e) => {
    e.currentTarget.classList.remove('is-lista');
  });

  // Enviar por WhatsApp: si falta fecha, hora o lugar, se indica y se lleva al primer campo vacío
  $('[data-enviar]').addEventListener('click', (e) => {
    const faltan = camposFaltantes();
    if (!faltan.length) return;
    e.preventDefault();
    estado.intentoEnvio = true;
    actualizar();
    sacudir($('[data-aviso-envio]'));
    const primero = $(`[data-campo="${faltan[0]}"]`);
    primero.scrollIntoView({ behavior: reducirMovimiento.matches ? 'auto' : 'smooth', block: 'center' });
    primero.focus({ preventScroll: true });
  });

  actualizar();
})();
