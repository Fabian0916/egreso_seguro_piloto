// calculations.js
// Funciones puras de cálculo: % de ítem/grupo/sección/binomio, los 10 KPIs
// institucionales y el Índice Global de Egreso Seguro. Nada aquí toca el DOM
// ni localStorage — todo recibe datos y devuelve datos, para que sea fácil
// de testear a futuro.

import { SECCIONES, REINGRESOS_SCORE_ILUSTRATIVO } from './seed-data.js';

// ---------------------------------------------------------------------------
// % de un ítem individual, según su tipo de control
// ---------------------------------------------------------------------------

export function porcentajeItem(tipo, estadoItem) {
  if (!estadoItem) return 0;
  switch (tipo) {
    case 'binario':
      // "No aplica" cuenta como 100%: no debe penalizar el avance de la sección.
      return estadoItem.estado === 'cumple' || estadoItem.estado === 'no_aplica' ? 100 : 0;
    case 'multicheck': {
      const claves = ['realizado', 'registrado', 'resultado_informado'];
      const marcados = claves.filter((k) => estadoItem[k]).length;
      return (marcados / claves.length) * 100;
    }
    case 'doble': {
      const claves = ['enseñado', 'comprendido'];
      const marcados = claves.filter((k) => estadoItem[k]).length;
      return (marcados / claves.length) * 100;
    }
    case 'validacion':
      return estadoItem.validado ? 100 : 0;
    default:
      return 0;
  }
}

// ¿Este grupo aplica para este binomio? (grupos condicionales, ej. rechazo de
// vacunación o incompatibilidad Rh). Si no aplica, se excluye del cálculo de
// la sección en vez de contar como 0%.
export function grupoAplica(grupo, binomio) {
  if (typeof grupo.condicion === 'function') return grupo.condicion(binomio);
  return true;
}

export function porcentajeGrupo(grupo, binomio) {
  const estados = binomio.checklist[grupo.id] || {};
  if (grupo.items.length === 0) return 100;
  const suma = grupo.items.reduce((acc, it) => acc + porcentajeItem(grupo.tipo, estados[it.id]), 0);
  return suma / grupo.items.length;
}

export function porcentajeSeccion(seccion, binomio) {
  const gruposAplicables = seccion.grupos.filter((g) => grupoAplica(g, binomio));
  if (gruposAplicables.length === 0) return 100;
  const suma = gruposAplicables.reduce((acc, g) => acc + porcentajeGrupo(g, binomio), 0);
  return suma / gruposAplicables.length;
}

// % general del binomio = promedio simple del % de sus 10 secciones
// (incluida la Sección 10, Validación final).
export function porcentajeGeneralBinomio(binomio) {
  const suma = SECCIONES.reduce((acc, s) => acc + porcentajeSeccion(s, binomio), 0);
  return suma / SECCIONES.length;
}

// Primera sección que no está al 100% (o la última si todas lo están).
export function seccionActual(binomio) {
  for (const seccion of SECCIONES) {
    if (Math.round(porcentajeSeccion(seccion, binomio)) < 100) return seccion;
  }
  return SECCIONES[SECCIONES.length - 1];
}

// ---------------------------------------------------------------------------
// Estado/badge del binomio en el tablero
// ---------------------------------------------------------------------------

export function estadoBinomio(binomio) {
  const pct = Math.round(porcentajeGeneralBinomio(binomio));
  if (pct >= 100) return 'egreso_completo';
  // Simplificación documentada (ver seed-data.js): en vez de calcular horas
  // reales sin avance, usamos el campo booleano `retraso` de los datos semilla.
  if (binomio.retraso) return 'con_retraso';
  return 'en_progreso';
}

export const ETIQUETA_ESTADO_BINOMIO = {
  en_progreso: { texto: 'En progreso', clase: 'badge-warning' },
  con_retraso: { texto: 'Con retraso', clase: 'badge-critical' },
  egreso_completo: { texto: 'Egreso completo', clase: 'badge-good' },
};

