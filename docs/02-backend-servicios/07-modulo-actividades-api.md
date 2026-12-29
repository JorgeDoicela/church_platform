# Módulo de Actividades y Eventos (API Pública y Administrativa)

El módulo `Events` gestiona las actividades y eventos con fecha específica de la iglesia (noches de adoración, jornadas de oración, estudios especiales, retiros), separados arquitectónicamente de los horarios semanales recurrentes (`Schedules`).

Implementado en [ChurchEvent.cs](../../backend/src/ChurchPlatform.Domain/Events/ChurchEvent.cs), [ChurchEventService.cs](../../backend/src/ChurchPlatform.Application/Events/Services/ChurchEventService.cs), [PublicEventsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Events/PublicEventsController.cs) y [EventsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Events/EventsController.cs).

---

## 1. Endpoints Públicos (`/api/public/events`)

Implementados en [PublicEventsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Events/PublicEventsController.cs):

| Método | Ruta | Acceso | Caché | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/public/events?limit=6` | Anónimo | `OutputCache` (`public-events`, 5 min, `VaryByQuery("limit")`) | Lista las próximas actividades en estado `Published` cuya fecha `EventDate` es mayor o igual al día actual en zona horaria de Ecuador (`UTC-5`), ordenadas por `DisplayOrder`, `EventDate` y `StartTime`. Límite acotado entre 1 y 24. | `200` |

### Respuesta (`PublicChurchEventDto`)

```json
[
  {
    "id": "00000000-0000-0000-0000-000000000000",
    "title": "Noche de Adoración y Gratitud",
    "slug": "noche-de-adoracion-y-gratitud",
    "description": "Un tiempo especial de alabanza congregacional, lectura bíblica y gratitud.",
    "eventDate": "2027-01-15",
    "startTime": "19:30",
    "endTime": "21:30",
    "location": "Auditorio Principal · IBSS",
    "imageUrl": "/images/uploads/events/2027/01/noche-de-adoracion-1a2b3c4d.webp",
    "imageAlt": "Congregación adorando en el auditorio principal",
    "imagePosition": "center 35%",
    "isFeatured": true,
    "displayOrder": 1
  }
]
```

---

## 2. Endpoints Administrativos (`/api/ministries/{ministryId}/events`)

Implementados en [EventsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Events/EventsController.cs). Toda mutación invalida automáticamente la etiqueta `public-events` de `IOutputCacheStore`.

| Método | Ruta | Permiso RBAC | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/ministries/{ministryId}/events` | `events:catalog:read` | Lista actividades del ministerio con filtros opcionales `status` (`Draft`, `Published`, `Cancelled`), `upcomingOnly` (`true`/`false`) y `search`. | `200`, `401`, `403` |
| `GET` | `/api/ministries/{ministryId}/events/{eventId}` | `events:catalog:read` | Obtiene el detalle completo (`ChurchEventDto`) de una actividad del ministerio. | `200`, `401`, `403`, `404` |
| `POST` | `/api/ministries/{ministryId}/events` | `events:catalog:manage` | Crea una actividad validando invariantes de dominio y generando un `Slug` único automáticamente. | `201`, `400`, `401`, `403`, `422` |
| `PUT` | `/api/ministries/{ministryId}/events/{eventId}` | `events:catalog:manage` | Actualiza los datos, fecha, horario, portada, estado y orden de una actividad. | `200`, `400`, `401`, `403`, `404`, `422` |
| `POST` | `/api/ministries/{ministryId}/events/{eventId}/publish` | `events:catalog:manage` | Cambia el estado de la actividad a `Published`. | `200`, `401`, `403`, `404` |
| `POST` | `/api/ministries/{ministryId}/events/{eventId}/unpublish` | `events:catalog:manage` | Cambia el estado de la actividad a `Draft` (oculta del sitio público). | `200`, `401`, `403`, `404` |
| `POST` | `/api/ministries/{ministryId}/events/{eventId}/cancel` | `events:catalog:manage` | Marca la actividad como `Cancelled` (oculta del sitio público). | `200`, `401`, `403`, `404` |
| `PUT` | `/api/ministries/{ministryId}/events/reorder` | `events:catalog:manage` | Reasigna secuencialmente `DisplayOrder` según `orderedIds`. | `200`, `400`, `401`, `403` |
| `POST` | `/api/ministries/{ministryId}/events/cover-image` | `events:catalog:manage` | Recibe `multipart/form-data` (`file`, máximo 10 MB, PNG/JPG/WebP), convierte la imagen a WebP mediante `IPublicImageStorageService` bajo la categoría `events` (`/images/uploads/events/YYYY/MM/...`) y devuelve `UploadedEventImageDto`. | `200`, `400`, `401`, `403` |
| `DELETE` | `/api/ministries/{ministryId}/events/{eventId}` | `events:catalog:delete` | Elimina permanentemente la actividad del catálogo. | `204`, `401`, `403`, `404` |

---

## 3. Reglas de Dominio e Invariantes

Definidas en [ChurchEvent.cs](../../backend/src/ChurchPlatform.Domain/Events/ChurchEvent.cs) y verificadas en [EventsDomainTests.cs](../../backend/tests/ChurchPlatform.Domain.UnitTests/EventsDomainTests.cs):

- `Title`: obligatorio, máximo 160 caracteres.
- `Slug`: generado y normalizado en minúsculas ASCII desde el título; único en base de datos, máximo 180 caracteres.
- `Description`: obligatoria, máximo 1200 caracteres.
- `EventDate`: fecha calendario obligatoria (`YYYY-MM-DD`).
- `StartTime` y `EndTime`: `StartTime` obligatorio (`HH:mm`); si se informa `EndTime`, debe ser estrictamente posterior a `StartTime`.
- `Location`: obligatoria, máximo 200 caracteres.
- `ImageUrl`: obligatoria, máximo 1000 caracteres; solo admite rutas internas que inicien con `/` (sin `//`) o URLs absolutas `http`/`https`.
- `ImageAlt`: opcional (máximo 240 caracteres); si se omite, adopta el valor de `Title`.
- `ImagePosition`: opcional (máximo 40 caracteres); valor por defecto `center 35%`.
- `DisplayOrder`: entero no negativo (`>= 0`).
