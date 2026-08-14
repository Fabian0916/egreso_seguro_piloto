// views/ruta.js — Pantalla 2 (Ruta del binomio) + Pantalla 3 (checklist
// detallado, integrado dentro del acordeón de cada sección).

import { SECCIONES } from '../seed-data.js';
import { obtenerBinomio, obtenerRolActivo, actualizarBinomio } from '../state.js';
import {
  porcentajeGeneralBinomio,
  porcentajeSeccion,
  porcentajeGrupo,
  grupoAplica,
  seccionActual,
  bandaColorSeccion,
} from '../calculations.js';
import { anilloProgreso, barraProgreso, stepperCompleto, stepperCompacto } from '../components/progress.js';
import { activarAcordeon } from '../components/accordion.js';
import { renderContenidoValidacion, activarValidacion, resumenValidacion } from './validacion-final.js';

const COLOR_BANDA = { good: 'var(--good)', warning: 'var(--warning)', critical: 'var(--critical)' };

// Secciones que quedan expandidas se recuerdan por binomio mientras dura la
// sesión de la página (no se persiste en localStorage: es solo comodidad de
// navegación durante la demo).
const seccionesAbiertasPorBinomio = new Map();

function metaDato(label, valor) {
  return `<span><strong>${label}:</strong> ${valor}</span>`;
}