// ---------------------------------------------------------------------------
// Regla de color por bandas (verde/ámbar/rojo)
// Simplificación para el prototipo, documentada también en el brief:
//   - verde: valor >= meta
//   - ámbar: valor >= 90% de la meta
//   - rojo: por debajo de eso
// Se usa tanto para el % de secciones (con meta implícita 100) como para los
// KPIs institucionales (cada uno con su propia meta).
// ---------------------------------------------------------------------------

export function bandaColor(valor, meta) {
  if (valor >= meta) return 'good';
  if (valor >= meta * 0.9) return 'warning';
  return 'critical';
}

// Regla específica para el color de sección del acordeón (Pantalla 2):
// rojo si % < 40, ámbar si 40–99%, verde si 100%. Documentada en el brief
// como una variante más simple de la regla general de bandas, pensada para
// que una sección recién empezada (ej. 5%) se lea como "rojo" en vez de
// "ámbar" dentro de la ruta del binomio.
export function bandaColorSeccion(porcentaje) {
  if (porcentaje >= 100) return 'good';
  if (porcentaje >= 40) return 'warning';
  return 'critical';
}

// ---------------------------------------------------------------------------
// KPIs institucionales (ver sección 7 del brief para las fórmulas exactas)
// ---------------------------------------------------------------------------

function totalRN(binomios) {
  return binomios.reduce((acc, b) => acc + b.hcRN.length, 0);
}

function grupoCompleto(binomio, grupoId) {
  const seccion = SECCIONES.find((s) => s.grupos.some((g) => g.id === grupoId));
  const grupo = seccion.grupos.find((g) => g.id === grupoId);
  return Math.round(porcentajeGrupo(grupo, binomio)) === 100;
}

function itemCumple(binomio, grupoId, itemId) {
  const estado = binomio.checklist[grupoId]?.[itemId];
  return estado && estado.estado === 'cumple';
}

// KPI 1 — Indicador Maestro de Egreso Seguro
function kpiMaestro(binomios) {
  const completos = binomios.filter((b) => Math.round(porcentajeGeneralBinomio(b)) === 100).length;
  return { valor: (completos / binomios.length) * 100, meta: 95 };
}

// KPI 2 — Cumplimiento Integral de Tamizajes
// Simplificación: el checklist se registra por binomio, no por RN individual;
// si el binomio tiene los 4 tamizajes con "Resultado informado", se cuentan
// todos sus RN (relevante en partos múltiples). Documentado aquí.
function kpiTamizajes(binomios) {
  const rnTotal = totalRN(binomios);
  const rnCumplen = binomios.reduce((acc, b) => {
    const estados = b.checklist.s3a;
    const completos = ['s3a-1', 's3a-2', 's3a-3', 's3a-4'].every((id) => estados[id].resultado_informado);
    return acc + (completos ? b.hcRN.length : 0);
  }, 0);
  return { valor: rnTotal ? (rnCumplen / rnTotal) * 100 : 0, meta: 100 };
}

// KPI 3 — Cobertura de Educación con Teach Back
function kpiEducacionTeachBack(binomios) {
  const temas = ['s6-1', 's6-2', 's6-3', 's6-4', 's6-5', 's6-6', 's6-7', 's6-8', 's6-9'];
  const cumplen = binomios.filter((b) => temas.every((id) => b.checklist.s6[id].comprendido)).length;
  return { valor: (cumplen / binomios.length) * 100, meta: 100 };
}

// KPI 4 — Lactancia Exclusiva al Egreso
function kpiLactanciaExclusiva(binomios) {
  const rnTotal = totalRN(binomios);
  const rnExclusiva = binomios.reduce((acc, b) => acc + (b.tipoLactancia === 'LM exclusiva' ? b.hcRN.length : 0), 0);
  return { valor: rnTotal ? (rnExclusiva / rnTotal) * 100 : 0, meta: 90 };
}

