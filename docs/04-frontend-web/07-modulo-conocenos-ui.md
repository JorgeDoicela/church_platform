# Módulo Conócenos y Gestión de Ministerios (`/conocenos` y `/ministries`)

## 1. Propósito y Rutas

- **Vista pública (`/conocenos`):** Implementada de forma aislada en `frontend/src/app/features/about/` con lazy loading desde [app.routes.ts](../../frontend/src/app/app.routes.ts) y enlazada en la barra de navegación pública mediante [top-navbar.presets.ts](../../frontend/src/app/shared/components/top-navbar/top-navbar.presets.ts). La sección `#ministerios` carga dinámicamente los ministerios activos desde `GET /api/public/ministries` mediante [public-ministries.service.ts](../../frontend/src/app/shared/ministries/public-ministries.service.ts).
- **Panel administrativo (`/ministries`):** Implementado en `frontend/src/app/features/ministries-admin/` bajo `MainShellComponent`, protegido por `permissionGuard` (`ministries:catalog:read`, `ministries:catalog:manage`). Permite crear, editar, reordenar, mostrar/ocultar, eliminar ministerios y subir imágenes convertidas automáticamente a WebP (`/images/uploads/ministries/YYYY/MM/...`).

## 2. Arquitectura de Componentes

| Componente | Responsabilidad |
| :--- | :--- |
| [about.page.ts](../../frontend/src/app/features/about/pages/about.page.ts) | Contenedor principal con `<app-top-navbar>`, alternancia de bandas `.public-section-white` / `.public-section-tinted`, cierre horizontal a ancho completo (`max-width: 1340px`) con CTAs a `/visitanos` y `/sermones`, y pie de página institucional. |
| [about-hero.component.ts](../../frontend/src/app/features/about/components/about-hero.component.ts) | Portada full-bleed adaptativa (`calc(100svh - var(--public-navbar-height))` en PC y layout flex en `<= 1024px`) con degradado superior desde `--surface-card` fundido sobre la fotografía de fachada (`public/images/about/hero-fachada.webp`). |
| [about-mission-vision.component.ts](../../frontend/src/app/features/about/components/about-mission-vision.component.ts) | Composición editorial centrada y abierta con la **Misión I.B.S.S** y **Visión I.B.S.S** oficiales y su concordancia bíblica sin cajas genéricas. |
| [about-history.component.ts](../../frontend/src/app/features/about/components/about-history.component.ts) | Línea de tiempo interactiva guiada por scroll: en PC, curva Bézier SVG en S generada dinámicamente (`ResizeObserver`, `stroke-dashoffset` + `getPointAtLength`) conectando 4 etapas fotográficas alternadas izquierda/derecha; en móvil, columna única con riel vertical de progreso. |
| [about-pastor.component.ts](../../frontend/src/app/features/about/components/about-pastor.component.ts) | Perfil del **Pastor Adrián Muñoz** con retrato `4/5` (`imagePosition` configurable), biografía, cita editorial limpia y soporte para testimonio pastoral completo mediante diálogo modal accesible (`role="dialog"`, `Escape`, bloqueo de scroll del documento y limpieza en `DestroyRef`). |
| [about-beliefs.component.ts](../../frontend/src/app/features/about/components/about-beliefs.component.ts) | **Declaración de Fe** en 2 columnas en PC (cabecera y botón *Expandir todos* fijos con `position: sticky` a la izquierda, artículos doctrinales a la derecha con despliegue animado CSS Grid e icono SVG `+` rotatorio `45deg`). |
| [about-ministries.component.ts](../../frontend/src/app/features/about/components/about-ministries.component.ts) | Showcase editorial alternado en zig-zag (foto izquierda/texto derecha en filas impares, texto izquierda/foto derecha en filas pares; columna única en `<= 860px`) con aparición direccional por scroll mediante `IntersectionObserver`, soporte `prefers-reduced-motion` y **collage editorial adaptativo** (1 foto protagonista, 2 fotos asimétricas, o bento 1+2 con indicador `+N fotos` para 4+ fotos) que abre el álbum interactivo [about-ministry-album-modal.component.ts](../../frontend/src/app/features/about/components/about-ministry-album-modal.component.ts) (vista detalle ampliado con tira de miniaturas + vista cuadrícula de álbum completo, teclado y swipe táctil). |

### 2.1 Panel Administrativo de Ministerios (`/ministries`)

| Archivo | Responsabilidad |
| :--- | :--- |
| [ministries-workspace.page.ts](../../frontend/src/app/features/ministries-admin/pages/ministries-workspace.page.ts) | Consola principal con filtros por visibilidad (`Todos`, `Visibles`, `Ocultos`), buscador, enlace directo a `/conocenos#ministerios` y gestión del drawer de edición. |
| [ministry-admin-row.component.ts](../../frontend/src/app/features/ministries-admin/components/ministry-admin-row.component.ts) | Tarjeta administrativa por ministerio con miniatura `16/10` (`object-position`), estado de visibilidad, controles de reordenamiento (`↑`/`↓`), editar, mostrar/ocultar y eliminar. |
| [ministry-editor-drawer.component.ts](../../frontend/src/app/features/ministries-admin/components/ministry-editor-drawer.component.ts) | Drawer lateral con vista previa interactiva (incluyendo navegación de galería), subida de múltiples imágenes con conversión automática a WebP (`POST /cover-image`, hasta 8 fotos por ministerio), reordenamiento interno, reemplazo individual, selector de encuadre (`object-position`) por foto, orden y visibilidad. |
| [ministries-admin-api.service.ts](../../frontend/src/app/features/ministries-admin/services/ministries-admin-api.service.ts) | Cliente HTTP tipado contra `/api/ministries/{ministryId}/church-ministries`. |
| [ministries-admin-state.service.ts](../../frontend/src/app/features/ministries-admin/services/ministries-admin-state.service.ts) | Estado reactivo con Signals e invalidación automática de caché de `PublicMinistriesService`. |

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
