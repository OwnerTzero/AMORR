/* ==================================================================
   script.js — SOLO el contador de tiempo juntos.
   (El visor de fotos ya no necesita JavaScript: lo hace CSS.)

   ¿Por qué esto sí es JavaScript? Porque CSS no puede hacer
   cuentas con la fecha actual. Para eso hace falta JS.
   ================================================================== */

// -------- 1. CAMBIA ESTA FECHA por la de ustedes --------
// Formato: año-mes-día  y  la hora después de la T
const INICIO = new Date('2026-11-11T20:45:00-05:00');

// -------- 2. Buscamos en el HTML los 4 números que vamos a actualizar --------
// document.getElementById("dias") busca el elemento con id="dias" en index.html
const $dias     = document.getElementById('dias');
const $horas    = document.getElementById('horas');
const $minutos  = document.getElementById('minutos');
const $segundos = document.getElementById('segundos');
const pad = n => String(n).padStart(2, '0');
const paso = document.getElementById('paso');

// -------- 3. La función que calcula y escribe los números --------
function actualizar() {
  // Segundos totales que pasaron desde INICIO hasta ahora.
  // Date.now() da milisegundos, por eso dividimos entre 1000.
  // Math.max(0, ...) evita números negativos si la fecha es futura.
  const total = Math.max(0, Math.floor((Date.now() - INICIO.getTime()) / 1000));

  // Un día tiene 86400 segundos; una hora, 3600; un minuto, 60.
  // El símbolo % (resto) sirve para quedarnos solo con "lo que sobra".
  $dias.textContent     = Math.floor(total / 86400);
  $horas.textContent    = pad(Math.floor((total % 86400) / 3600));
  $minutos.textContent  = pad(Math.floor((total % 3600) / 60));
  $segundos.textContent = pad(total % 60);
}

// -------- 4. Ejecutar --------
actualizar();                 // una vez al cargar la página
setInterval(actualizar, 1000); // y luego cada 1000 ms (1 segundo)

// En celular, mostrar una sola sección a la vez y cambiarla solo al tocar
// un enlace del menú o uno de los botones de navegación.
const secciones = [...document.querySelectorAll('#inicio, #fotos, #lugar, #tiempo, #carta')];
const seccionesPorId = new Map(secciones.map(seccion => [seccion.id, seccion]));
const estadoMuros = new Map();
const orden = ['inicio', 'fotos', 'lugar', 'tiempo', 'carta'];
const modoPantallas = window.matchMedia('(max-width: 767.98px)');
let seccionActual = 'inicio';

function mostrarSeccion(id) {
  if (!seccionesPorId.has(id)) return;
  if (id !== 'lugar') {
    document.querySelectorAll('#lugar video').forEach(video => video.pause());
  }
  const destino = seccionesPorId.get(id);
  const indiceAnterior = orden.indexOf(seccionActual);
  const nuevoIndice = orden.indexOf(id);
  const direccion = nuevoIndice >= indiceAnterior ? 'dir-adelante' : 'dir-atras';

  seccionActual = id;
  secciones.forEach(seccion => {
    seccion.classList.toggle('pantalla-activa', seccion === destino);
    seccion.classList.remove('dir-adelante', 'dir-atras');
  });
  destino.classList.add(direccion);
  destino.scrollTop = 0;
  requestAnimationFrame(() => { destino.scrollTop = 0; });
  if (paso) paso.textContent = `${nuevoIndice + 1} / ${orden.length}`;
}

function actualizarModoPantallas() {
  document.documentElement.classList.toggle('modo-pantallas', modoPantallas.matches);
  document.body.classList.toggle('modo-pantallas', modoPantallas.matches);
  if (modoPantallas.matches) {
    const hash = location.hash.slice(1);
    mostrarSeccion(seccionesPorId.has(hash) ? hash : seccionActual);
  }
  else secciones.forEach(seccion => seccion.classList.remove('pantalla-activa'));
}

document.addEventListener('click', evento => {
  const enlace = evento.target.closest('a[href^="#"]');
  if (!enlace || !modoPantallas.matches) return;

  const id = enlace.getAttribute('href').slice(1);
  if (!seccionesPorId.has(id)) return;

  evento.preventDefault();
  mostrarSeccion(id);
  history.pushState(null, '', `#${id}`);
});

