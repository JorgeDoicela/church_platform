# Módulo Actividades y Eventos UI (`/events` y `/#eventos`)

Documenta la consola administrativa `/events` ([frontend/src/app/features/events-admin](../../frontend/src/app/features/events-admin)), los servicios compartidos de lectura pública ([frontend/src/app/shared/events](../../frontend/src/app/shared/events)) y su integración con la sección **Próximas actividades (`#eventos`)** de la portada pública (`/`).

---

## 1. Enrutamiento y Protección RBAC

- **Ruta administrativa:** `/events` cargada con lazy loading dentro de `MainShellComponent` mediante `EVENTS_ADMIN_ROUTES` ([events-admin.routes.ts](../../frontend/src/app/features/events-admin/events-admin.routes.ts)).
- **Guards y permisos:** `authGuard` + `permissionGuard([PERMISSIONS.events.catalogRead, PERMISSIONS.events.catalogManage])`. La eliminación y acciones de escritura se condicionan además con `events:catalog:manage` y `events:catalog:delete`.
- **Aislamiento sin dependencias cruzadas:** `PublicEventsService`, `public-event.models.ts` y `public-event.utils.ts` residen en `frontend/src/app/shared/events/` para ser consumidos tanto por `features/landing` como por `features/events-admin` (invalidación de caché tras mutaciones).

---

## 2. Catálogo de Archivos y Componentes

### 2.1 Consola Administrativa (`frontend/src/app/features/events-admin/`)

| Archivo | Tipo | Responsabilidad |
| :--- | :--- | :--- |
| [events-workspace.page.ts](../../frontend/src/app/features/events-admin/pages/events-workspace.page.ts) | Smart (Page) | Consola principal de agenda congregacional con contador de publicadas, acceso directo a `/#eventos`, filtros por estado (`ALL`, `Draft`, `Published`, `Cancelled`), filtro por vigencia temporal (`ALL`, próximas, pasadas) y búsqueda textual. |
| [event-admin-row.component.ts](../../frontend/src/app/features/events-admin/components/event-admin-row.component.ts) | Dumb (UI) | Tarjeta operativa por actividad con miniatura de portada (`object-position`), fecha, horario, estado, controles de reordenamiento (`↑`/`↓`), publicación/despublicación, cancelación, edición y eliminación. |
| [event-editor-drawer.component.ts](../../frontend/src/app/features/events-admin/components/event-editor-drawer.component.ts) | Dumb (UI) | Panel lateral de creación y edición con vista previa, carga de portada convertida automáticamente a WebP (`POST /cover-image`), selector de encuadre (`imagePosition`), fecha calendario, rango horario, ubicación y bandera de destacado. |
| [events-admin-api.service.ts](../../frontend/src/app/features/events-admin/services/events-admin-api.service.ts) | Servicio HTTP | Cliente tipado contra `/api/ministries/{ministryId}/events` (CRUD, `publish`, `unpublish`, `cancel`, `reorder` y `cover-image`). |
| [events-admin-state.service.ts](../../frontend/src/app/features/events-admin/services/events-admin-state.service.ts) | Estado (Signals) | Provisto a nivel de página; administra filtros, lista reactiva, avisos de operación e invalidación de `PublicEventsService`. |
| [events-admin.models.ts](../../frontend/src/app/features/events-admin/models/events-admin.models.ts) | Modelos | Contratos TypeScript de solicitud y respuesta para la consola administrativa. |

### 2.2 Servicios Compartidos e Integración Pública (`frontend/src/app/shared/events/`)

| Archivo | Responsabilidad |
| :--- | :--- |
| [public-events.service.ts](../../frontend/src/app/shared/events/public-events.service.ts) | Consulta `GET /api/public/events?limit=6` con caché compartida y método de invalidación. |
| [public-event.models.ts](../../frontend/src/app/shared/events/public-event.models.ts) | Interfaces tipadas para actividades públicas (`PublicChurchEvent`). |
| [public-event.utils.ts](../../frontend/src/app/shared/events/public-event.utils.ts) | Formateo de fechas calendario, rangos horarios y helpers de visualización (validados por [public-event.utils.spec.ts](../../frontend/src/app/shared/events/public-event.utils.spec.ts)). |

- **Integración con Portada (`/`):** [LandingPageComponent](../../frontend/src/app/features/landing/pages/landing.page.ts) consume `PublicEventsService` para renderizar `EventsGridComponent` en `/#eventos`. Cuando no existen actividades futuras en estado `Published`, la sección se oculta automáticamente ajustando el contraste alterno de la banda `#visitanos`.
- **Especificación REST relacionada:** [Módulo de Actividades y Eventos (API)](../02-backend-servicios/07-modulo-actividades-api.md).
