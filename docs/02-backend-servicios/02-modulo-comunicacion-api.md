# Especificación API: Módulo Communications

Todos los errores retornan el estándar **RFC 7807 (`application/problem+json`)** con `status`, `title`, `detail`, `instance` y `traceId`.

> [!NOTE]
> Los endpoints de autenticación (`/api/auth/login`, `/api/auth/me` y `/api/auth/passkeys/*`) se encuentran especificados en [Seguridad y RBAC](01-seguridad-y-rbac.md).

> [!NOTE]
> El procesamiento pesado de video/audio y descarga de medios externos se ejecuta fuera del servidor con herramientas locales del equipo. El servidor mantiene únicamente proyectos, tablero de coordinación y conversión de portadas públicas a WebP (`<= 10 MiB`).

---

## 1. Endpoints de Communications (`/api/ministries/{ministryId}/communications`)

### 1.1 Proyectos (`ProjectsController`)

Implementados en [ProjectsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Communications/ProjectsController.cs):

| Método | Ruta | Permiso requerido | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `.../projects?includeArchived=false` | `communications:projects:read` | Lista proyectos de coordinación del ministerio. | `200`, `401`, `403` |
| `POST` | `.../projects` | `communications:projects:manage` | Crea un proyecto/carpeta para organizar tareas del ministerio. | `201`, `400`, `401`, `403` |
| `POST` | `.../projects/{projectId}/archive` | `communications:projects:manage` | Archiva un proyecto existente. | `204`, `404`, `401`, `403` |

### 1.2 Tablero de Coordinación (`TasksController`)

Implementados en [TasksController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Communications/TasksController.cs):

| Método | Ruta | Permiso requerido | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `.../tasks?projectId=` | `communications:tasks:read` | Lista tareas ordenadas por prioridad (`Low`, `Medium`, `High`, `Urgent`) y fecha límite. | `200`, `401`, `403` |
| `POST` | `.../tasks` | `communications:tasks:manage` | Crea una tarea en estado inicial `Backlog`. | `201`, `400`, `401`, `403` |
| `PATCH` | `.../tasks/{taskId}/status` | `communications:tasks:manage` | Cambia el estado (`Backlog`, `InProgress`, `InReview`, `Done`). | `200`, `404`, `401`, `403` |

---

## 2. Frases Bíblicas Destacadas (`FeaturedQuotes`)

Administran la frase o cita bíblica animada que se muestra en la portada pública (`/`).

### 2.1 Endpoint Público (`PublicFeaturedQuoteController`)

Implementado en [PublicFeaturedQuoteController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Communications/PublicFeaturedQuoteController.cs):

| Método | Ruta | Protección / Caché | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/public/featured-quote` | Anónimo · `OutputCache` (`public-featured-quote`, `VaryByHeader("Origin")`) | Devuelve la frase destacada activa vigente para la portada pública (o `null` si no existe ninguna activa). | `200` |

### 2.2 Endpoints Administrativos (`FeaturedQuotesController`)

Implementados en [FeaturedQuotesController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Communications/FeaturedQuotesController.cs) bajo `/api/ministries/{ministryId}/featured-quotes`. Toda mutación invalida automáticamente la etiqueta `public-featured-quote` de `IOutputCacheStore`:

| Método | Ruta | Permiso requerido | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `.../featured-quotes` | `communications:projects:read` | Lista todas las frases destacadas del ministerio. | `200`, `401`, `403` |
| `GET` | `.../featured-quotes/{quoteId}` | `communications:projects:read` | Obtiene el detalle de una frase destacada por ID. | `200`, `404`, `401`, `403` |
| `POST` | `.../featured-quotes` | `communications:projects:manage` | Crea una nueva frase destacada (opcionalmente activándola de inmediato). | `201`, `400`, `401`, `403`, `422` |
| `PUT` | `.../featured-quotes/{quoteId}` | `communications:projects:manage` | Actualiza titular, texto de la cita, atribución y estado activo. | `200`, `400`, `404`, `401`, `403`, `422` |
| `POST` | `.../featured-quotes/{quoteId}/activate` | `communications:projects:manage` | Marca la frase seleccionada como activa en portada (desactivando las anteriores del ministerio). | `200`, `404`, `401`, `403` |
| `DELETE` | `.../featured-quotes/{quoteId}` | `communications:projects:manage` | Elimina definitivamente una frase destacada. | `204`, `404`, `401`, `403` |
