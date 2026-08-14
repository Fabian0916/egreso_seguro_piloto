// state.js
// Estado en memoria de la aplicación + persistencia en localStorage.
// Todo cambio de datos pasa por aquí, así queda garantizado que cada
// mutación se refleja de inmediato en localStorage (marcar un ítem, validar
// un rol, autorizar un egreso, cambiar de rol activo).

import { crearDatosSemilla, construirChecklistVacio, ROL_POR_DEFECTO } from './seed-data.js';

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

// Siguiente id consecutivo libre con el mismo patrón "b<n>" de la semilla
// (b1..b6), evitando colisión sin importar cuántos binomios se hayan creado.
function generarIdBinomio() {
  const numeros = estado.binomios
    .map((b) => Number((b.id.match(/^b(\d+)$/) || [])[1]))
    .filter((n) => !Number.isNaN(n));
  const siguiente = (numeros.length ? Math.max(...numeros) : 0) + 1;
  return `b${siguiente}`;
}

function fechaMasUnDia(fechaHoraISO) {
  const fecha = new Date(fechaHoraISO);
  fecha.setDate(fecha.getDate() + 1);
  return fecha.toISOString().slice(0, 10);
}

// Registra un binomio nuevo (madre + recién nacido/s) con el checklist de
// las 10 secciones completamente vacío. `datos` trae lo capturado en el
// formulario del Tablero; los campos opcionales que no se hayan llenado
// quedan con un valor por defecto razonable.
export function crearBinomio(datos) {
  const id = generarIdBinomio();
  const binomio = {
    id,
    hcMadre: datos.hcMadre,
    nombreMadre: datos.nombreMadre,
    documentoMadre: datos.documentoMadre,
    hcRN: datos.hcRN,
    sexoRN: datos.sexoRN,
    fechaHoraParto: datos.fechaHoraParto,
    tipoParto: datos.tipoParto || 'Vaginal',
    semanasGestacion: datos.semanasGestacion || 39,
    eps: datos.eps || 'Por confirmar',
    acompanante: datos.acompanante || 'Por registrar',
    camaHabitacion: datos.camaHabitacion,
    fechaPrevistaEgreso: datos.fechaPrevistaEgreso || fechaMasUnDia(datos.fechaHoraParto),
    fechaRealEgreso: null,
    embarazoMultiple: datos.embarazoMultiple ?? datos.hcRN.length > 1,
    rhCandidata: Boolean(datos.rhCandidata),
    rechazoVacunacion: Boolean(datos.rechazoVacunacion),
    tipoLactancia: datos.tipoLactancia || 'LM exclusiva',
    horaOrdenMedica: datos.horaOrdenMedica || null,
    horaEgresoReal: null,
    retraso: false,
    checklist: construirChecklistVacio(),
    autorizacion: { autorizado: false, fecha: null, hora: null },
  };
  estado.binomios.push(binomio);
  persistir();
  notificar();
  return id;
}

// Comparación insensible a mayúsculas/espacios, para evitar registrar dos
// veces a la misma madre desde el formulario de nuevo binomio.
export function existeDocumentoMadre(documento) {
  const normalizado = documento.trim().toLowerCase();
  return estado.binomios.some((b) => b.documentoMadre.trim().toLowerCase() === normalizado);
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
