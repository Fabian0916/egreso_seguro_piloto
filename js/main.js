// main.js — bootstrap de la aplicación + enrutador por hash, manejado a
// mano (sin librería de routing), tal como pide el brief.

import { inicializarEstado, suscribir, restaurarDatosEjemplo, obtenerBinomios } from './state.js';
import { renderSelectorRol, activarSelectorRol } from './components/role-selector.js';
import * as dashboard from './views/dashboard.js';
import * as ruta from './views/ruta.js';
import * as validacionFinal from './views/validacion-final.js';
import * as indicadores from './views/indicadores.js';

const vista = document.getElementById('vista');
const zonaSelectorRol = document.getElementById('zona-selector-rol');

// Rutas soportadas. Cada entrada tiene una expresión regular y el módulo de
// vista con una función render(root, params).
const RUTAS = [
  { patron: /^#\/tablero$/, vista: dashboard, params: () => ({}) },
  { patron: /^#\/paciente\/([^/]+)\/ruta$/, vista: ruta, params: (m) => ({ id: m[1] }) },
  { patron: /^#\/paciente\/([^/]+)\/validacion$/, vista: validacionFinal, params: (m) => ({ id: m[1] }) },
  { patron: /^#\/indicadores$/, vista: indicadores, params: () => ({}) },
];

let renderActual = null;
// Recuerda el último binomio visitado para que el acceso "Ruta" de la barra
// inferior móvil sepa a dónde llevar al usuario.
let ultimoBinomioId = null;

function resolverRuta() {
  const hash = location.hash || '#/tablero';
  for (const ruta_ of RUTAS) {
    const m = hash.match(ruta_.patron);
    if (m) return { modulo: ruta_.vista, params: ruta_.params(m) };
  }
  return null;
}

function actualizarNavActiva() {
  const hash = location.hash || '#/tablero';
  document.querySelectorAll('[data-nav-link]').forEach((enlace) => {
    const activo = hash.startsWith(enlace.dataset.navLink);
    if (activo) enlace.setAttribute('aria-current', 'page');
    else enlace.removeAttribute('aria-current');
  });
}

function enrutar() {
  const resolucion = resolverRuta();
  if (!resolucion) {
    location.hash = '#/tablero';
    return;
  }
  renderActual = () => resolucion.modulo.render(vista, resolucion.params);
  renderActual();
  actualizarNavActiva();
  if (resolucion.params.id) ultimoBinomioId = resolucion.params.id;
}

function renderHeader() {
  zonaSelectorRol.innerHTML = renderSelectorRol();
  activarSelectorRol(zonaSelectorRol);
}

function iniciar() {
  inicializarEstado();
  renderHeader();
  enrutar();

  window.addEventListener('hashchange', enrutar);

  // Cambios de estado (marcar checklist, validar rol, autorizar egreso,
  // cambiar de rol activo) deben reflejarse de inmediato en la vista visible.
  // Se preserva la posición de scroll para que marcar un ítem no "salte" la
  // pantalla durante la demo en vivo.
  suscribir(() => {
    if (!renderActual) return;
    const scrollY = window.scrollY;
    renderActual();
    window.scrollTo(0, scrollY);
  });

  const botonRestaurar = document.getElementById('boton-restaurar');
  botonRestaurar.addEventListener('click', () => {
    const confirmado = window.confirm('¿Restaurar los datos de ejemplo? Se perderán los cambios hechos en este navegador.');
    if (!confirmado) return;
    restaurarDatosEjemplo();
    ultimoBinomioId = null;
    location.hash = '#/tablero';
    enrutar();
  });

  // Barra de navegación inferior (móvil): accesos a Ruta y Buscar.
  document.getElementById('boton-nav-ruta').addEventListener('click', () => {
    const id = ultimoBinomioId || obtenerBinomios()[0]?.id;
    if (id) location.hash = `#/paciente/${id}/ruta`;
  });
  document.getElementById('boton-nav-buscar').addEventListener('click', () => {
    location.hash = '#/tablero';
    requestAnimationFrame(() => {
      document.getElementById('buscador-documento')?.focus();
    });
  });
}

iniciar();