function renderEncabezado(binomio) {
  const pctGeneral = porcentajeGeneralBinomio(binomio);
  const rn = binomio.embarazoMultiple
    ? binomio.hcRN.map((hc, i) => `${hc} (${binomio.sexoRN[i]})`).join(' · ')
    : `${binomio.hcRN[0]} (${binomio.sexoRN[0]})`;
  const fechaParto = new Date(binomio.fechaHoraParto).toLocaleString('es-CO', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  return `
    <div class="card patient-header section-block">
      <div class="patient-header__identity">
        <h1>${binomio.nombreMadre}</h1>
        <div class="patient-header__meta">
          ${metaDato('HC madre', binomio.hcMadre)}
          ${metaDato('Documento', binomio.documentoMadre)}
          ${metaDato('RN', rn)}
          ${metaDato('Tipo de parto', binomio.tipoParto)}
          ${metaDato('Fecha y hora del parto', fechaParto)}
          ${metaDato('Semanas de gestación', binomio.semanasGestacion)}
          ${metaDato('EPS / convenio', binomio.eps)}
          ${metaDato('Embarazo', binomio.embarazoMultiple ? 'Múltiple' : 'Único')}
          ${metaDato('Acompañante', binomio.acompanante)}
          ${metaDato('Cama / habitación', binomio.camaHabitacion)}
          ${metaDato('Egreso previsto', binomio.fechaPrevistaEgreso)}
          ${metaDato('Egreso real', binomio.fechaRealEgreso || '—')}
        </div>
      </div>
      ${anilloProgreso(pctGeneral, { size: 116, grosor: 12, caption: 'avance general' })}
    </div>
  `;
}

function contarBinario(grupos, binomio) {
  let total = 0;
  let hechos = 0;
  grupos.forEach((g) => {
    if (!grupoAplica(g, binomio)) return;
    g.items.forEach((it) => {
      total += 1;
      const estado = binomio.checklist[g.id][it.id];
      if (estado.estado === 'cumple' || estado.estado === 'no_aplica') hechos += 1;
    });
  });
  return { hechos, total };
}

function resumenSeccion(seccion, binomio) {
  switch (seccion.id) {
    case 's3': {
      const s3a = binomio.checklist.s3a;
      const hechos = ['s3a-1', 's3a-2', 's3a-3', 's3a-4'].filter((id) => s3a[id].resultado_informado).length;
      return `${hechos} de 4 tamizajes con resultado informado`;
    }
    case 's6': {
      const s6 = binomio.checklist.s6;
      const items = seccion.grupos[0].items;
      const hechos = items.filter((it) => s6[it.id].comprendido).length;
      return `${hechos} de ${items.length} temas comprendidos`;
    }
    case 's7': {
      const { hechos, total } = contarBinario(seccion.grupos, binomio);
      return `${binomio.tipoLactancia} · ${hechos} de ${total} ítems cumplidos`;
    }
    case 's10':
      return resumenValidacion(binomio);
    default: {
      const { hechos, total } = contarBinario(seccion.grupos, binomio);
      return `${hechos} de ${total} cumplidos`;
    }
  }
}

function renderFilaItem(grupo, item, estadoItem, rolActivo) {
  const resaltada = item.responsables.includes(rolActivo);
  const etiquetas = item.responsables.map((r) => `<span class="tag-responsable">${r}</span>`).join('');
  let control = '';

  if (grupo.tipo === 'binario') {
    const cumpleLabel = grupo.cumpleLabel || 'Cumple';
    control = `
      <button type="button" class="chip chip--cumple" data-grupo="${grupo.id}" data-item="${item.id}" data-accion="cumple" aria-pressed="${estadoItem.estado === 'cumple'}">${cumpleLabel}</button>
      <button type="button" class="chip chip--no-aplica" data-grupo="${grupo.id}" data-item="${item.id}" data-accion="no_aplica" aria-pressed="${estadoItem.estado === 'no_aplica'}">No aplica</button>
    `;
  } else if (grupo.tipo === 'multicheck') {
    const campos = [
      ['realizado', grupo.columnas[0]],
      ['registrado', grupo.columnas[1]],
      ['resultado_informado', grupo.columnas[2]],
    ];
    control = campos
      .map(([campo, label]) => `
        <label class="check-field">
          <input type="checkbox" data-grupo="${grupo.id}" data-item="${item.id}" data-campo="${campo}" ${estadoItem[campo] ? 'checked' : ''} />
          ${label}
        </label>
      `)
      .join('');
  } else if (grupo.tipo === 'doble') {
    const campos = [['enseñado', 'Enseñado'], ['comprendido', 'Comprendido']];
    control = campos
      .map(([campo, label]) => `
        <label class="check-field">
          <input type="checkbox" data-grupo="${grupo.id}" data-item="${item.id}" data-campo="${campo}" ${estadoItem[campo] ? 'checked' : ''} />
          ${label}
        </label>
      `)
      .join('');
  }

  return `
    <div class="checklist-row ${resaltada ? 'checklist-row--resaltada' : ''}">
      <div class="checklist-row__info">
        <div class="checklist-row__nombre">${item.nombre}</div>
        <div class="checklist-row__responsables">${etiquetas}</div>
      </div>
      <div class="checklist-row__control">${control}</div>
    </div>
  `;
}

function renderGrupoChecklist(grupo, binomio, rolActivo) {
  if (!grupoAplica(grupo, binomio)) {
    return `
      <div class="checklist-group">
        ${grupo.nombre ? `<p class="checklist-group__title">${grupo.nombre}</p>` : ''}
        <p class="text-muted" style="font-size:12.5px; margin:0;">No aplica para este binomio.</p>
      </div>
    `;
  }
  const pct = Math.round(porcentajeGrupo(grupo, binomio));
  const estados = binomio.checklist[grupo.id];
  const filas = grupo.items.map((it) => renderFilaItem(grupo, it, estados[it.id], rolActivo)).join('');
  return `
    <div class="checklist-group">
      ${grupo.nombre ? `<p class="checklist-group__title">${grupo.nombre}<span class="checklist-group__hint">${pct}%</span></p>` : ''}
      ${filas}
    </div>
  `;
}

function renderSeleccionLactancia(seccion, binomio) {
  const { campo, opciones } = seccion.seleccion;
  const radios = opciones
    .map((op) => `
      <label class="check-field" style="font-size:13px;">
        <input type="radio" name="tipo-lactancia" data-campo-binomio="${campo}" value="${op}" ${binomio[campo] === op ? 'checked' : ''} />
        ${op}
      </label>
    `)
    .join('');
  return `
    <div class="checklist-group">
      <p class="checklist-group__title">Tipo de lactancia</p>
      <div style="display:flex; gap:18px; flex-wrap:wrap;">${radios}</div>
    </div>
  `;
}

function renderAcordeonItem(seccion, binomio, rolActivo, seccionesAbiertas) {
  const pct = porcentajeSeccion(seccion, binomio);
  const banda = bandaColorSeccion(pct);
  const abierto = seccionesAbiertas.has(seccion.id);

  let panelContenido;
  if (seccion.id === 's10') {
    panelContenido = renderContenidoValidacion(binomio);
  } else {
    const seleccion = seccion.seleccion ? renderSeleccionLactancia(seccion, binomio) : '';
    panelContenido = seleccion + seccion.grupos.map((g) => renderGrupoChecklist(g, binomio, rolActivo)).join('');
  }

  return `
    <div class="accordion-item" data-open="${abierto}" data-seccion="${seccion.id}">
      <button type="button" class="accordion-item__header" aria-expanded="${abierto}" aria-controls="panel-${seccion.id}">
        <span class="accordion-item__num" style="background:${COLOR_BANDA[banda]}">${seccion.numero}</span>
        <span class="accordion-item__body-top">
          <span class="accordion-item__title-row">
            <span class="accordion-item__title">${seccion.nombre}</span>
          </span>
          <span class="accordion-item__summary">${resumenSeccion(seccion, binomio)}</span>
        </span>
        <span class="accordion-item__pct">${Math.round(pct)}%</span>
        <span class="accordion-item__chevron" aria-hidden="true">›</span>
      </button>
      <div class="accordion-item__progress">${barraProgreso(pct, { sm: true, color: banda })}</div>
      <div class="accordion-item__panel" id="panel-${seccion.id}" ${abierto ? '' : 'hidden'}>
        ${panelContenido}
      </div>
    </div>
  `;
}

// No repinta nada por su cuenta: actualizarBinomio() notifica al estado
// global y main.js re-renderiza la vista activa completa (ver state.js).
function activarChecklist(root, binomioId) {
  root.querySelectorAll('.chip[data-accion]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const { grupo, item, accion } = chip.dataset;
      actualizarBinomio(binomioId, (binomio) => {
        const estado = binomio.checklist[grupo][item];
        // Clic sobre el chip ya activo lo desmarca (vuelve a "pendiente").
        estado.estado = estado.estado === accion ? 'pendiente' : accion;
      });
    });
  });

  root.querySelectorAll('input[type="checkbox"][data-campo]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const { grupo, item, campo } = cb.dataset;
      actualizarBinomio(binomioId, (binomio) => {
        binomio.checklist[grupo][item][campo] = cb.checked;
      });
    });
  });

  root.querySelectorAll('input[type="radio"][data-campo-binomio]').forEach((radio) => {
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      const campo = radio.dataset.campoBinomio;
      actualizarBinomio(binomioId, (binomio) => {
        binomio[campo] = radio.value;
      });
    });
  });

  activarValidacion(root, binomioId); // controles de la Sección 10 embebida
}

