# Módulo Conócenos (Identidad Institucional Pública)

## 1. Propósito y Ruta (`/conocenos`)

Implementado de forma aislada en `frontend/src/app/features/about/` con lazy loading desde [app.routes.ts](../../frontend/src/app/app.routes.ts) y enlazado en la barra de navegación pública mediante [top-navbar.presets.ts](../../frontend/src/app/shared/components/top-navbar/top-navbar.presets.ts).

## 2. Arquitectura de Componentes

| Componente | Responsabilidad |
| :--- | :--- |
| [about.page.ts](../../frontend/src/app/features/about/pages/about.page.ts) | Contenedor principal con `<app-top-navbar>`, alternancia de bandas `.public-section-white` / `.public-section-tinted`, cierre horizontal a ancho completo (`max-width: 1340px`) con CTAs a `/visitanos` y `/sermones`, y pie de página institucional. |
| [about-hero.component.ts](../../frontend/src/app/features/about/components/about-hero.component.ts) | Portada full-bleed adaptativa (`calc(100svh - var(--public-navbar-height))` en PC y layout flex en `<= 1024px`) con degradado superior desde `--surface-card` fundido sobre la fotografía de fachada (`public/images/about/hero-fachada.webp`). |
| [about-mission-vision.component.ts](../../frontend/src/app/features/about/components/about-mission-vision.component.ts) | Composición editorial centrada y abierta con la **Misión I.B.S.S** y **Visión I.B.S.S** oficiales y su concordancia bíblica sin cajas genéricas. |
| [about-history.component.ts](../../frontend/src/app/features/about/components/about-history.component.ts) | Línea de tiempo interactiva guiada por scroll: en PC, curva Bézier SVG en S generada dinámicamente (`ResizeObserver`, `stroke-dashoffset` + `getPointAtLength`) conectando 4 etapas fotográficas alternadas izquierda/derecha; en móvil, columna única con riel vertical de progreso. |
| [about-pastor.component.ts](../../frontend/src/app/features/about/components/about-pastor.component.ts) | Perfil del **Pastor Adrián Muñoz** con retrato `4/5` (`imagePosition` configurable), biografía, cita editorial limpia, enlaces directos a `/sermones` y `/visitanos`, y soporte para testimonio pastoral completo mediante diálogo modal accesible (`role="dialog"`, `Escape`, bloqueo de scroll del documento y limpieza en `DestroyRef`). |
| [about-beliefs.component.ts](../../frontend/src/app/features/about/components/about-beliefs.component.ts) | **Declaración de Fe** en 2 columnas en PC (cabecera y botón *Expandir todos* fijos con `position: sticky` a la izquierda, artículos doctrinales a la derecha con despliegue animado CSS Grid e icono SVG `+` rotatorio `45deg`). |
| [about-ministries.component.ts](../../frontend/src/app/features/about/components/about-ministries.component.ts) | Galería fotográfica limpia en flex centrado (3 columnas en escritorio, 2 en tablet, 1 en móvil) para balancear filas con cualquier número de ministerios (`16/10`, `imagePosition` por tarjeta), horarios y descripciones, incluyendo **Ministerio de Danza y Teatro**. |

## 3. Modelo y Contenido Centralizado

- Contratos tipados: [about.models.ts](../../frontend/src/app/features/about/models/about.models.ts) (`PastorProfile.testimony`, `PastorProfile.imagePosition`, `MinistryHighlight.imagePosition`).
- Fuente única de contenido institucional: [about.content.ts](../../frontend/src/app/features/about/data/about.content.ts).
- Pruebas unitarias (Vitest):
  - [about-beliefs.component.spec.ts](../../frontend/src/app/features/about/components/about-beliefs.component.spec.ts)
  - [about-pastor.component.spec.ts](../../frontend/src/app/features/about/components/about-pastor.component.spec.ts)
  - [about-ministries.component.spec.ts](../../frontend/src/app/features/about/components/about-ministries.component.spec.ts)

## 4. Guía Operativa para Sesión Fotográfica y Actualización de Contenido

### 4.1 Especificaciones de Fotografía

| Destino | Orientación y Relación | Ruta Objetivo | Encuadre (`imagePosition`) |
| :--- | :--- | :--- | :--- |
| Retrato del Pastor Adrián Muñoz | Vertical `4:5` (retrato editorial, dejar aire sobre la cabeza) | `frontend/public/images/about/pastor.webp` | `center 20%` (evita recortar rostro/cabeza) |
| Cultos Dominicales y Enseñanza | Horizontal `16:10` o `3:2` | `frontend/public/images/about/ministries/dominical.webp` | `center center` |
| Oración Congregacional | Horizontal `16:10` o `3:2` | `frontend/public/images/about/ministries/oracion.webp` | `center center` |
| Ministerio de Mujeres | Horizontal `16:10` o `3:2` | `frontend/public/images/about/ministries/mujeres.webp` | `center 25%` |
| Ministerio de Varones | Horizontal `16:10` o `3:2` | `frontend/public/images/about/ministries/varones.webp` | `center 25%` |
| Ministerio de Jóvenes | Horizontal `16:10` o `3:2` | `frontend/public/images/about/ministries/jovenes.webp` | `center 25%` |
| Ministerio de Danza y Teatro | Horizontal `16:10` o `3:2` | `frontend/public/images/about/ministries/danza-teatro.webp` | `center 25%` |
| Comunicaciones y Transmisiones | Horizontal `16:10` o `3:2` | `frontend/public/images/about/ministries/comunicaciones.webp` | `center center` |

> Si participan menores de edad en alguna fotografía de ministerio, verificar consentimiento previo de sus padres o representantes antes de publicarla.

### 4.2 Optimización Automática a WebP

Copiar los archivos originales (`.jpg` / `.png`) a `frontend/public/images/about/` y ejecutar:

```bash
node scripts/convert-to-webp.mjs --dir frontend/public/images/about --max-width 1400 --quality 82 --delete-originals
```

### 4.3 Integración del Testimonio Pastoral

Cuando el Pastor Adrián Muñoz apruebe el texto de su testimonio, agregar el bloque `testimony` dentro de `ABOUT_PAGE_CONTENT.pastor` en [about.content.ts](../../frontend/src/app/features/about/data/about.content.ts):

```ts
testimony: {
  eyebrow: 'TESTIMONIO PASTORAL',
  title: 'Llamado por gracia al servicio de Su Iglesia',
  summary: 'Resumen breve opcional de 1 a 2 líneas visible en la tarjeta principal.',
  triggerLabel: 'Leer testimonio',
  paragraphs: [
    'Primer párrafo aprobado por el pastor...',
    'Segundo párrafo aprobado por el pastor...'
  ]
}
```

El componente [about-pastor.component.ts](../../frontend/src/app/features/about/components/about-pastor.component.ts) habilita automáticamente el botón y el diálogo modal accesible en cuanto `testimony.paragraphs` contiene contenido.
