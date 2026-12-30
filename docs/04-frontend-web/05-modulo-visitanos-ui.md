# Módulo Visítanos y Gestión de Horarios UI (`/visitanos` y `/schedules`)

Documenta la vista pública `/visitanos` ([frontend/src/app/features/visit](../../frontend/src/app/features/visit)), los servicios compartidos de horarios ([frontend/src/app/shared/schedules](../../frontend/src/app/shared/schedules)) y el panel administrativo `/schedules` ([frontend/src/app/features/schedules-admin](../../frontend/src/app/features/schedules-admin)).

## 1. Arquitectura y Aislamiento

- **Ruta pública:** `/visitanos` cargada con lazy loading mediante `VISIT_ROUTES` ([visit.routes.ts](../../frontend/src/app/features/visit/visit.routes.ts)).
- **Ruta administrativa:** `/schedules` protegida por `authGuard` y `permissionGuard([PERMISSIONS.schedules.catalogRead, PERMISSIONS.schedules.catalogManage])` dentro de `MainShellComponent` (lazy), cargada mediante `SCHEDULES_ADMIN_ROUTES` ([schedules-admin.routes.ts](../../frontend/src/app/features/schedules-admin/schedules-admin.routes.ts)).
- **Reutilización sin acoplamiento entre features:**
  - [PublicSchedulesService](../../frontend/src/app/shared/schedules/public-schedules.service.ts), [public-schedule.models.ts](../../frontend/src/app/shared/schedules/public-schedule.models.ts) y [public-schedule.utils.ts](../../frontend/src/app/shared/schedules/public-schedule.utils.ts) viven en `frontend/src/app/shared/schedules/` y son consumidos por `features/landing`, `features/visit` y `features/schedules-admin`.
  - [VisitMap3dComponent](../../frontend/src/app/shared/components/visit-map-3d/visit-map-3d.component.ts) vive en `frontend/src/app/shared/components/visit-map-3d/`.

## 2. Página Pública (`/visitanos`) e Integración con Portada (`/`)

| Componente / Archivo | Responsabilidad |
| :--- | :--- |
| [visit.page.ts](../../frontend/src/app/features/visit/pages/visit.page.ts) | Página contenedora (`Smart`): consulta `GET /api/public/schedules`, gestiona estados `loading`/`error`/`empty`/`success` y calcula la próxima reunión en tiempo real. |
| [visit-hero.component.ts](../../frontend/src/app/features/visit/components/visit-hero.component.ts) | Portada full-bleed adaptativa (`calc(100svh - var(--public-navbar-height))` en PC y layout flex en `<= 1024px`) con degradado superior desde `--surface-card`, aviso de próxima reunión desde BD, CTAs a Google Maps y copia de dirección. |
| [visit-schedules.component.ts](../../frontend/src/app/features/visit/components/visit-schedules.component.ts) | Lista editorial abierta en 3 columnas (PC) y columna única (móvil) separada por divisores sutiles: día/modalidad/hora, título/descripción y ubicación/enlace virtual opcional. |
| [visit-map-hub.component.ts](../../frontend/src/app/features/visit/components/visit-map-hub.component.ts) | Mapa dual Google Maps / 3D (`@defer (on viewport)`, selector en `top-right`, `overlayLayout="landing"`, altura móvil `clamp(540px, 74svh, 680px)`) junto a guía abierta por medio de transporte con botones a Google Maps, Waze y copia de coordenadas GPS. |
| [visit-first-time-guide.component.ts](../../frontend/src/app/features/visit/components/visit-first-time-guide.component.ts) | Grilla editorial abierta `2×2` sin cajas repetitivas, con iconos SVG directos (`stroke-width: 1.5`) y divisores superiores sutiles. |
| [visit-faq.component.ts](../../frontend/src/app/features/visit/components/visit-faq.component.ts) | Preguntas frecuentes en 2 columnas en PC (cabecera izquierda `sticky`), despliegue suave CSS Grid (`grid-template-rows: 0fr -> 1fr`) e icono SVG `+` rotatorio (`45deg`). |
| [landing.page.ts](../../frontend/src/app/features/landing/pages/landing.page.ts) | Sincroniza dinámicamente desde `GET /api/public/schedules` el badge principal del hero, el resumen de horarios en la sección de ubicación y la lista de horarios del footer. |

