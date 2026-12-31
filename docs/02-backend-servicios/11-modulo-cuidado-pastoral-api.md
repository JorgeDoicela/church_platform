# Módulo de Cuidado Pastoral y Ayuda (API Pública y Administrativa)

Documenta el dominio `Pastoral` (schema PostgreSQL `pastoral`), los endpoints públicos de guías bíblicas y solicitudes confidenciales de oración/consejería, la notificación discreta por correo y la consola administrativa RBAC.

---

## 1. Endpoints Públicos (`/api/public/pastoral`)

Implementados en [PublicPastoralController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Pastoral/PublicPastoralController.cs):

| Método | Ruta | Protección / Caché | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/public/pastoral` | `OutputCache` (`public-pastoral`, 5 min) | Lista las guías bíblicas publicadas, los temas y tarjetas 3D de versículos activos (`scriptureTopics`), los videos devocionales activos (`videos`) y el estado de Turnstile (`requiresTurnstile`, `turnstileSiteKey`). | `200` |
| `GET` | `/api/public/pastoral/guides/{slug}` | `OutputCache` (`public-pastoral`, 5 min) | Devuelve el detalle completo de una guía publicada: contenido Markdown, versículos ancla, oración guiada, sermones relacionados, videos devocionales relacionados (`relatedVideos`) y bandera `isCrisisTopic`. | `200`, `404` |
| `POST` | `/api/public/pastoral/requests` | `RateLimiting` (`public-pastoral-requests`: 5 req / 15 min) + Cloudflare Turnstile (`action: "pastoral_care_request"`) | Registra una solicitud confidencial (`PrayerRequest`, `PastoralCounseling`, `SalvationDecision`, `UrgentSupport`) y dispara una alerta discreta por correo a `contacto@ibss-ec.com` sin incluir el texto privado del mensaje. | `201`, `400`, `422`, `429` |

---

## 2. Endpoints Administrativos (`/api/ministries/{ministryId}/pastoral`)

Implementados en [PastoralCareController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Pastoral/PastoralCareController.cs) bajo aislamiento estricto del ministerio `pastoral`:

| Método | Ruta | Permiso RBAC requerido | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/guides` | `pastoral:guides:read` | Lista guías filtrables por categoría, estado y búsqueda. |
| `GET` | `/guides/{guideId}` | `pastoral:guides:read` | Obtiene una guía por ID. |
| `POST` | `/guides` | `pastoral:guides:manage` | Crea una nueva guía e invalida caché `public-pastoral`. |
| `PUT` | `/guides/{guideId}` | `pastoral:guides:manage` | Actualiza una guía existente e invalida caché `public-pastoral`. |
| `PATCH` | `/guides/{guideId}/status` | `pastoral:guides:manage` | Cambia estado (`Draft`, `Published`, `Archived`) e invalida caché. |
| `PUT` | `/guides/reorder` | `pastoral:guides:manage` | Reordena guías e invalida caché. |
| `DELETE` | `/guides/{guideId}` | `pastoral:guides:delete` | Elimina una guía e invalida caché. |
| `GET` | `/requests` | `pastoral:requests:read` | Lista solicitudes confidenciales con filtros por estado, tipo, urgencia y búsqueda (`Cache-Control: no-store`). |
| `GET` | `/requests/{requestId}` | `pastoral:requests:read` | Obtiene el detalle de una solicitud confidencial. |
| `PATCH` | `/requests/{requestId}` | `pastoral:requests:manage` | Actualiza estado pastoral (`Pending`, `InReview`, `Contacted`, `Prayed`, `Closed`), asignación y notas internas privadas. |
| `DELETE` | `/requests/{requestId}` | `pastoral:requests:delete` | Elimina una solicitud confidencial. |
| `GET` | `/scripture-topics` | `pastoral:guides:read` | Lista todos los temas de versículos con sus tarjetas 3D. |
| `POST` / `PUT` / `DELETE` | `/scripture-topics[/{topicId}]` | `pastoral:guides:manage` / `delete` | CRUD de temas de versículos por situación (invalida `public-pastoral`). |
| `POST` / `PUT` / `DELETE` | `/scripture-topics/{topicId}/cards[/{cardId}]` | `pastoral:guides:manage` / `delete` | CRUD de tarjetas 3D (versículo, reflexión *Para hoy* y *Oración breve*). |
| `GET` | `/videos` | `pastoral:guides:read` | Lista videos devocionales y de ayuda. |
| `POST` | `/videos/resolve-url` | `pastoral:guides:manage` | Analiza una URL (YouTube, Shorts, TikTok, Instagram, Facebook, Vimeo) y sugiere plataforma, formato vertical/horizontal, título y miniatura. |
| `POST` / `PUT` / `DELETE` | `/videos[/{videoId}]` | `pastoral:guides:manage` / `delete` | CRUD de videos devocionales (invalida `public-pastoral`). |
| `POST` | `/videos/{videoId}/thumbnail` | `pastoral:guides:manage` | Sube y convierte a WebP la portada de un video devocional (`PublicWebpImageStorageService`, categoría `pastoral`). |

---

## 3. Modelo de Datos y Semilla Inicial

- **Schema:** `pastoral` con 5 tablas (`pastoral.care_guides`, `pastoral.care_requests`, `pastoral.scripture_topics`, `pastoral.scripture_cards`, `pastoral.care_videos`), versionado en las migraciones `AddPastoralCareModule` y `AddPastoralDynamicScripturesAndVideos`.
- **RBAC:** `Communications Leader` cuenta con `pastoral:guides:read|manage|delete` para gestionar contenido público de `/ayuda` (guías, tarjetas 3D y videos), mientras `pastoral:requests:*` permanece estrictamente restringido a `Pastoral Care Leader` y `Pastoral Counselor` en el ministerio `pastoral`.
- **Semilla idempotente (`DbInitializer.cs`):** siembra el ministerio `pastoral`, los roles, 4 guías iniciales y los 8 temas con 32 tarjetas 3D de versículos iniciales (`PastoralScripturesSeedData`).
- **Notificación discreta:** `ResendEmailSender` / `SmtpEmailSender` envían el aviso a `Email:PastoralNotificationAddress` (por defecto `Email:FromAddress` = `contacto@ibss-ec.com`) usando `PastoralCareNotificationEmailTemplate`, indicando únicamente tipo, prioridad, tema y fecha/hora.