// KPI 5 — Asignación de Cita Antes del Egreso
function kpiCitasAsignadas(binomios) {
  const cumplen = binomios.filter((b) => itemCumple(b, 's8', 's8-1') && itemCumple(b, 's8', 's8-3')).length;
  return { valor: (cumplen / binomios.length) * 100, meta: 100 };
}

// KPI 6 — Oportunidad del Egreso
function kpiOportunidadEgreso(binomios) {
  const egresados = binomios.filter((b) => b.horaEgresoReal && b.horaOrdenMedica);
  if (egresados.length === 0) return { valor: null, meta: 90, sinDatos: true };
  const oportunos = egresados.filter((b) => {
    const horas = (new Date(b.horaEgresoReal) - new Date(b.horaOrdenMedica)) / 3600000;
    return horas < 2;
  }).length;
  return { valor: (oportunos / egresados.length) * 100, meta: 90 };
}

// KPI 7 — Entrega Completa de Documentos
function kpiDocumentosCompletos(binomios) {
  const cumplen = binomios.filter((b) => grupoCompleto(b, 's9')).length;
  return { valor: (cumplen / binomios.length) * 100, meta: 100 };
}

// KPI 8 — Cobertura de Vacunación Neonatal
function kpiVacunacionNeonatal(binomios) {
  const rnTotal = totalRN(binomios);
  const rnCubiertos = binomios.reduce((acc, b) => {
    const cubierto = itemCumple(b, 's4a', 's4a-1') && itemCumple(b, 's4a', 's4a-2');
    return acc + (cubierto ? b.hcRN.length : 0);
  }, 0);
  return { valor: rnTotal ? (rnCubiertos / rnTotal) * 100 : 0, meta: 98 };
}

// KPI 9 — Cobertura de Anti-D
function kpiAntiD(binomios) {
  const candidatas = binomios.filter((b) => b.rhCandidata);
  if (candidatas.length === 0) return { valor: null, meta: 100, sinDatos: true };
  const cubiertas = candidatas.filter((b) => itemCumple(b, 's4c', 's4c-3')).length;
  return { valor: (cubiertas / candidatas.length) * 100, meta: 100 };
}

// KPI 10 — Detección de Riesgo Psicosocial
function kpiRiesgoPsicosocial(binomios) {
  const cumplen = binomios.filter((b) => itemCumple(b, 's5', 's5-4')).length;
  return { valor: (cumplen / binomios.length) * 100, meta: 100 };
}

const DEFINICIONES_KPI = [
  { id: 'kpi1', nombre: 'Indicador Maestro de Egreso Seguro', formula: 'Binomios con checklist 100% / total binomios', calcular: kpiMaestro },
  { id: 'kpi2', nombre: 'Cumplimiento Integral de Tamizajes', formula: 'RN con los 4 tamizajes "Resultado informado" / total RN', calcular: kpiTamizajes },
  { id: 'kpi3', nombre: 'Cobertura de Educación con Teach Back', formula: 'Binomios con los 9 temas "Comprendido" / total binomios', calcular: kpiEducacionTeachBack },
  { id: 'kpi4', nombre: 'Lactancia Exclusiva al Egreso', formula: 'RN con LM exclusiva / total RN', calcular: kpiLactanciaExclusiva },
  { id: 'kpi5', nombre: 'Asignación de Cita Antes del Egreso', formula: 'Binomios con cita materna y neonatal asignadas / total binomios', calcular: kpiCitasAsignadas },
  { id: 'kpi6', nombre: 'Oportunidad del Egreso', formula: 'Egresos con < 2h entre orden médica y egreso real / total egresos', calcular: kpiOportunidadEgreso },
  { id: 'kpi7', nombre: 'Entrega Completa de Documentos', formula: 'Binomios con los 9 documentos entregados / total binomios', calcular: kpiDocumentosCompletos },
  { id: 'kpi8', nombre: 'Cobertura de Vacunación Neonatal', formula: 'RN con BCG y Hepatitis B aplicadas / total RN elegibles', calcular: kpiVacunacionNeonatal },
  { id: 'kpi9', nombre: 'Cobertura de Anti-D', formula: 'Madres Rh- candidatas con Anti-D aplicada / total madres candidatas', calcular: kpiAntiD },
  { id: 'kpi10', nombre: 'Detección de Riesgo Psicosocial', formula: 'Madres con riesgo psicosocial evaluado / total madres', calcular: kpiRiesgoPsicosocial },
];

