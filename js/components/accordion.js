// components/accordion.js
// Comportamiento del acordeón de 10 secciones (Pantalla 2). Varias secciones
// pueden estar expandidas a la vez: se prioriza que el usuario compare
// secciones sin perder el estado de las demás durante la demo en vivo.
//
// `onToggle(seccionId, abierto)` es opcional: permite que el llamador
// recuerde qué secciones quedaron abiertas (por ejemplo, en un Set a nivel
// de módulo) para poder restaurarlas cuando la vista se vuelve a pintar
// tras un cambio de datos.
export function activarAcordeon(contenedor, onToggle) {
  contenedor.querySelectorAll('.accordion-item__header').forEach((boton) => {
    boton.addEventListener('click', () => {
      const item = boton.closest('.accordion-item');
      const panel = item.querySelector('.accordion-item__panel');
      const abierto = item.getAttribute('data-open') === 'true';
      const nuevoAbierto = !abierto;
      item.setAttribute('data-open', String(nuevoAbierto));
      boton.setAttribute('aria-expanded', String(nuevoAbierto));
      panel.hidden = !nuevoAbierto;
      if (typeof onToggle === 'function') onToggle(item.dataset.seccion, nuevoAbierto);
    });
  });
}
