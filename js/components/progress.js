// components/progress.js
// Piezas visuales de avance: barra lineal, anillo/donut y steppers de 10 pasos.
// Todas las funciones devuelven strings HTML (sin dependencias externas de
// íconos: solo texto, emoji y SVG inline simple).

const COLOR_VAR = {
  good: 'var(--good)',
  warning: 'var(--warning)',
  critical: 'var(--critical)',
  neutral: 'var(--neutral)',
};

export function barraProgreso(pct, { sm = false, color = 'blue' } = {}) {
  const clamped = Math.max(0, Math.min(100, pct));
  const fillColor = color === 'blue' ? 'var(--blue)' : COLOR_VAR[color] || color;
  return `
    <div class="progress-bar${sm ? ' progress-bar--sm' : ''}" role="progressbar" aria-valuenow="${Math.round(clamped)}" aria-valuemin="0" aria-valuemax="100">
      <div class="progress-bar__fill" style="width:${clamped}%; background:${fillColor};"></div>
    </div>
  `;
}

export function anilloProgreso(pct, { size = 120, grosor = 12, color = 'blue', caption = '', valueSuffix = '%' } = {}) {
  const clamped = Math.max(0, Math.min(100, pct));
  const r = (size - grosor) / 2;
  const circunferencia = 2 * Math.PI * r;
  const offset = circunferencia * (1 - clamped / 100);
  const ringColor = color === 'blue' ? 'var(--blue)' : COLOR_VAR[color] || color;
  return `
    <div class="progress-ring" style="width:${size}px; height:${size}px;">
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${Math.round(clamped)} por ciento">
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--grid)" stroke-width="${grosor}" />
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${ringColor}" stroke-width="${grosor}"
          stroke-linecap="round" stroke-dasharray="${circunferencia}" stroke-dashoffset="${offset}" />
      </svg>
      <div class="progress-ring__label">
        <span class="progress-ring__value">${Math.round(clamped)}${valueSuffix}</span>
        ${caption ? `<span class="progress-ring__caption">${caption}</span>` : ''}
      </div>
    </div>
  `;
}

// Stepper horizontal completo (desktop) + barra continua debajo.
// pasos: [{ numero, nombre, pct }], activoId: id de la sección activa (numero)
export function stepperCompleto(pasos, numeroActivo) {
  const avancePromedio = pasos.reduce((acc, p) => acc + p.pct, 0) / pasos.length;
  const filas = pasos
    .map((p) => {
      const completo = Math.round(p.pct) >= 100;
      const activo = !completo && p.numero === numeroActivo;
      const clase = completo ? 'stepper__step--completo' : activo ? 'stepper__step--activo' : '';
      const contenido = completo ? '✓' : String(p.numero);
      return `
        <div class="stepper__step ${clase}">
          <div class="stepper__dot" aria-hidden="true">${contenido}</div>
          <span class="stepper__label" title="${p.nombre}">${p.nombre}</span>
        </div>
      `;
    })
    .join('');
  return `
    <div class="stepper" role="list" aria-label="Progreso por sección">${filas}</div>
    <div class="stepper__track"><div class="stepper__track-fill" style="width:${avancePromedio}%;"></div></div>
  `;
}

// Stepper compacto (móvil): solo puntos de color.
export function stepperCompacto(pasos, numeroActivo) {
  const puntos = pasos
    .map((p) => {
      const completo = Math.round(p.pct) >= 100;
      const activo = !completo && p.numero === numeroActivo;
      const parcial = !completo && !activo && p.pct > 0;
      let clase = '';
      if (completo) clase = 'stepper-compact__dot--completo';
      else if (activo) clase = 'stepper-compact__dot--activo';
      else if (parcial) clase = 'stepper-compact__dot--parcial';
      return `<span class="stepper-compact__dot ${clase}" title="${p.numero}. ${p.nombre} — ${Math.round(p.pct)}%"></span>`;
    })
    .join('');
  return `<div class="stepper-compact" aria-hidden="true">${puntos}</div>`;
}
