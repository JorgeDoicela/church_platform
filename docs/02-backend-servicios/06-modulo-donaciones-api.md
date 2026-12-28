# Módulo Donaciones (API Pública y Administrativa)

El módulo `Donations` gestiona los canales oficiales de transferencia bancaria y códigos QR, los fondos o destinos de ofrenda y las preguntas frecuentes de transparencia desde PostgreSQL (schema `donations`, tablas `donation_channels`, `donation_funds` y `donation_faqs`), aislado bajo el ministerio `treasury` (Tesorería).

## 1. Endpoints Públicos (`/api/public/donations`)

Implementados en [PublicDonationsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Donations/PublicDonationsController.cs):

| Método | Ruta | Acceso | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/public/donations` | Anónimo · `OutputCache` (`5 min`, tag `public-donations`, `VaryByHeader("Origin")`) | Devuelve `PublicDonationsOverviewDto` con canales activos, fondos activos y FAQs activas ordenados. Invalidado automáticamente en toda mutación de `DonationsController`. | `200` |

## 2. Endpoints Administrativos (`/api/ministries/{ministryId}/donations`)

Implementados en [DonationsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Donations/DonationsController.cs) y orquestados por [DonationService.cs](../../backend/src/ChurchPlatform.Application/Donations/Services/DonationService.cs):

| Recurso | Rutas | Permisos RBAC | Descripción |
| :--- | :--- | :--- | :--- |
| Canales y QR | `GET /channels`, `GET /channels/{id}`, `POST /channels`, `PUT /channels/{id}`, `POST /channels/{id}/activate`, `POST /channels/{id}/deactivate`, `PUT /channels/reorder`, `DELETE /channels/{id}`, `POST /channels/qr-image` | `donations:catalog:read`, `donations:catalog:manage`, `donations:catalog:delete` | CRUD completo de canales oficiales, marcado de cuenta principal y carga de imagen QR convertida a WebP (`<= 5 MB`, categoría `donations`). |
| Fondos | `GET /funds`, `GET /funds/{id}`, `POST /funds`, `PUT /funds/{id}`, `POST /funds/{id}/activate`, `POST /funds/{id}/deactivate`, `PUT /funds/reorder`, `DELETE /funds/{id}` | `donations:catalog:read`, `donations:catalog:manage`, `donations:catalog:delete` | CRUD y ordenamiento de destinos de ofrenda con slug único y concepto sugerido de transferencia. |
| FAQs | `GET /faqs`, `GET /faqs/{id}`, `POST /faqs`, `PUT /faqs/{id}`, `POST /faqs/{id}/activate`, `POST /faqs/{id}/deactivate`, `PUT /faqs/reorder`, `DELETE /faqs/{id}` | `donations:catalog:read`, `donations:catalog:manage`, `donations:catalog:delete` | CRUD y ordenamiento de preguntas frecuentes sobre transparencia y certificados. |

## 3. Aislamiento RBAC (`treasury`)

Sembrado de forma idempotente en [DbInitializer.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/DbInitializer.cs):

- **Ministerio:** `treasury` (*Tesorería*).
- **Roles del sistema:** `Treasury Leader` (`read`, `manage`, `delete`) y `Treasury Viewer` (`read`).
- Los roles de `Communications` no tienen acceso al módulo `Donations`.
