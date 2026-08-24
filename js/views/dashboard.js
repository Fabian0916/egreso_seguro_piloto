// views/dashboard.js — Pantalla 1: Tablero consolidado (#/tablero)

import { obtenerBinomios } from '../state.js';
import {
  porcentajeGeneralBinomio,
  seccionActual,
  estadoBinomio,
  ETIQUETA_ESTADO_BINOMIO,
  calcularResumenTablero,
} from '../calculations.js';
import { barraProgreso } from '../components/progress.js';
import { abrirModalNuevoBinomio } from '../components/modal-nuevo-binomio.js';
import { descargarReporteCSV } from '../reporte-csv.js';

function tarjetaKpi(label, valor) {
  return `
    <div class="card kpi-tile">
      <span class="kpi-tile__label">${label}</span>
      <span class="kpi-tile__value">${valor}</span>
    </div>
  `;
}

function filaBinomio(binomio) {
  const pct = porcentajeGeneralBinomio(binomio);
  const seccion = seccionActual(binomio);
  const estado = estadoBinomio(binomio);
  const etiqueta = ETIQUETA_ESTADO_BINOMIO[estado];
  const bebes = binomio.hcRN.length > 1
    ? `${binomio.hcRN.length} RN (${binomio.sexoRN.join(', ')})`
    : `1 RN (${binomio.sexoRN[0]})`;
  // Simplificación documentada: no existe un campo explícito de "fecha de
  // ingreso" en los datos semilla, se usa la fecha/hora del parto como proxy.
  const fechaIngreso = new Date(binomio.fechaHoraParto).toLocaleString('es-CO', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
  });

  return `
    <tr data-id="${binomio.id}" tabindex="0">
      <td>
        <a class="binomio-row__nombre" href="#/paciente/${binomio.id}/ruta">${binomio.nombreMadre}</a>
        <div class="binomio-row__doc">${binomio.documentoMadre}</div>
      </td>
      <td>${bebes}</td>
      <td>${fechaIngreso}</td>
      <td>${seccion.numero}. ${seccion.nombre}</td>
      <td>
        <div class="progress-cell">
          ${barraProgreso(pct)}
          <span class="progress-cell__pct">${Math.round(pct)}%</span>
        </div>
      </td>
      <td><span class="badge ${etiqueta.clase}">${etiqueta.texto}</span></td>
    </tr>
  `;
}

export function render(root) {
  const binomios = obtenerBinomios();
  const resumen = calcularResumenTablero(binomios);

  root.innerHTML = `
    <div class="dashboard-header">
      <div>
        <h1 class="page-title">Tablero consolidado</h1>
        <p class="page-subtitle">Panorama de egreso seguro de todos los binomios madre-hijo activos.</p>
      </div>
      <div class="dashboard-header__acciones">
        <button type="button" class="btn btn-ghost" id="boton-descargar-reporte">⬇ Descargar reporte (CSV)</button>
        <button type="button" class="btn btn-primary" id="boton-nuevo-binomio">+ Nuevo binomio</button>
      </div>
    </div>

    <div class="grid grid-kpis section-block">
      ${tarjetaKpi('Binomios activos', resumen.activos)}
      ${tarjetaKpi('Avance promedio', resumen.avancePromedio + '%')}
      ${tarjetaKpi('Egresados hoy', resumen.egresadosHoy)}
      ${tarjetaKpi('Con retraso', resumen.conRetraso)}
    </div>

    <div class="search-box">
      <span aria-hidden="true">🔍</span>
      <input type="search" id="buscador-documento" placeholder="Buscar por documento de la madre..." aria-label="Buscar por documento de la madre" />
    </div>

    <div class="card table-scroll">
      <table class="binomio-table">
        <thead>
          <tr>
            <th>Madre</th>
            <th>Bebé</th>
            <th>Ingreso</th>
            <th>Sección actual</th>
            <th>Avance general</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody id="cuerpo-tabla">
          ${binomios.map(filaBinomio).join('')}
        </tbody>
      </table>
      <p id="mensaje-vacio" class="empty-state" hidden>No se encontraron binomios con ese documento.</p>
    </div>
  `;

  root.querySelector('#boton-nuevo-binomio').addEventListener('click', abrirModalNuevoBinomio);
  root.querySelector('#boton-descargar-reporte').addEventListener('click', () => descargarReporteCSV(binomios));

  root.querySelectorAll('#cuerpo-tabla tr').forEach((fila) => {
    const ir = () => { location.hash = `#/paciente/${fila.dataset.id}/ruta`; };
    fila.addEventListener('click', (ev) => {
      if (ev.target.tagName === 'A') return; // el <a> ya navega por sí solo
      ir();
    });
    fila.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') ir();
    });
  });

  const buscador = root.querySelector('#buscador-documento');
  const filas = Array.from(root.querySelectorAll('#cuerpo-tabla tr'));
  const mensajeVacio = root.querySelector('#mensaje-vacio');
  buscador.addEventListener('input', () => {
    const termino = buscador.value.trim().toLowerCase();
    let visibles = 0;
    filas.forEach((fila) => {
      const binomio = binomios.find((b) => b.id === fila.dataset.id);
      const coincide = binomio.documentoMadre.toLowerCase().includes(termino)
        || binomio.nombreMadre.toLowerCase().includes(termino);
      fila.hidden = !coincide;
      if (coincide) visibles += 1;
    });
    mensajeVacio.hidden = visibles > 0;
  });
}