// Calcula los 10 KPIs institucionales a partir del arreglo de binomios.
// Redondea el valor mostrable a entero, pero conserva `valorExacto` para
// que el índice compuesto no arrastre error de redondeo.
export function calcularKPIs(binomios) {
  return DEFINICIONES_KPI.map((def) => {
    const resultado = def.calcular(binomios);
    const sinDatos = resultado.sinDatos === true;
    return {
      id: def.id,
      nombre: def.nombre,
      formula: def.formula,
      meta: resultado.meta,
      sinDatos,
      valorExacto: sinDatos ? null : resultado.valor,
      valor: sinDatos ? null : Math.round(resultado.valor),
      banda: sinDatos ? 'neutral' : bandaColor(resultado.valor, resultado.meta),
    };
  });
}

// ---------------------------------------------------------------------------
// Índice Global de Egreso Seguro Materno Neonatal (0-100, meta >=95)
// ---------------------------------------------------------------------------

export function calcularIndiceGlobal(binomios) {
  const kpis = calcularKPIs(binomios);
  const porId = Object.fromEntries(kpis.map((k) => [k.id, k]));

  const promedioChecklist = binomios.reduce((acc, b) => acc + porcentajeGeneralBinomio(b), 0) / binomios.length;
  const kpi2 = porId.kpi2.valorExacto ?? 0;
  const kpi3 = porId.kpi3.valorExacto ?? 0;
  const kpi5 = porId.kpi5.valorExacto ?? 0;
  const kpi4 = porId.kpi4.valorExacto ?? 0;
  const kpi8 = porId.kpi8.valorExacto ?? 0;

  const componentes = [
    { etiqueta: 'Checklist general (25%)', peso: 0.25, valor: promedioChecklist },
    { etiqueta: 'Tamizajes (20%)', peso: 0.2, valor: kpi2 },
    { etiqueta: 'Educación Teach Back (15%)', peso: 0.15, valor: kpi3 },
    { etiqueta: 'Citas asignadas (15%)', peso: 0.15, valor: kpi5 },
    { etiqueta: 'Lactancia exclusiva (10%)', peso: 0.1, valor: kpi4 },
    { etiqueta: 'Vacunación (10%)', peso: 0.1, valor: kpi8 },
    { etiqueta: 'Reingresos — ilustrativo (5%)', peso: 0.05, valor: REINGRESOS_SCORE_ILUSTRATIVO },
  ];

  const indiceExacto = componentes.reduce((acc, c) => acc + c.peso * c.valor, 0);

  return {
    valorExacto: indiceExacto,
    valor: Math.round(indiceExacto),
    meta: 95,
    banda: bandaColor(indiceExacto, 95),
    componentes,
  };
}

// ---------------------------------------------------------------------------
// KPIs rápidos del Tablero (Pantalla 1)
// ---------------------------------------------------------------------------

export function calcularResumenTablero(binomios) {
  const activos = binomios.filter((b) => estadoBinomio(b) !== 'egreso_completo').length;
  const avancePromedio = binomios.reduce((acc, b) => acc + porcentajeGeneralBinomio(b), 0) / binomios.length;
  // Simplificación documentada: los datos semilla representan un corte de un
  // solo día de demo, así que "egresados hoy" es simplemente todo binomio con
  // fecha real de egreso registrada (no se compara contra la fecha del sistema).
  const egresadosHoy = binomios.filter((b) => Boolean(b.fechaRealEgreso)).length;
  const conRetraso = binomios.filter((b) => estadoBinomio(b) === 'con_retraso').length;

  return {
    activos,
    avancePromedio: Math.round(avancePromedio),
    egresadosHoy,
    conRetraso,
  };
}
