// views/validacion-final.js — Pantalla 4: Validación final de egreso
// También se reutiliza como contenido de la Sección 10 dentro del acordeón
// de la Pantalla 2 (js/views/ruta.js), para no duplicar el marcado ni la
// lógica de validación.

import { SECCIONES } from '../seed-data.js';
import { obtenerBinomio, obtenerRolActivo, actualizarBinomio } from '../state.js';

const GRUPO_VALIDACION = SECCIONES.find((s) => s.id === 's10').grupos[0];

function tarjetaValidacion(item, estadoItem, rolActivo) {
  const validado = estadoItem.validado;
  const puedeValidar = !validado && item.responsables.includes(rolActivo);
  const estadoTexto = validado
    ? `✓ Validado por ${estadoItem.nombre} · ${estadoItem.hora}`
    : 'Pendiente de validación';

  return `
    <div class="card validation-card ${validado ? 'validation-card--validada' : ''}">
      <div class="validation-card__role">${item.nombre}</div>
      <div class="validation-card__status">${estadoTexto}</div>
      ${validado
        ? `<span class="badge badge-good">✓ Validada</span>`
        : `<button class="btn btn-primary btn-sm" data-accion="validar" data-item="${item.id}" ${puedeValidar ? '' : 'disabled'}>
             Validar ahora
           </button>`
      }
    </div>
  `;
}

export function renderContenidoValidacion(binomio) {
  const rolActivo = obtenerRolActivo();
  const estados = binomio.checklist.s10;
  const validadas = GRUPO_VALIDACION.items.filter((it) => estados[it.id].validado).length;
  const total = GRUPO_VALIDACION.items.length;
  const listo = validadas === total;
  const autorizado = binomio.autorizacion.autorizado;

  const tarjetas = GRUPO_VALIDACION.items.map((it) => tarjetaValidacion(it, estados[it.id], rolActivo)).join('');

  const gateClase = autorizado || listo ? 'validation-gate--lista' : 'validation-gate--pendiente';
  const gateTexto = autorizado
    ? `✅ Binomio autorizado para egreso — ${binomio.autorizacion.fecha} ${binomio.autorizacion.hora}`
    : listo
      ? '✅ Binomio autorizado para egreso'
      : `⛔ Egreso aún no autorizado (${validadas}/${total})`;

  return `
    <div class="validation-grid">${tarjetas}</div>
    <div class="validation-gate ${gateClase}">
      <span class="validation-gate__text">${gateTexto}</span>
      <button class="btn btn-primary" data-accion="autorizar" ${listo && !autorizado ? '' : 'disabled'}>
        Autorizar egreso
      </button>
    </div>
  `;
}

// Conecta los botones "Validar ahora" y "Autorizar egreso" de un contenedor
// ya renderizado con renderContenidoValidacion(). No repinta nada por su
// cuenta: actualizarBinomio() notifica al estado global (ver state.js) y
// main.js re-renderiza la vista activa completa ante cualquier cambio.
export function activarValidacion(contenedor, binomioId) {
  contenedor.querySelectorAll('[data-accion="validar"]').forEach((boton) => {
    boton.addEventListener('click', () => {
      const itemId = boton.dataset.item;
      const nombre = window.prompt('Nombre de quien valida:');
      if (!nombre || !nombre.trim()) return;
      const hora = new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
      actualizarBinomio(binomioId, (binomio) => {
        binomio.checklist.s10[itemId] = { validado: true, nombre: nombre.trim(), hora };
      });
    });
  });

  const botonAutorizar = contenedor.querySelector('[data-accion="autorizar"]');
  if (botonAutorizar) {
    botonAutorizar.addEventListener('click', () => {
      actualizarBinomio(binomioId, (binomio) => {
        const ahora = new Date();
        binomio.autorizacion = {
          autorizado: true,
          fecha: ahora.toISOString().slice(0, 10),
          hora: ahora.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }),
        };
        binomio.fechaRealEgreso = binomio.autorizacion.fecha;
      });
    });
  }
}

export function render(root, params) {
  const binomio = obtenerBinomio(params.id);
  if (!binomio) {
    root.innerHTML = `<p class="empty-state">No se encontró el binomio solicitado.</p>`;
    return;
  }

  root.innerHTML = `
    <h1 class="page-title">Validación final de egreso</h1>
    <p class="page-subtitle">${binomio.nombreMadre} · ${binomio.documentoMadre}</p>
    <div class="card section-block">
      ${renderContenidoValidacion(binomio)}
    </div>
    <a class="btn" href="#/paciente/${binomio.id}/ruta">← Volver a la ruta del binomio</a>
  `;
  activarValidacion(root, binomio.id);
}

// Se exporta para que ruta.js pueda calcular el resumen de la Sección 10
// dentro del acordeón sin duplicar la fórmula.
export function resumenValidacion(binomio) {
  const estados = binomio.checklist.s10;
  const validadas = GRUPO_VALIDACION.items.filter((it) => estados[it.id].validado).length;
  const total = GRUPO_VALIDACION.items.length;
  return `${validadas} de ${total} responsables validaron`;
}
