// seed-data.js
// Esquema oficial de las 10 secciones de la Lista de Chequeo Integral de
// Egreso Seguro Madre-Recién Nacido (FSFB) + generador de los 6 binomios
// ficticios usados en la demo.
//
// Modelo de un ítem:
//   { id, nombre, responsables: [rol...] }
// Modelo de un grupo (subconjunto de ítems dentro de una sección que
// comparten tipo de control y, opcionalmente, una condición de aplicabilidad):
//   {
//     id, nombre, tipo: 'binario' | 'multicheck' | 'doble' | 'validacion',
//     cumpleLabel?: texto del botón positivo para tipo 'binario' (por defecto "Cumple"),
//     condicion?: (binomio) => boolean   // si no aplica, el grupo se excluye del cálculo
//     items: [ {id, nombre, responsables} ... ]
//   }
// Modelo de una sección:
//   { id, numero, nombre, grupos: [grupo...] }

export const ROLES = [
  'Enfermería',
  'Pediatría',
  'Ginecología',
  'Trabajo Social',
  'Facturación / Admisiones',
  'Coordinador de egreso',
  'Vista general (todos los roles)',
];

export const ROL_POR_DEFECTO = 'Vista general (todos los roles)';

// Constante ilustrativa: para este prototipo no existen datos reales de
// reingresos (ocurren después del egreso, fuera de alcance de la demo).
// Se documenta aquí, explícitamente, como valor pendiente de integrar.
export const REINGRESOS_SCORE_ILUSTRATIVO = 90;

function item(id, nombre, responsables) {
  return { id, nombre, responsables };
}

