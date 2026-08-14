// components/role-selector.js
// Selector de rol simulado (sin autenticación real). El rol activo se
// guarda en localStorage vía state.js y afecta qué se resalta en el
// checklist y qué tarjeta de validación final puede operar cada usuario.

import { ROLES } from '../seed-data.js';
import { obtenerRolActivo, establecerRolActivo } from '../state.js';

export function renderSelectorRol() {
  const activo = obtenerRolActivo();
  const opciones = ROLES.map((rol) => `<option value="${rol}" ${rol === activo ? 'selected' : ''}>${rol}</option>`).join('');
  return `
    <div class="role-selector">
      <label for="selector-rol">Rol activo</label>
      <select id="selector-rol" aria-label="Rol activo">${opciones}</select>
    </div>
  `;
}

export function activarSelectorRol(contenedor, onChange) {
  const select = contenedor.querySelector('#selector-rol');
  if (!select) return;
  select.addEventListener('change', () => {
    establecerRolActivo(select.value);
    if (typeof onChange === 'function') onChange(select.value);
  });
}
