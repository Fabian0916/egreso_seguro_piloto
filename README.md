# Egreso Seguro — Prototipo (FSFB, Ginecobstetricia)

Prototipo funcional interactivo para el proyecto de mejoramiento **"Egreso
Seguro"** de la Fundación Santa Fe de Bogotá, servicio de Ginecobstetricia.

Le da a cada actor del egreso (enfermería, pediatría, ginecología, trabajo
social, facturación/admisiones, coordinación de egreso) un checklist digital
organizado en las 10 secciones oficiales de la Lista de Chequeo Integral de
Egreso Seguro Madre-Recién Nacido, y le da a los líderes un panorama
consolidado (por paciente y a nivel institucional) del avance hacia un
egreso seguro.

**Este es un prototipo de demostración**, no el sistema final de producción:
no tiene backend, base de datos ni autenticación real. Todo el estado vive
en el navegador (`localStorage`).

## Qué incluye

- 6 pantallas: Tablero consolidado, Ruta del binomio (con el checklist de
  las 10 secciones integrado en un acordeón), Validación final de egreso,
  e Indicadores institucionales — más las vistas de detalle por paciente.
- 6 binomios madre-hijo ficticios con distintos niveles de avance.
- Selector de rol simulado (sin login) que resalta las actividades propias
  de cada rol y habilita/deshabilita los botones de validación final.
- Cálculo en vivo de avances por ítem/sección/binomio y de los 10 KPIs +
  Índice Global institucional, a partir del estado real del checklist.
- Persistencia en `localStorage` del navegador (cada navegador ve solo sus
  propios cambios).
- Registro de binomios nuevos desde el Tablero (botón "+ Nuevo binomio"),
  con el checklist de las 10 secciones vacío desde 0%.
- Descarga de un reporte en CSV (se abre directo en Excel) con los datos y
  el avance de todos los binomios, desde el botón "Descargar reporte (CSV)"
  del Tablero.
- Diseño responsive (celular, tablet, escritorio).

## Qué NO incluye (fuera de alcance)

- Backend, base de datos o API real.
- Autenticación/login real de usuarios.
- Integración con historia clínica u otros sistemas de la FSFB.
- Multi-usuario en tiempo real.

## Stack técnico

HTML, CSS y JavaScript **vanilla** (sin frameworks, sin paso de build, sin
dependencias npm en producción), usando ES Modules nativos
(`<script type="module">`) y enrutamiento por hash escrito a mano
(`#/tablero`, `#/paciente/:id/ruta`, `#/paciente/:id/validacion`,
`#/indicadores`).

## Cómo correrlo localmente

Los módulos ES no cargan correctamente si abres `index.html` directamente
con `file://` (CORS del navegador lo bloquea). Debes servir la carpeta con
un servidor local simple:

```bash
npx serve .
# o
python3 -m http.server 8000
```

Luego abre `http://localhost:3000` (o el puerto que indique el comando) en
el navegador.

## Estructura de carpetas

```
egreso-seguro/
├── index.html
├── README.md
├── css/
│   ├── tokens.css        # variables de color y tipografía
│   ├── layout.css        # encabezado, navegación, layout general
│   └── components.css    # tarjetas, acordeón, badges, checklist, KPIs...
├── js/
│   ├── main.js            # bootstrap + router por hash
│   ├── state.js            # estado en memoria + localStorage
│   ├── seed-data.js        # esquema de las 10 secciones + 6 binomios ficticios
│   ├── calculations.js     # funciones puras: % de avance, 10 KPIs, índice global
│   ├── views/
│   │   ├── dashboard.js         # Pantalla 1 — Tablero
│   │   ├── ruta.js              # Pantallas 2 y 3 — Ruta + checklist detallado
│   │   ├── validacion-final.js  # Pantalla 4 — Validación final de egreso
│   │   └── indicadores.js       # Pantalla 5 — Indicadores institucionales
│   └── components/
│       ├── accordion.js
│       ├── progress.js          # barra, anillo/donut, steppers
│       └── role-selector.js
└── assets/
    └── favicon.svg
```