export const SECCIONES = [
  {
    id: 's1',
    numero: 1,
    nombre: 'Validación clínica materna',
    grupos: [
      {
        id: 's1',
        tipo: 'binario',
        items: [
          item('s1-1', 'Signos vitales estables últimas 12 horas', ['Ginecología', 'Enfermería']),
          item('s1-2', 'TA dentro de metas definidas', ['Ginecología', 'Enfermería']),
          item('s1-3', 'Sin signos de preeclampsia posparto', ['Ginecología']),
          item('s1-4', 'Involución uterina adecuada', ['Ginecología', 'Enfermería']),
          item('s1-5', 'Loquios normales', ['Enfermería']),
          item('s1-6', 'Sangrado controlado últimas 4 horas', ['Enfermería']),
          item('s1-7', 'Dolor controlado', ['Enfermería']),
          item('s1-8', 'Herida quirúrgica valorada (si aplica)', ['Ginecología']),
          item('s1-9', 'Deambulación adecuada', ['Enfermería']),
          item('s1-10', 'Micción espontánea adecuada', ['Enfermería']),
          item('s1-11', 'Conciliación medicamentosa realizada', ['Ginecología', 'Enfermería']),
          item('s1-12', 'Fórmula médica explicada', ['Ginecología']),
          item('s1-13', 'Medicamentos entregados', ['Enfermería']),
        ],
      },
    ],
  },
  {
    id: 's2',
    numero: 2,
    nombre: 'Validación clínica del recién nacido',
    grupos: [
      {
        id: 's2',
        tipo: 'binario',
        items: [
          item('s2-1', 'Signos vitales normales', ['Pediatría']),
          item('s2-2', 'Estabilidad respiratoria', ['Pediatría']),
          item('s2-3', 'Termorregulación adecuada', ['Pediatría']),
          item('s2-4', 'Alimentación efectiva', ['Pediatría']),
          item('s2-5', 'Eliminación urinaria documentada', ['Pediatría', 'Enfermería']),
          item('s2-6', 'Eliminación meconial documentada', ['Pediatría', 'Enfermería']),
          item('s2-7', 'Evaluación de ictericia realizada', ['Pediatría']),
          item('s2-8', 'Control de peso registrado', ['Pediatría', 'Enfermería']),
          item('s2-9', 'Pérdida de peso dentro de rango esperado', ['Pediatría']),
          item('s2-10', 'Valoración pediátrica de egreso realizada', ['Pediatría']),
        ],
      },
    ],
  },
  {
    id: 's3',
    numero: 3,
    nombre: 'Tamizajes neonatales (PITN)',
    grupos: [
      {
        id: 's3a',
        nombre: 'Programa Integral de Tamizaje Neonatal',
        tipo: 'multicheck',
        columnas: ['Realizado', 'Registrado', 'Resultado informado'],
        items: [
          item('s3a-1', 'Tamizaje metabólico', ['Enfermería', 'Pediatría']),
          item('s3a-2', 'Tamizaje auditivo', ['Enfermería', 'Pediatría']),
          item('s3a-3', 'Tamizaje visual (reflejo rojo)', ['Enfermería', 'Pediatría']),
          item('s3a-4', 'Tamizaje cardiopatías congénitas', ['Enfermería', 'Pediatría']),
        ],
      },
      {
        id: 's3b',
        nombre: 'Pasaporte de Tamizaje',
        tipo: 'binario',
        items: [
          item('s3b-1', 'Pasaporte diligenciado', ['Enfermería']),
          item('s3b-2', 'Padres reciben explicación', ['Enfermería']),
          item('s3b-3', 'Ruta de reclamación explicada', ['Enfermería']),
          item('s3b-4', 'Registro educativo realizado', ['Enfermería']),
        ],
      },
    ],
  },
  {
    id: 's4',
    numero: 4,
    nombre: 'Vacunación e inmunización',
    grupos: [
      {
        id: 's4a',
        nombre: 'Recién nacido',
        tipo: 'binario',
        items: [
          item('s4a-1', 'BCG aplicada', ['Enfermería', 'Pediatría']),
          item('s4a-2', 'Hepatitis B aplicada', ['Enfermería', 'Pediatría']),
          item('s4a-3', 'Carné vacunación diligenciado', ['Enfermería']),
          item('s4a-4', 'Registro digital realizado', ['Enfermería']),
          item('s4a-5', 'Educación en vacunación realizada', ['Enfermería']),
        ],
      },
      {
        id: 's4b',
        nombre: 'En caso de rechazo',
        tipo: 'binario',
        // Condicional: solo aplica si la familia rechazó la vacunación.
        condicion: (binomio) => binomio.rechazoVacunacion === true,
        items: [
          item('s4b-1', 'Consejería pediatría', ['Pediatría']),
          item('s4b-2', 'Intervención trabajo social', ['Trabajo Social']),
          item('s4b-3', 'Registro negativa informada', ['Enfermería']),
          item('s4b-4', 'Consentimiento firmado', ['Trabajo Social']),
        ],
      },
      {
        id: 's4c',
        nombre: 'Mujer en posparto con incompatibilidad de grupo y/o Rh',
        tipo: 'binario',
        // Condicional: solo aplica si la madre es candidata Rh-.
        condicion: (binomio) => binomio.rhCandidata === true,
        items: [
          item('s4c-1', 'Grupo y Rh verificados', ['Ginecología', 'Enfermería']),
          item('s4c-2', 'Elegibilidad Anti-D evaluada', ['Ginecología']),
          item('s4c-3', 'Anti-D aplicada (si aplica)', ['Enfermería']),
          item('s4c-4', 'Educación registrada', ['Enfermería']),
        ],
      },
    ],
  },
  {
    id: 's5',
    numero: 5,
    nombre: 'Salud mental y riesgo psicosocial',
    grupos: [
      {
        id: 's5',
        tipo: 'binario',
        items: [
          item('s5-1', 'Tamizaje depresión posparto', ['Enfermería']),
          item('s5-2', 'Riesgo suicida descartado', ['Trabajo Social']),
          item('s5-3', 'Identificación red de apoyo', ['Trabajo Social']),
          item('s5-4', 'Riesgo psicosocial evaluado', ['Trabajo Social']),
          item('s5-5', 'Intervención psicología (si aplica)', ['Trabajo Social']),
          item('s5-6', 'Plan de seguimiento definido', ['Trabajo Social']),
        ],
      },
    ],
  },
  {
    id: 's6',
    numero: 6,
    nombre: 'Educación para el egreso',
    grupos: [
      {
        id: 's6',
        tipo: 'doble',
        items: [
          item('s6-1', 'Signos de alarma madre', ['Enfermería']),
          item('s6-2', 'Signos de alarma RN', ['Enfermería', 'Pediatría']),
          item('s6-3', 'Lactancia materna', ['Enfermería']),
          item('s6-4', 'Sueño seguro', ['Enfermería']),
          item('s6-5', 'Cuidados del cordón', ['Enfermería']),
          item('s6-6', 'Vacunación', ['Enfermería']),
          item('s6-7', 'Tamizajes', ['Enfermería']),
          item('s6-8', 'Controles posteriores', ['Enfermería']),
          item('s6-9', 'Medicamentos', ['Enfermería']),
        ],
      },
    ],
  },
  {
    id: 's7',
    numero: 7,
    nombre: 'Lactancia materna',
    // Campo de selección única, no forma parte del promedio de la sección;
    // se usa para el KPI 4 (Lactancia exclusiva al egreso).
    seleccion: {
      campo: 'tipoLactancia',
      opciones: ['LM exclusiva', 'LM complementada', 'Sin LM (solo fórmula)'],
    },
    grupos: [
      {
        id: 's7',
        tipo: 'binario',
        items: [
          item('s7-1', 'Escala LATCH aplicada', ['Enfermería']),
          item('s7-2', 'Puntaje registrado', ['Enfermería']),
          item('s7-3', 'Técnica correcta observada', ['Enfermería']),
          item('s7-4', 'Agarres corregidos', ['Enfermería']),
          item('s7-5', 'Manejo de complicaciones (reconoce qué hacer)', ['Enfermería']),
          item('s7-6', 'Material educativo entregado', ['Enfermería']),
        ],
      },
    ],
  },
  {
    id: 's8',
    numero: 8,
    nombre: 'Continuidad del cuidado (citas)',
    grupos: [
      {
        id: 's8',
        tipo: 'binario',
        items: [
          item('s8-1', 'Cita materna asignada (3 a 5 días posparto)', ['Facturación / Admisiones']),
          item('s8-2', 'Fecha registrada (materna)', ['Facturación / Admisiones']),
          item('s8-3', 'Cita neonatal asignada (3 a 5 días)', ['Facturación / Admisiones']),
          item('s8-4', 'Fecha registrada (neonatal)', ['Facturación / Admisiones']),
          item('s8-5', 'Datos de contacto verificados', ['Trabajo Social']),
        ],
      },
    ],
  },
  {
    id: 's9',
    numero: 9,
    nombre: 'Documentación de egreso',
    grupos: [
      {
        id: 's9',
        tipo: 'binario',
        cumpleLabel: 'Entregado',
        items: [
          item('s9-1', 'Epicrisis madre', ['Coordinador de egreso']),
          item('s9-2', 'Epicrisis RN', ['Coordinador de egreso']),
          item('s9-3', 'Fórmulas médicas', ['Coordinador de egreso']),
          item('s9-4', 'Medicamentos iniciales', ['Coordinador de egreso']),
          item('s9-5', 'Carné vacunación', ['Coordinador de egreso']),
          item('s9-6', 'Pasaporte neonatal', ['Coordinador de egreso']),
          item('s9-7', 'Certificado nacido vivo', ['Coordinador de egreso']),
          item('s9-8', 'Licencias maternidad/paternidad', ['Coordinador de egreso']),
          item('s9-9', 'Recursos educativos', ['Coordinador de egreso']),
        ],
      },
    ],
  },
  {
    id: 's10',
    numero: 10,
    nombre: 'Validación final de egreso',
    grupos: [
      {
        id: 's10',
        tipo: 'validacion',
        items: [
          item('s10-enfermeria', 'Enfermería', ['Enfermería']),
          item('s10-pediatria', 'Pediatría', ['Pediatría']),
          item('s10-ginecologia', 'Ginecología', ['Ginecología']),
          item('s10-trabajosocial', 'Trabajo Social', ['Trabajo Social']),
          item('s10-facturacion', 'Facturación', ['Facturación / Admisiones']),
          item('s10-coordinador', 'Coordinador de egreso', ['Coordinador de egreso']),
        ],
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Construcción de estados de checklist (vacíos / completos / parciales)
// ---------------------------------------------------------------------------

function estadoItemVacio(tipo) {
  switch (tipo) {
    case 'binario':
      return { estado: 'pendiente' }; // 'pendiente' | 'cumple' | 'no_aplica'
    case 'multicheck':
      return { realizado: false, registrado: false, resultado_informado: false };
    case 'doble':
      return { enseñado: false, comprendido: false };
    case 'validacion':
      return { validado: false, nombre: '', hora: '' };
    default:
      return {};
  }
}

function estadoItemCompleto(tipo) {
  switch (tipo) {
    case 'binario':
      return { estado: 'cumple' };
    case 'multicheck':
      return { realizado: true, registrado: true, resultado_informado: true };
    case 'doble':
      return { enseñado: true, comprendido: true };
    case 'validacion':
      return { validado: false, nombre: '', hora: '' }; // se completa aparte, con nombre/hora
    default:
      return {};
  }
}

// Construye el checklist vacío completo (todas las secciones/grupos) para un binomio.
// Exportada para que state.js la reutilice al registrar un binomio nuevo desde la UI.
export function construirChecklistVacio() {
  const checklist = {};
  for (const seccion of SECCIONES) {
    for (const grupo of seccion.grupos) {
      const estadosGrupo = {};
      for (const it of grupo.items) {
        estadosGrupo[it.id] = estadoItemVacio(grupo.tipo);
      }
      checklist[grupo.id] = estadosGrupo;
    }
  }
  return checklist;
}

// Aplica un "plan" de avance por grupo: { grupoId: 'completo' | 'vacio' | fraccion(0-1) }
// Los grupos no mencionados quedan vacíos por defecto.
function aplicarPlan(checklist, plan) {
  for (const seccion of SECCIONES) {
    for (const grupo of seccion.grupos) {
      const nivel = plan[grupo.id];
      if (nivel === undefined || nivel === 'vacio') continue;
      const ids = grupo.items.map((it) => it.id);
      if (nivel === 'completo') {
        for (const id of ids) checklist[grupo.id][id] = estadoItemCompleto(grupo.tipo);
      } else if (typeof nivel === 'number') {
        const cuantos = Math.round(nivel * ids.length);
        ids.forEach((id, idx) => {
          checklist[grupo.id][id] = idx < cuantos ? estadoItemCompleto(grupo.tipo) : estadoItemVacio(grupo.tipo);
        });
      }
    }
  }
  return checklist;
}

function validar(checklist, rolKey, nombre, hora) {
  checklist.s10[rolKey] = { validado: true, nombre, hora };
}

// ---------------------------------------------------------------------------
// Los 6 binomios ficticios de la demo
// ---------------------------------------------------------------------------

export function crearDatosSemilla() {
  const binomios = [];

  // 1) María Fernanda Rojas — cuello de botella administrativo: clínico e
  //    información casi completos, pero documentación/citas/validación final
  //    se quedan atrás (~65-70% de avance general).
  {
    const checklist = construirChecklistVacio();
    aplicarPlan(checklist, {
      s1: 'completo',
      s2: 'completo',
      s3a: 'completo',
      s3b: 'completo',
      s4a: 'completo',
      s5: 'completo',
      s6: 'completo',
      s7: 'completo',
      s8: 0.4,
      s9: 0.22,
    });
    validar(checklist, 's10-enfermeria', 'Laura Gómez', '06:40');
    validar(checklist, 's10-pediatria', 'Dr. Andrés Peña', '07:05');
    binomios.push({
      id: 'b1',
      hcMadre: 'HC-102934',
      nombreMadre: 'María Fernanda Rojas',
      documentoMadre: 'CC 1032456789',
      hcRN: ['HC-102935'],
      sexoRN: ['Femenino'],
      fechaHoraParto: '2026-08-12T08:15',
      tipoParto: 'Cesárea',
      semanasGestacion: 39,
      eps: 'Sura EPS',
      acompanante: 'Carlos Rojas (esposo)',
      camaHabitacion: '4B - 412',
      fechaPrevistaEgreso: '2026-08-14',
      fechaRealEgreso: null,
      embarazoMultiple: false,
      rhCandidata: false,
      rechazoVacunacion: false,
      tipoLactancia: 'LM exclusiva',
      horaOrdenMedica: '2026-08-14T07:30',
      horaEgresoReal: null,
      retraso: false,
      checklist,
      autorizacion: { autorizado: false, fecha: null, hora: null },
    });
  }

  // 2) Binomio recién ingresado (~5-10%).
  {
    const checklist = construirChecklistVacio();
    aplicarPlan(checklist, {
      s1: 0.15,
      s2: 0.1,
    });
    binomios.push({
      id: 'b2',
      hcMadre: 'HC-103012',
      nombreMadre: 'Angie Paola Martínez',
      documentoMadre: 'CC 1019887654',
      hcRN: ['HC-103013'],
      sexoRN: ['Masculino'],
      fechaHoraParto: '2026-08-14T02:50',
      tipoParto: 'Vaginal',
      semanasGestacion: 38,
      eps: 'Nueva EPS',
      acompanante: 'Rosa Martínez (madre)',
      camaHabitacion: '3A - 305',
      fechaPrevistaEgreso: '2026-08-16',
      fechaRealEgreso: null,
      embarazoMultiple: false,
      rhCandidata: false,
      rechazoVacunacion: false,
      tipoLactancia: 'LM exclusiva',
      horaOrdenMedica: null,
      horaEgresoReal: null,
      retraso: false,
      checklist,
      autorizacion: { autorizado: false, fecha: null, hora: null },
    });
  }

  // 3) Retraso marcado en sección clínica (tamizajes) — badge "Con retraso".
  {
    const checklist = construirChecklistVacio();
    aplicarPlan(checklist, {
      s1: 'completo',
      s2: 0.6,
      s3a: 0.25, // tamizajes atrasados, deliberadamente
      s3b: 'vacio',
      s4a: 0.4,
      s5: 0.5,
      s6: 0.3,
      s7: 0.3,
    });
    binomios.push({
      id: 'b3',
      hcMadre: 'HC-102877',
      nombreMadre: 'Diana Carolina Suárez',
      documentoMadre: 'CC 1026789012',
      hcRN: ['HC-102878'],
      sexoRN: ['Femenino'],
      fechaHoraParto: '2026-08-13T14:10',
      tipoParto: 'Vaginal',
      semanasGestacion: 40,
      eps: 'Compensar EPS',
      acompanante: 'Jorge Suárez (esposo)',
      camaHabitacion: '3B - 318',
      fechaPrevistaEgreso: '2026-08-15',
      fechaRealEgreso: null,
      embarazoMultiple: false,
      rhCandidata: false,
      rechazoVacunacion: false,
      tipoLactancia: 'LM complementada',
      horaOrdenMedica: null,
      horaEgresoReal: null,
      // Simplificación documentada: para el prototipo, "con retraso" se marca
      // con un booleano en los datos semilla en vez de calcular tiempos reales
      // transcurridos desde el ingreso (ver README y calculations.js).
      retraso: true,
      checklist,
      autorizacion: { autorizado: false, fecha: null, hora: null },
    });
  }

  // 4) Egreso completo (100%, incluida validación final autorizada).
  {
    const checklist = construirChecklistVacio();
    aplicarPlan(checklist, {
      s1: 'completo',
      s2: 'completo',
      s3a: 'completo',
      s3b: 'completo',
      s4a: 'completo',
      s5: 'completo',
      s6: 'completo',
      s7: 'completo',
      s8: 'completo',
      s9: 'completo',
    });
    validar(checklist, 's10-enfermeria', 'Laura Gómez', '05:10');
    validar(checklist, 's10-pediatria', 'Dr. Andrés Peña', '05:20');
    validar(checklist, 's10-ginecologia', 'Dra. Ivonne Castro', '05:32');
    validar(checklist, 's10-trabajosocial', 'Sandra Higuera', '05:40');
    validar(checklist, 's10-facturacion', 'Camilo Rey', '05:50');
    validar(checklist, 's10-coordinador', 'Paula Méndez', '06:00');
    binomios.push({
      id: 'b4',
      hcMadre: 'HC-102650',
      nombreMadre: 'Lina Marcela Torres',
      documentoMadre: 'CC 1015443322',
      hcRN: ['HC-102651'],
      sexoRN: ['Masculino'],
      fechaHoraParto: '2026-08-11T20:05',
      tipoParto: 'Cesárea',
      semanasGestacion: 39,
      eps: 'Sanitas EPS',
      acompanante: 'Fernando Torres (esposo)',
      camaHabitacion: '4A - 401',
      fechaPrevistaEgreso: '2026-08-13',
      fechaRealEgreso: '2026-08-13',
      embarazoMultiple: false,
      rhCandidata: false,
      rechazoVacunacion: false,
      tipoLactancia: 'LM exclusiva',
      horaOrdenMedica: '2026-08-13T05:00',
      horaEgresoReal: '2026-08-13T06:15',
      retraso: false,
      checklist,
      autorizacion: { autorizado: true, fecha: '2026-08-13', hora: '06:05' },
    });
  }

  // 5) Avance intermedio — parto múltiple (gemelar), madre Rh- candidata a Anti-D.
  {
    const checklist = construirChecklistVacio();
    aplicarPlan(checklist, {
      s1: 'completo',
      s2: 0.7,
      s3a: 0.5,
      s3b: 0.5,
      s4a: 0.6,
      s4c: 0.5, // grupo condicional: incompatibilidad Rh
      s5: 'completo',
      s6: 0.55,
      s7: 0.5,
      s8: 0.2,
    });
    validar(checklist, 's10-enfermeria', 'Laura Gómez', '09:15');
    binomios.push({
      id: 'b5',
      hcMadre: 'HC-102998',
      nombreMadre: 'Katherine Vanessa López',
      documentoMadre: 'CC 1022334455',
      hcRN: ['HC-102999', 'HC-103000'],
      sexoRN: ['Masculino', 'Femenino'],
      fechaHoraParto: '2026-08-13T03:30',
      tipoParto: 'Cesárea',
      semanasGestacion: 36,
      eps: 'Famisanar EPS',
      acompanante: 'Diego López (esposo)',
      camaHabitacion: '2C - 210',
      fechaPrevistaEgreso: '2026-08-16',
      fechaRealEgreso: null,
      embarazoMultiple: true,
      rhCandidata: true,
      rechazoVacunacion: false,
      tipoLactancia: 'LM complementada',
      horaOrdenMedica: null,
      horaEgresoReal: null,
      retraso: false,
      checklist,
      autorizacion: { autorizado: false, fecha: null, hora: null },
    });
  }

  // 6) Avance intermedio — familia que rechazó la vacunación (grupo condicional 4b).
  {
    const checklist = construirChecklistVacio();
    aplicarPlan(checklist, {
      s1: 'completo',
      s2: 'completo',
      s3a: 0.75,
      s3b: 'completo',
      s4a: 0.4,
      s4b: 0.5, // grupo condicional: rechazo de vacunación
      s5: 0.66,
      s6: 0.77,
      s7: 'completo',
      s8: 0.6,
      s9: 0.11,
    });
    validar(checklist, 's10-enfermeria', 'Laura Gómez', '10:02');
    validar(checklist, 's10-ginecologia', 'Dra. Ivonne Castro', '10:20');
    binomios.push({
      id: 'b6',
      hcMadre: 'HC-102711',
      nombreMadre: 'Sara Milena Buitrago',
      documentoMadre: 'CC 1029981122',
      hcRN: ['HC-102712'],
      sexoRN: ['Femenino'],
      fechaHoraParto: '2026-08-12T17:45',
      tipoParto: 'Vaginal',
      semanasGestacion: 40,
      eps: 'Sura EPS',
      acompanante: 'Yolanda Buitrago (madre)',
      camaHabitacion: '3A - 309',
      fechaPrevistaEgreso: '2026-08-15',
      fechaRealEgreso: null,
      embarazoMultiple: false,
      rhCandidata: false,
      rechazoVacunacion: true,
      tipoLactancia: 'Sin LM (solo fórmula)',
      horaOrdenMedica: null,
      horaEgresoReal: null,
      retraso: false,
      checklist,
      autorizacion: { autorizado: false, fecha: null, hora: null },
    });
  }

  return binomios;
}