document.addEventListener('click', evento => {
  const enlaceFoto = evento.target.closest('.foto[href^="#ver-"]');
  if (!enlaceFoto) return;

  const coincidencia = enlaceFoto.getAttribute('href').match(/^#ver-(\d+)$/);
  if (!coincidencia) return;

  const numero = Number(coincidencia[1]);
  const miniatura = enlaceFoto;
  const idCierre = miniatura.closest('[id]')?.id || `f${numero}`;
  const imgMini = miniatura.querySelector('img');
  const srcMiniatura = imgMini?.getAttribute('src');
  if (!imgMini || !srcMiniatura) return;

  let visor = document.getElementById(`ver-${numero}`);
  if (!visor) {
    visor = document.createElement('div');
    visor.className = 'lightbox';
    visor.id = `ver-${numero}`;

    const fondo = document.createElement('a');
    fondo.className = 'fondo';
    fondo.href = `#${idCierre}`;
    fondo.setAttribute('aria-label', 'Cerrar');

    const marco = document.createElement('div');
    marco.className = 'foto-ampliada';
    const img = document.createElement('img');
    img.alt = imgMini.alt || `Foto ${numero}`;
    marco.append(img);

    const cerrar = document.createElement('a');
    cerrar.className = 'cerrar';
    cerrar.href = `#${idCierre}`;
    cerrar.setAttribute('aria-label', 'Cerrar');
    cerrar.textContent = '×';

    visor.append(fondo, marco, cerrar);
    document.body.append(visor);
  }

  let imgLightbox = visor.querySelector('img');
  if (!imgLightbox) {
    imgLightbox = document.createElement('img');
    visor.append(imgLightbox);
  }
  let marco = imgLightbox.closest('.foto-ampliada');
  if (!marco) {
    marco = document.createElement('div');
    marco.className = 'foto-ampliada';
    imgLightbox.before(marco);
    marco.append(imgLightbox);
  }
  let muro = marco.querySelector('.muro');
  if (!muro) {
    muro = document.createElement('div');
    muro.className = 'muro';
    muro.setAttribute('role', 'button');
    muro.setAttribute('tabindex', '0');
    muro.setAttribute('aria-hidden', 'false');
    muro.innerHTML = '<span class="muro-estado" aria-live="polite">Toca para golpear el muro</span>';
    marco.append(muro);
  }

  let estado = estadoMuros.get(numero);
  if (!estado) {
    estado = { meta: golpesAleatorios(), golpes: 0, roto: false };
    estadoMuros.set(numero, estado);
  }
  estado.miniatura = miniatura;

  imgLightbox.src = srcMiniatura;
  imgLightbox.alt = imgMini.alt || `Foto ${numero}`;
  muro.dataset.foto = String(numero);
  muro.classList.remove('golpeando');
  if (estado.roto) {
    marco.classList.add('revelada');
    muro.classList.add('derribado');
    muro.setAttribute('aria-hidden', 'true');
    muro.setAttribute('tabindex', '-1');
    miniatura.classList.add('vista');
  } else {
    marco.classList.remove('revelada');
    muro.classList.remove('derribado');
    muro.style.setProperty('--danio', '0');
    muro.setAttribute('aria-hidden', 'false');
    muro.setAttribute('tabindex', '0');
    muro.querySelector('.muro-estado').textContent = estado.golpes
      ? `Golpe ${estado.golpes} de ${estado.meta}`
      : 'Toca para golpear el muro';
    muro.style.setProperty('--danio', String(estado.golpes / estado.meta));
    miniatura.classList.remove('vista');
  }
});

function golpesAleatorios() {
  return Math.floor(Math.random() * 6) + 3;
}

function golpearMuro(muro) {
  const numero = Number(muro.dataset.foto);
  const estado = estadoMuros.get(numero);
  if (!estado || estado.roto) return;

  estado.golpes += 1;
  muro.classList.remove('golpeando');
  void muro.offsetWidth;
  muro.classList.add('golpeando');
  muro.style.setProperty('--danio', String(estado.golpes / estado.meta));
  muro.querySelector('.muro-estado').textContent = `Golpe ${estado.golpes} de ${estado.meta}`;

  if (estado.golpes >= estado.meta) {
    estado.roto = true;
    const marco = muro.closest('.foto-ampliada');
    marco.classList.add('revelada');
    muro.classList.add('derribado');
    muro.setAttribute('aria-hidden', 'true');
    muro.setAttribute('tabindex', '-1');
    estado.miniatura.classList.add('vista');
  }
}

document.addEventListener('click', evento => {
  const muro = evento.target.closest('.muro');
  if (muro) golpearMuro(muro);
});

document.addEventListener('keydown', evento => {
  const muro = evento.target.closest('.muro[role="button"]');
  if (!muro || !['Enter', ' '].includes(evento.key)) return;
  evento.preventDefault();
  golpearMuro(muro);
});

window.addEventListener('popstate', () => {
  if (modoPantallas.matches) mostrarSeccion(location.hash.slice(1));
});
modoPantallas.addEventListener('change', actualizarModoPantallas);
actualizarModoPantallas();

const paletas = [
  { id: 'coral', nombre: 'Rosa coral' },
  { id: 'girasol', nombre: 'Girasol' },
  { id: 'orquidea', nombre: 'Orquídea' },
  { id: 'azul', nombre: 'Azul celeste' }
];
const botonTema = document.getElementById('tema-toggle');
const metaColor = document.querySelector('meta[name="theme-color"]');

function aplicarTema(id, guardar = false) {
  const tema = paletas.find(paleta => paleta.id === id) || paletas[0];
  document.documentElement.dataset.tema = tema.id;
  if (botonTema) botonTema.setAttribute('aria-label', `Cambiar color. Tema actual: ${tema.nombre}`);
  if (metaColor) metaColor.content = getComputedStyle(document.documentElement).getPropertyValue('--negro').trim();
  if (guardar) {
    try { localStorage.setItem('tema-recorrido', tema.id); } catch { /* El tema sigue activo durante esta visita. */ }
  }
}

try {
  const temaGuardado = localStorage.getItem('tema-recorrido');
  if (temaGuardado && paletas.some(paleta => paleta.id === temaGuardado)) aplicarTema(temaGuardado);
  else aplicarTema(document.documentElement.dataset.tema);
} catch {
  aplicarTema(document.documentElement.dataset.tema);
}

botonTema?.addEventListener('click', () => {
  const indiceActual = paletas.findIndex(paleta => paleta.id === document.documentElement.dataset.tema);
  const siguiente = paletas[(indiceActual + 1) % paletas.length];
  aplicarTema(siguiente.id, true);
});
