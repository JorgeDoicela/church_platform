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
| [about-pastor.component.ts](../../frontend/src/app/features/about/components/about-pastor.component.ts) | Perfil del **Pastor Adrián Muñoz** con retrato `4/5`, biografía, cita editorial limpia sin caja y enlaces directos a `/sermones` y `/visitanos`. |
| [about-beliefs.component.ts](../../frontend/src/app/features/about/components/about-beliefs.component.ts) | **Declaración de Fe** en 2 columnas en PC (cabecera y botón *Expandir todos* fijos con `position: sticky` a la izquierda, artículos doctrinales a la derecha con despliegue animado CSS Grid e icono SVG `+` rotatorio `45deg`). |
| [about-ministries.component.ts](../../frontend/src/app/features/about/components/about-ministries.component.ts) | Galería fotográfica limpia en 3 columnas (`16/10`, sin cajas cerradas) con horarios y descripción de los ministerios semanales. |

## 3. Modelo y Contenido Centralizado

- Contratos tipados: [about.models.ts](../../frontend/src/app/features/about/models/about.models.ts).
- Fuente única de contenido institucional: [about.content.ts](../../frontend/src/app/features/about/data/about.content.ts).
- Pruebas unitarias (Vitest): [about-beliefs.component.spec.ts](../../frontend/src/app/features/about/components/about-beliefs.component.spec.ts).