### 2.1 Mapa 3D Interactivo (`shared/components/visit-map-3d/`)

- **Renderizado 100% cliente (WebGL / MapLibre GL JS):** tiles vectoriales de OpenFreeMap y edificios 3D PMTiles de Overture Maps acotados al sector real (`SOUTH_QUITO_BOUNDS` y `SECTOR_BUILDINGS_BOUNDS`, `minZoom: 14.6`, `maxZoom: 18.5`, `maxPitch: 60`, `maxTileCacheSize: 32`, `pixelRatio <= 2`, extrusión genérica desde `minzoom: 14.8`).
- **Referencias 360° verificadas ([visit-map-3d.landmarks.ts](../../frontend/src/app/shared/components/visit-map-3d/visit-map-3d.landmarks.ts)):** 11 hitos verificados alrededor del templo (norte, este, sureste, sur, suroeste y oeste), con ruta continua estilo Google Maps (`#4285f4` / `#185abc` en claro y `#73c6f0` / `#1a5fb4` en oscuro) trazada por encima de edificios genéricos y debajo de etiquetas y edificios destacados.
- **Panel de referencias ([visit-map-3d-landmarks-panel.component.ts](../../frontend/src/app/shared/components/visit-map-3d/visit-map-3d-landmarks-panel.component.ts)):** filas planas separadas por divisores sutiles, cierre SVG sin marco y adaptación en móvil como *bottom sheet* compacto de ancho completo sin dirección secundaria en la lista.
- **Controles y atribución:** `AttributionControl({ compact: true })` colapsado en `top-left` (landing) o `bottom-right` (hub), controles `+ / - / 2D / ⌖` y `Referencias` alineados en la base inferior.

## 3. Panel Administrativo de Horarios (`/schedules`)

| Componente / Archivo | Responsabilidad |
| :--- | :--- |
| [schedules-workspace.page.ts](../../frontend/src/app/features/schedules-admin/pages/schedules-workspace.page.ts) | Consola administrativa con filtros por estado (`Todos`, `Activos`, `Ocultos`), modalidad, día de la semana y búsqueda textual. |
| [schedule-admin-row.component.ts](../../frontend/src/app/features/schedules-admin/components/schedule-admin-row.component.ts) | Tarjeta de fila con acciones RBAC de reordenamiento (`↑`/`↓`), edición, activación/ocultación y eliminación. |
| [schedule-editor-drawer.component.ts](../../frontend/src/app/features/schedules-admin/components/schedule-editor-drawer.component.ts) | Drawer lateral para crear/editar horarios con vista previa pública en tiempo real, cálculo automático de duración y validación de rangos horarios y URLs. |
| [schedules-admin-state.service.ts](../../frontend/src/app/features/schedules-admin/services/schedules-admin-state.service.ts) y [schedules-admin-api.service.ts](../../frontend/src/app/features/schedules-admin/services/schedules-admin-api.service.ts) | Estado reactivo con Signals y cliente HTTP contra `/api/ministries/{ministryId}/schedules`. |

## 4. Utilidades y Pruebas

- [public-schedule.utils.ts](../../frontend/src/app/shared/schedules/public-schedule.utils.ts) validado por [public-schedule.utils.spec.ts](../../frontend/src/app/shared/schedules/public-schedule.utils.spec.ts).
- [visit-schedule.util.ts](../../frontend/src/app/features/visit/utils/visit-schedule.util.ts) validado por [visit-schedule.util.spec.ts](../../frontend/src/app/features/visit/utils/visit-schedule.util.spec.ts).
