// state.js
// Estado en memoria de la aplicación + persistencia en localStorage.
// Todo cambio de datos pasa por aquí, así queda garantizado que cada
// mutación se refleja de inmediato en localStorage (marcar un ítem, validar
// un rol, autorizar un egreso, cambiar de rol activo).

import { crearDatosSemilla, ROL_POR_DEFECTO } from './seed-data.js';

const CLAVE_ALMACENAMIENTO = 'egresoSeguro:v1';

let estado = null;
const suscriptores = [];

function estadoInicial() {
  return {
    binomios: crearDatosSemilla(),
    rolActivo: ROL_POR_DEFECTO,
  };
}

function persistir() {
  try {
    localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(estado));
  } catch (err) {
    // localStorage puede fallar en modo privado o por cuota excedida;
    // el prototipo sigue funcionando en memoria aunque no persista.
    console.warn('No se pudo guardar el estado en localStorage:', err);
  }
}

function notificar() {
  for (const fn of suscriptores) fn(estado);
}

// Carga el estado guardado o crea uno nuevo a partir de los datos semilla.
export function inicializarEstado() {
  try {
    const crudo = localStorage.getItem(CLAVE_ALMACENAMIENTO);
    if (crudo) {
      estado = JSON.parse(crudo);
      // Si el modelo de datos cambió entre versiones, evita romper la demo.
      if (!Array.isArray(estado.binomios) || estado.binomios.length === 0) {
        estado = estadoInicial();
      }
    } else {
      estado = estadoInicial();
    }
  } catch (err) {
    console.warn('No se pudo leer el estado guardado, se usan datos de ejemplo:', err);
    estado = estadoInicial();
  }
  persistir();
  return estado;
}

export function obtenerEstado() {
  return estado;
}

export function obtenerBinomios() {
  return estado.binomios;
}

export function obtenerBinomio(id) {
  return estado.binomios.find((b) => b.id === id) || null;
}

export function obtenerRolActivo() {
  return estado.rolActivo;
}

export function establecerRolActivo(rol) {
  estado.rolActivo = rol;
  persistir();
  notificar();
}

// Aplica una función mutadora sobre un binomio específico, persiste y
// notifica a los suscriptores (vistas) para que se vuelvan a renderizar.
export function actualizarBinomio(id, mutador) {
  const binomio = obtenerBinomio(id);
  if (!binomio) return;
  mutador(binomio);
  persistir();
  notificar();
}

export function restaurarDatosEjemplo() {
  estado = estadoInicial();
  persistir();
  notificar();
}

// Permite que las vistas se re-rendericen cuando el estado cambia desde
// cualquier parte (por ejemplo, al marcar un ítem del checklist).
export function suscribir(fn) {
  suscriptores.push(fn);
  return () => {
    const idx = suscriptores.indexOf(fn);
    if (idx >= 0) suscriptores.splice(idx, 1);
  };
}