## Decisiones y simplificaciones documentadas

Estas quedan también como comentarios en el código fuente, junto a donde se
aplican:

- **"Con retraso"**: en vez de calcular horas reales sin avance desde el
  ingreso, se usa un campo booleano `retraso` en los datos semilla
  (`seed-data.js`, `calculations.js: estadoBinomio`).
- **Regla de color por bandas** (verde/ámbar/rojo): verde si `valor >= meta`,
  ámbar si `valor >= 90% de la meta`, rojo si está por debajo
  (`calculations.js: bandaColor`). Para el color de sección dentro del
  acordeón de la ruta se usa una variante más simple: rojo si `% < 40`,
  ámbar si `40–99%`, verde si `100%` (`calculations.js: bandaColorSeccion`).
- **Fecha de ingreso** en el tablero: no existe un campo explícito, se usa
  la fecha/hora del parto como proxy (`views/dashboard.js`).
- **Tamizajes y vacunación por RN** (KPIs 2 y 8): el checklist se registra
  por binomio, no por recién nacido individual. Si el binomio cumple el
  ítem, se cuentan todos sus RN (relevante en partos múltiples)
  (`calculations.js: kpiTamizajes`, `kpiVacunacionNeonatal`).
- **"No aplica" en ítems binarios**: cuenta como 100% de avance del ítem
  (no penaliza), tal como indica el modelo de datos del brief.
- **Grupos condicionales** (rechazo de vacunación, incompatibilidad Rh en
  la Sección 4): si no aplican para un binomio, se excluyen del cálculo de
  la sección en vez de contar como 0% (`calculations.js: grupoAplica`).
- **Cobertura de Anti-D** (KPI 9) y **Oportunidad del Egreso** (KPI 6):
  si no hay madres candidatas / egresos registrados en la muestra, se
  muestra "Sin casos en el período" en vez de dividir por cero.
- **Índice Global**: el componente de "Reingresos" (5% del peso) usa una
  constante ilustrativa (`REINGRESOS_SCORE_ILUSTRATIVO = 90` en
  `seed-data.js`) porque los reingresos ocurren después del egreso, fuera
  del alcance de esta demo.
- **Reporte CSV**: usa `;` como separador (no `,`), porque Excel en
  configuración regional es-CO trata la coma como separador decimal y,
  con `,`, todo el contenido termina apilado en una sola columna. Incluye
  BOM UTF-8 al inicio del archivo para que tildes y "ñ" se vean bien al
  abrirlo en Excel (`reporte-csv.js`).

## Desplegar en Vercel

Este proyecto es un sitio estático puro, así que **no requiere ninguna
configuración de build** en Vercel:

1. Sube este repositorio a GitHub (si aún no lo está).
2. En el [dashboard de Vercel](https://vercel.com/dashboard), usa **Import
   Project** y selecciona el repositorio de GitHub.
3. Cuando Vercel pregunte por el framework, dejá:
   - **Build Command**: vacío (ninguno).
   - **Output Directory**: la raíz del proyecto (`.`).
   - **Install Command**: vacío (no hay dependencias que instalar).
4. Deploy. Como el enrutamiento es por hash (`#/...`), no se necesitan
   rewrites ni un `vercel.json` — todas las rutas se sirven desde el mismo
   `index.html` y el navegador resuelve la "página" en el cliente.

## Verificación manual antes de cada entrega

- Navegación completa: Tablero → Ruta de un paciente → Checklist → Validación
  final, y Tablero → Indicadores.
- Marcar ítems del checklist actualiza en vivo el % del ítem, la sección, el
  avance general del binomio, el badge del tablero y los 10 KPIs +
  Índice Global de Indicadores.
- El selector de rol resalta las actividades correspondientes y solo
  habilita "Validar ahora" en la tarjeta del rol activo.
- El botón "Restaurar datos de ejemplo" repone los 6 binomios originales.
- Sin errores en la consola del navegador, en escritorio y en un viewport
  de ~390px de ancho.
