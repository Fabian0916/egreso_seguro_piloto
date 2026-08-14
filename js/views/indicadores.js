// views/indicadores.js — Pantalla 5: Indicadores institucionales (#/indicadores)

import { obtenerBinomios } from '../state.js';
import { calcularKPIs, calcularIndiceGlobal, bandaColor } from '../calculations.js';
import { anilloProgreso, barraProgreso } from '../components/progress.js';

const ETIQUETA_BANDA = {
  good: { texto: 'Meta cumplida', clase: 'badge-good' },
  warning: { texto: 'Cerca de la meta', clase: 'badge-warning' },
  critical: { texto: 'Brecha crítica', clase: 'badge-critical' },
  neutral: { texto: 'Sin datos', clase: 'badge-neutral' },
};

function tarjetaKpi(kpi) {
  const etiqueta = ETIQUETA_BANDA[kpi.banda];
  const valorTexto = kpi.sinDatos ? 'Sin casos en el período' : `${kpi.valor}%`;
  return `
    <div class="card kpi-card">
      <div class="kpi-card__header">
        <div>
          <div class="kpi-card__name">${kpi.nombre}</div>
          <p class="kpi-card__formula">${kpi.formula}</p>
        </div>
        <span class="badge ${etiqueta.clase}">${etiqueta.texto}</span>
      </div>
      <div class="kpi-card__value-row">
        <span class="kpi-card__value">${valorTexto}</span>
        <span class="kpi-card__meta">meta ${kpi.meta}${kpi.meta <= 100 ? '%' : ''}</span>
      </div>
      ${barraProgreso(kpi.sinDatos ? 0 : kpi.valor, { color: kpi.banda === 'neutral' ? 'neutral' : kpi.banda })}
    </div>
  `;
}

function filaComponente(componente) {
  const banda = bandaColor(componente.valor, 100); // referencia visual sobre 100
  return `
    <div class="breakdown-row">
      <span class="breakdown-row__label">${componente.etiqueta}</span>
      <span class="breakdown-row__bar">${barraProgreso(componente.valor, { sm: true, color: banda })}</span>
      <span class="breakdown-row__value">${Math.round(componente.valor)}%</span>
    </div>
  `;
}

export function render(root) {
  const binomios = obtenerBinomios();
  const kpis = calcularKPIs(binomios);
  const indice = calcularIndiceGlobal(binomios);
  const etiquetaIndice = ETIQUETA_BANDA[indice.banda];

  root.innerHTML = `
    <h1 class="page-title">Indicadores institucionales</h1>
    <p class="page-subtitle">Vista para comité de calidad y presidencia — se recalcula en vivo a partir del checklist de los binomios.</p>

    <div class="card global-index-card section-block">
      <div class="global-index-card__ring">
        ${anilloProgreso(indice.valor, { size: 160, grosor: 14, caption: `meta institucional ≥ ${indice.meta}` })}
        <p class="text-center" style="margin-top:10px;">
          <span class="badge ${etiquetaIndice.clase}">${etiquetaIndice.texto}</span>
        </p>
      </div>
      <div class="global-index-card__breakdown">
        <h2 style="margin:0 0 4px; font-size:15px;">Índice Global de Egreso Seguro Materno Neonatal</h2>
        ${indice.componentes.map(filaComponente).join('')}
      </div>
    </div>

    <div class="grid grid-kpis-full">
      ${kpis.map(tarjetaKpi).join('')}
    </div>
  `;
}
