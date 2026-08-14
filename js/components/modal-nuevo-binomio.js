// components/modal-nuevo-binomio.js
// Modal de registro de un binomio nuevo (madre + recién nacido/s) desde el
// Tablero. Al guardar, crea el binomio con el checklist vacío y navega a su
// Ruta para que el usuario empiece a marcar actividades desde 0%.

import { crearBinomio, existeDocumentoMadre } from '../state.js';

// Mismas opciones que usa la Sección 7 (Lactancia materna) del checklist —
// se reutilizan literalmente para que el valor guardado siempre coincida
// con uno de los botones de esa sección (ver seed-data.js: SECCIONES[6]).
const OPCIONES_LACTANCIA = ['LM exclusiva', 'LM complementada', 'Sin LM (solo fórmula)'];

function plantillaModal() {
  return `
    <div class="modal-overlay" id="overlay-nuevo-binomio">
      <div class="modal card" role="dialog" aria-modal="true" aria-labelledby="titulo-nuevo-binomio">
        <div class="modal__header">
          <h2 id="titulo-nuevo-binomio">Registrar nuevo binomio</h2>
          <button type="button" class="modal__cerrar" data-accion="cerrar" aria-label="Cerrar formulario">✕</button>
        </div>

        <form id="form-nuevo-binomio" class="modal__body" novalidate>
          <div class="form-grid">
            <div class="form-field">
              <label for="campo-nombre-madre">Nombre de la madre *</label>
              <input id="campo-nombre-madre" name="nombreMadre" type="text" required />
            </div>
            <div class="form-field">
              <label for="campo-documento-madre">Documento de la madre *</label>
              <input id="campo-documento-madre" name="documentoMadre" type="text" required placeholder="Ej: CC 1234567890" />
              <p class="form-error" id="error-documento-madre" hidden>Ya existe un binomio registrado con este documento.</p>
            </div>
            <div class="form-field">
              <label for="campo-hc-madre">HC de la madre *</label>
              <input id="campo-hc-madre" name="hcMadre" type="text" required />
            </div>
            <div class="form-field">
              <label for="campo-cama">Cama / habitación *</label>
              <input id="campo-cama" name="camaHabitacion" type="text" required />
            </div>
            <div class="form-field">
              <label for="campo-fecha-parto">Fecha y hora del parto *</label>
              <input id="campo-fecha-parto" name="fechaHoraParto" type="datetime-local" required />
            </div>
            <div class="form-field">
              <label for="campo-hc-rn">HC del/los recién nacido(s) *</label>
              <input id="campo-hc-rn" name="hcRN" type="text" required placeholder="Ej: HC-102935, HC-102936" />
              <p class="form-hint">Si es parto múltiple, separa los HC con coma.</p>
            </div>
            <div class="form-field form-field--ancho">
              <span class="form-field__label-suelta">Sexo del/los recién nacido(s) *</span>
              <div id="lista-sexo-rn" class="lista-sexo-rn">
                <p class="form-hint">Escribe primero el/los HC del recién nacido.</p>
              </div>
            </div>
          </div>

          <hr class="modal__separador" />
          <p class="form-seccion-titulo">Campos opcionales — se completan con un valor por defecto si se dejan vacíos</p>

          <div class="form-grid">
            <div class="form-field">
              <label for="campo-tipo-parto">Tipo de parto</label>
              <select id="campo-tipo-parto" name="tipoParto">
                <option value="Vaginal">Parto vaginal</option>
                <option value="Cesárea">Cesárea</option>
              </select>
            </div>
            <div class="form-field">
              <label for="campo-semanas">Semanas de gestación</label>
              <input id="campo-semanas" name="semanasGestacion" type="number" min="20" max="43" placeholder="39" />
            </div>
            <div class="form-field">
              <label for="campo-eps">EPS</label>
              <input id="campo-eps" name="eps" type="text" placeholder="Por confirmar" />
            </div>
            <div class="form-field">
              <label for="campo-acompanante">Acompañante</label>
              <input id="campo-acompanante" name="acompanante" type="text" placeholder="Por registrar" />
            </div>
            <div class="form-field">
              <label for="campo-egreso-previsto">Fecha prevista de egreso</label>
              <input id="campo-egreso-previsto" name="fechaPrevistaEgreso" type="date" />
              <p class="form-hint">Por defecto: un día después del parto.</p>
            </div>
            <div class="form-field">
              <label for="campo-tipo-lactancia">Tipo de lactancia</label>
              <select id="campo-tipo-lactancia" name="tipoLactancia">
                ${OPCIONES_LACTANCIA.map((op) => `<option value="${op}">${op}</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label for="campo-hora-orden">Hora de orden médica de egreso</label>
              <input id="campo-hora-orden" name="horaOrdenMedica" type="datetime-local" />
            </div>
          </div>

          <div class="form-checkboxes">
            <label class="check-field"><input type="checkbox" id="campo-embarazo-multiple" /> Embarazo múltiple</label>
            <label class="check-field"><input type="checkbox" id="campo-rh-candidata" /> Candidata Rh (incompatibilidad)</label>
            <label class="check-field"><input type="checkbox" id="campo-rechazo-vacunacion" /> Familia rechaza vacunación</label>
          </div>
        </form>

        <div class="modal__footer">
          <button type="button" class="btn btn-ghost" data-accion="cerrar">Cancelar</button>
          <button type="submit" form="form-nuevo-binomio" class="btn btn-primary">Guardar y empezar checklist</button>
        </div>
      </div>
    </div>
  `;
}

function cerrarModalExistente() {
  document.getElementById('overlay-nuevo-binomio')?.remove();
}

export function abrirModalNuevoBinomio() {
  cerrarModalExistente();
  document.body.insertAdjacentHTML('beforeend', plantillaModal());

  const overlay = document.getElementById('overlay-nuevo-binomio');
  const form = document.getElementById('form-nuevo-binomio');
  const campoHcRN = document.getElementById('campo-hc-rn');
  const listaSexo = document.getElementById('lista-sexo-rn');
  const campoEmbarazoMultiple = document.getElementById('campo-embarazo-multiple');
  const campoDocumento = document.getElementById('campo-documento-madre');
  const errorDocumento = document.getElementById('error-documento-madre');

  // Un select de sexo por cada HC de RN escrito; se conserva la selección
  // ya hecha por posición mientras se sigan necesitando esa cantidad de filas.
  let sexos = [];

  function listaHcRN() {
    return campoHcRN.value.split(',').map((s) => s.trim()).filter(Boolean);
  }

  function repintarSexoRN() {
    const hcs = listaHcRN();
    sexos = hcs.map((_, i) => sexos[i] || 'Femenino');
    listaSexo.innerHTML = hcs.length
      ? hcs.map((hc, i) => `
          <div class="form-field-inline">
            <span class="form-field-inline__label">${hc}</span>
            <select data-indice="${i}" aria-label="Sexo de ${hc}">
              <option value="Femenino" ${sexos[i] === 'Femenino' ? 'selected' : ''}>Femenino</option>
              <option value="Masculino" ${sexos[i] === 'Masculino' ? 'selected' : ''}>Masculino</option>
            </select>
          </div>
        `).join('')
      : '<p class="form-hint">Escribe primero el/los HC del recién nacido.</p>';

    listaSexo.querySelectorAll('select').forEach((select) => {
      select.addEventListener('change', () => {
        sexos[Number(select.dataset.indice)] = select.value;
      });
    });

    // Solo se activa automáticamente; el usuario puede desmarcarla o
    // marcarla manualmente en cualquier otro caso.
    if (hcs.length > 1) campoEmbarazoMultiple.checked = true;
  }

  campoHcRN.addEventListener('input', repintarSexoRN);

  function cerrar() {
    document.removeEventListener('keydown', alPresionarTecla);
    overlay.remove();
  }

  function alPresionarTecla(ev) {
    if (ev.key === 'Escape') cerrar();
  }
  document.addEventListener('keydown', alPresionarTecla);

  overlay.addEventListener('click', (ev) => {
    if (ev.target === overlay) cerrar(); // clic fuera del recuadro
  });

  overlay.querySelectorAll('[data-accion="cerrar"]').forEach((boton) => {
    boton.addEventListener('click', cerrar);
  });

  campoDocumento.addEventListener('input', () => {
    errorDocumento.hidden = true;
    campoDocumento.setCustomValidity('');
  });

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (!form.reportValidity()) return;

    const documentoMadre = campoDocumento.value.trim();
    if (existeDocumentoMadre(documentoMadre)) {
      errorDocumento.hidden = false;
      campoDocumento.setCustomValidity('Documento ya registrado');
      campoDocumento.reportValidity();
      campoDocumento.focus();
      return;
    }

    const hcs = listaHcRN();
    const datosFormulario = new FormData(form);
    const semanas = datosFormulario.get('semanasGestacion');

    const id = crearBinomio({
      nombreMadre: datosFormulario.get('nombreMadre').trim(),
      documentoMadre,
      hcMadre: datosFormulario.get('hcMadre').trim(),
      hcRN: hcs,
      sexoRN: sexos.slice(0, hcs.length),
      fechaHoraParto: datosFormulario.get('fechaHoraParto'),
      camaHabitacion: datosFormulario.get('camaHabitacion').trim(),
      tipoParto: datosFormulario.get('tipoParto'),
      semanasGestacion: semanas ? Number(semanas) : undefined,
      eps: datosFormulario.get('eps').trim() || undefined,
      acompanante: datosFormulario.get('acompanante').trim() || undefined,
      fechaPrevistaEgreso: datosFormulario.get('fechaPrevistaEgreso') || undefined,
      embarazoMultiple: campoEmbarazoMultiple.checked,
      rhCandidata: document.getElementById('campo-rh-candidata').checked,
      rechazoVacunacion: document.getElementById('campo-rechazo-vacunacion').checked,
      tipoLactancia: datosFormulario.get('tipoLactancia'),
      horaOrdenMedica: datosFormulario.get('horaOrdenMedica') || undefined,
    });

    cerrar();
    location.hash = `#/paciente/${id}/ruta`;
  });

  document.getElementById('campo-nombre-madre').focus();
}
