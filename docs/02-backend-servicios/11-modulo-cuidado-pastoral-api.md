# Módulo de Cuidado Pastoral y Ayuda (API Pública y Administrativa)

Documenta el dominio `Pastoral` (schema PostgreSQL `pastoral`), los endpoints públicos de guías bíblicas y solicitudes confidenciales de oración/consejería, la notificación discreta por correo y la consola administrativa RBAC.

---

## 1. Endpoints Públicos (`/api/public/pastoral`)

Implementados en [PublicPastoralController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Pastoral/PublicPastoralController.cs):

| Método | Ruta | Protección / Caché | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/public/pastoral` | `OutputCache` (`public-pastoral`, 5 min) | Lista las guías bíblicas publicadas y expone si Turnstile está activo (`requiresTurnstile`, `turnstileSiteKey`). | `200` |
| `GET` | `/api/public/pastoral/guides/{slug}` | `OutputCache` (`public-pastoral`, 5 min) | Devuelve el detalle completo de una guía publicada: contenido Markdown, versículos ancla, oración guiada, sermones relacionados y bandera `isCrisisTopic`. | `200`, `404` |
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

---

## 3. Modelo de Datos y Semilla Inicial

- **Schema:** `pastoral` con 2 tablas (`pastoral.care_guides` y `pastoral.care_requests`), versionado en la migración `AddPastoralCareModule`.
- **Privacidad:** `pastoral.care_requests` no almacena direcciones IP. Las solicitudes marcadas como anónimas limpian automáticamente el nombre y el contacto. Las solicitudes de tipo `UrgentSupport` se elevan automáticamente a urgencia `High`.
- **Semilla idempotente (`DbInitializer.cs`):** siembra el ministerio `pastoral` (`Cuidado Pastoral`), los roles `Pastoral Care Leader` y `Pastoral Counselor`, y 4 guías iniciales editables (`como-ser-salvo`, `cuando-atraviesas-depresion`, `paz-en-medio-de-la-ansiedad`, `consuelo-en-el-duelo`).
- **Notificación discreta:** `ResendEmailSender` / `SmtpEmailSender` envían el aviso a `Email:PastoralNotificationAddress` (por defecto `Email:FromAddress` = `contacto@ibss-ec.com`) usando `PastoralCareNotificationEmailTemplate`, indicando únicamente tipo, prioridad, tema y fecha/hora.