export function render(root, params) {
  const binomioId = params.id;
  const binomio = obtenerBinomio(binomioId);
  if (!binomio) {
    root.innerHTML = `<p class="empty-state">No se encontró el binomio solicitado. <a href="#/tablero">Volver al tablero</a></p>`;
    return;
  }

  if (!seccionesAbiertasPorBinomio.has(binomioId)) {
    seccionesAbiertasPorBinomio.set(binomioId, new Set([seccionActual(binomio).id]));
  }
  const seccionesAbiertas = seccionesAbiertasPorBinomio.get(binomioId);

  const rolActivo = obtenerRolActivo();
  const pasos = SECCIONES.map((s) => ({ numero: s.numero, nombre: s.nombre, pct: porcentajeSeccion(s, binomio) }));
  const numeroActivo = seccionActual(binomio).numero;

  root.innerHTML = `
    ${renderEncabezado(binomio)}
    <div class="card section-block">
      ${stepperCompleto(pasos, numeroActivo)}
      ${stepperCompacto(pasos, numeroActivo)}
    </div>
    <div id="acordeon-secciones">
      ${SECCIONES.map((s) => renderAcordeonItem(s, binomio, rolActivo, seccionesAbiertas)).join('')}
    </div>
  `;

  activarAcordeon(root, (seccionId, abierto) => {
    if (abierto) seccionesAbiertas.add(seccionId);
    else seccionesAbiertas.delete(seccionId);
  });
  activarChecklist(root, binomioId);
}
