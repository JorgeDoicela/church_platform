# Módulo de Ministerios y Espacios Semanales (API Pública y Administrativa)

El módulo `Ministries` gestiona de forma dinámica el catálogo público de ministerios y espacios semanales mostrados en la sección `#ministerios` de `/conocenos`, incluyendo sus textos, horarios de referencia, orden de visualización, estado de visibilidad e imágenes optimizadas automáticamente a WebP.

Implementado en [ChurchMinistry.cs](../../backend/src/ChurchPlatform.Domain/Ministries/ChurchMinistry.cs), [ChurchMinistryService.cs](../../backend/src/ChurchPlatform.Application/Ministries/Services/ChurchMinistryService.cs), [PublicMinistriesController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Ministries/PublicMinistriesController.cs) y [ChurchMinistriesController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Ministries/ChurchMinistriesController.cs).

---

## 1. Endpoints Públicos (`/api/public/ministries`)

Implementados en [PublicMinistriesController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Ministries/PublicMinistriesController.cs):

| Método | Ruta | Acceso | Caché | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/public/ministries` | Anónimo | `OutputCache` (`public-ministries`, 5 min, `VaryByHeader("Origin")`) | Lista los ministerios y espacios activos (`IsActive = true`), ordenados por `DisplayOrder` y `Name`. | `200` |

### Respuesta (`PublicChurchMinistryDto`)

```json
[
  {
    "id": "00000000-0000-0000-0000-000000000000",
    "name": "Cultos Dominicales y Enseñanza",
    "slug": "cultos-dominicales-y-ensenanza",
    "scheduleHint": "Domingos · 8:00 AM y 11:00 AM",
    "description": "Dos reuniones semanales de adoración congregacional, lectura bíblica y predicación expositiva abiertas a toda la familia.",
    "imageUrl": "/images/uploads/ministries/2026/12/cultos-dominicales-1a2b3c4d.webp",
    "imageAlt": "Congregación reunida en adoración dominical",
    "imagePosition": "center center",
    "galleryImages": [
      {
        "imageUrl": "/images/uploads/ministries/2026/12/cultos-dominicales-1a2b3c4d.webp",
        "imageAlt": "Congregación reunida en adoración dominical",
        "imagePosition": "center center"
      },
      {
        "imageUrl": "/images/uploads/ministries/2026/12/cultos-dominicales-2b3c4d5e.webp",
        "imageAlt": "Predicación expositiva dominical",
        "imagePosition": "center 25%"
      }
    ],
    "displayOrder": 1
  }
]
```

---

## 2. Endpoints Administrativos (`/api/ministries/{ministryId}/church-ministries`)

Implementados en [ChurchMinistriesController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Ministries/ChurchMinistriesController.cs). Toda mutación invalida automáticamente la etiqueta `public-ministries` de `IOutputCacheStore`.

| Método | Ruta | Permiso RBAC | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/ministries/{ministryId}/church-ministries` | `ministries:catalog:read` | Lista todos los ministerios del ministerio propietario con filtros opcionales `isActive` (`true`/`false`) y `search`. | `200`, `401`, `403` |
| `GET` | `/api/ministries/{ministryId}/church-ministries/{churchMinistryId}` | `ministries:catalog:read` | Obtiene el detalle completo (`ChurchMinistryDto`) de un ministerio. | `200`, `401`, `403`, `404` |
| `POST` | `/api/ministries/{ministryId}/church-ministries` | `ministries:catalog:manage` | Crea un ministerio validando invariantes de dominio y generando un `Slug` único automáticamente. | `201`, `400`, `401`, `403`, `422` |
| `PUT` | `/api/ministries/{ministryId}/church-ministries/{churchMinistryId}` | `ministries:catalog:manage` | Actualiza nombre, horario de referencia, descripción, portada, encuadre, visibilidad y orden. | `200`, `400`, `401`, `403`, `404`, `422` |
| `POST` | `/api/ministries/{ministryId}/church-ministries/{churchMinistryId}/activate` | `ministries:catalog:manage` | Activa la visibilidad pública del ministerio (`IsActive = true`). | `200`, `401`, `403`, `404` |
| `POST` | `/api/ministries/{ministryId}/church-ministries/{churchMinistryId}/deactivate` | `ministries:catalog:manage` | Oculta el ministerio del sitio público (`IsActive = false`). | `200`, `401`, `403`, `404` |
| `PUT` | `/api/ministries/{ministryId}/church-ministries/reorder` | `ministries:catalog:manage` | Reasigna secuencialmente `DisplayOrder` según `orderedIds`. | `200`, `400`, `401`, `403` |
| `POST` | `/api/ministries/{ministryId}/church-ministries/cover-image` | `ministries:catalog:manage` | Recibe `multipart/form-data` (`file`, máximo 10 MB, PNG/JPG/WebP), convierte automáticamente la imagen a WebP mediante `IPublicImageStorageService` bajo la categoría `ministries` (`/images/uploads/ministries/YYYY/MM/...`) y devuelve `UploadedMinistryImageDto`. | `200`, `400`, `401`, `403` |
| `DELETE` | `/api/ministries/{ministryId}/church-ministries/{churchMinistryId}` | `ministries:catalog:delete` | Elimina permanentemente el ministerio del catálogo. | `204`, `401`, `403`, `404` |

---

## 3. Reglas de Dominio e Invariantes

Definidas en [ChurchMinistry.cs](../../backend/src/ChurchPlatform.Domain/Ministries/ChurchMinistry.cs) y verificadas en [MinistriesDomainTests.cs](../../backend/tests/ChurchPlatform.Domain.UnitTests/MinistriesDomainTests.cs):

- `Name`: obligatorio, máximo 120 caracteres.
- `Slug`: generado y normalizado en minúsculas ASCII desde el nombre; único en base de datos, máximo 140 caracteres.
- `ScheduleHint`: obligatorio, máximo 140 caracteres.
- `Description`: obligatoria, máximo 600 caracteres.
- `ImageUrl`: obligatoria, máximo 1000 caracteres; solo admite rutas internas que inicien con `/` (sin `//`) o URLs absolutas `http`/`https`.
- `ImageAlt`: opcional (máximo 240 caracteres); si se omite, adopta el valor de `Name`.
- `ImagePosition`: opcional (máximo 40 caracteres); valor por defecto `center center`.
- `GalleryImages`: lista opcional de 1 hasta 8 imágenes (`MaxGalleryImages = 8`), almacenada en `GalleryImagesJson` (`jsonb`). Si se suministra, la primera imagen sincroniza automáticamente `ImageUrl`, `ImageAlt` e `ImagePosition`.
- `DisplayOrder`: entero no negativo (`>= 0`).
