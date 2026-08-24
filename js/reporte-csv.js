// reporte-csv.js
// Genera y descarga un reporte en CSV (se abre directo en Excel) con los
// datos de todos los binomios registrados. Sin dependencias: arma el texto
// a mano y dispara la descarga con un Blob, igual de "vanilla" que el resto
// del proyecto.

import { SECCIONES } from './seed-data.js';
import { porcentajeGeneralBinomio, porcentajeSeccion, estadoBinomio, ETIQUETA_ESTADO_BINOMIO } from './calculations.js';

// Excel en configuración regional es-CO interpreta la coma como separador
// decimal, así que un CSV separado por comas se ve todo apilado en una sola
// columna. El punto y coma es el separador que Excel espera en ese caso.
const SEPARADOR = ';';

// Envuelve en comillas y escapa comillas internas si el valor trae el
// separador, comillas o saltos de línea — regla estándar de CSV (RFC 4180).
function celda(valor) {
  const texto = valor === null || valor === undefined ? '' : String(valor);
  if (texto.includes(SEPARADOR) || texto.includes('"') || texto.includes('\n')) {
    return `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
}

function fila(valores) {
  return valores.map(celda).join(SEPARADOR);
}

function generarCSV(binomios) {
  const encabezados = [
    'ID', 'Nombre madre', 'Documento madre', 'HC madre', 'HC recién nacido(s)', 'Sexo recién nacido(s)',
    'Fecha y hora del parto', 'Tipo de parto', 'Semanas de gestación', 'EPS', 'Acompañante',
    'Cama / habitación', 'Embarazo múltiple', 'Fecha prevista de egreso', 'Fecha real de egreso',
    'Estado', 'Avance general (%)',
    ...SECCIONES.map((s) => `${s.numero}. ${s.nombre} (%)`),
    'Egreso autorizado', 'Fecha autorización', 'Hora autorización',
  ];

  const filas = binomios.map((b) => fila([
    b.id,
    b.nombreMadre,
    b.documentoMadre,
    b.hcMadre,
    b.hcRN.join(' / '),
    b.sexoRN.join(' / '),
    b.fechaHoraParto,
    b.tipoParto,
    b.semanasGestacion,
    b.eps,
    b.acompanante,
    b.camaHabitacion,
    b.embarazoMultiple ? 'Sí' : 'No',
    b.fechaPrevistaEgreso,
    b.fechaRealEgreso || '',
    ETIQUETA_ESTADO_BINOMIO[estadoBinomio(b)].texto,
    Math.round(porcentajeGeneralBinomio(b)),
    ...SECCIONES.map((s) => Math.round(porcentajeSeccion(s, b))),
    b.autorizacion.autorizado ? 'Sí' : 'No',
    b.autorizacion.fecha || '',
    b.autorizacion.hora || '',
  ]));

  // BOM al inicio: sin esto, Excel en Windows suele mostrar mal las tildes/ñ.
  // CRLF entre filas: el salto de línea que Excel espera en Windows.
  return '﻿' + [fila(encabezados), ...filas].join('\r\n');
}

export function descargarReporteCSV(binomios) {
  const csv = generarCSV(binomios);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const fecha = new Date().toISOString().slice(0, 10);

  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = `egreso-seguro-reporte-${fecha}.csv`;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(url);
}
