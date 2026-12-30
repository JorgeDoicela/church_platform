# Módulo Donaciones (API Pública y Administrativa)

El módulo `Donations` gestiona los canales oficiales de transferencia bancaria y códigos QR, los fondos o destinos de ofrenda y las preguntas frecuentes de transparencia desde PostgreSQL (schema `donations`, tablas `donation_channels`, `donation_funds` y `donation_faqs`), aislado bajo el ministerio `treasury` (Tesorería).

## 1. Endpoints Públicos (`/api/public/donations`)

Implementados en [PublicDonationsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Donations/PublicDonationsController.cs). Todas las respuestas públicas del módulo incluyen la cabecera `X-Robots-Tag: noindex, nofollow`.

| Método | Ruta | Acceso / Políticas | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/public/donations` | Anónimo · `OutputCache` (`5 min`, tag `public-donations`, `VaryByHeader("Origin")`) | Devuelve `PublicDonationsOverviewDto` con `funds`, `faqs`, `hasChannels`, `requiresVerification` y `turnstileSiteKey`. Cuando `CloudflareTurnstile:Enabled = true` y existen canales activos, `channels` se devuelve vacío (`[]`) para evitar exposición pasiva en el `GET` inicial. | `200` |
| `POST` | `/api/public/donations/channels/reveal` | Anónimo · `RateLimiting` (`public-donations-reveal`: `12 req / 5 min` por IP) · `Cache-Control: no-store, no-cache, must-revalidate, private` | Recibe `{ "turnstileToken": "..." }`, valida el token contra Cloudflare Turnstile (`siteverify`, coincidencia estricta de acción `donations_reveal`, IP del cliente validada con `IPAddress.TryParse` vía `CF-Connecting-IP` y hostname configurado) y devuelve `RevealedDonationChannelsDto` con URLs de QR firmadas temporalmente. | `200`, `400`, `429` |
| `GET` | `/api/public/donations/channels/{channelId}/qr` | Anónimo · `RateLimiting` (`public-donations-qr`: `60 req / 5 min` por IP) · `Cache-Control: private, max-age=300, must-revalidate` | Recibe `exp` (timestamp Unix) y `sig` (firma HMAC-SHA256). Valida expiración y firma en tiempo constante (`FixedTimeEquals`) mediante [DonationQrTokenService.cs](../../backend/src/ChurchPlatform.Infrastructure/Security/DonationQrTokenService.cs) y sirve el archivo WebP físico validado contra path traversal. | `200`, `403`, `404`, `429` |

## 2. Reglas de Dominio (`DonationChannel`)

Definidas en [DonationChannel.cs](../../backend/src/ChurchPlatform.Domain/Donations/DonationChannel.cs):

- `CurrencyCode`: código ISO de 3 letras (por defecto `USD`).
- Para canales `BankTransfer` y `DigitalWallet`:
  - `BankName` es obligatorio.
  - Se exige al menos uno de `AccountNumber` o `QrImageUrl` (error `Donations.AccountOrQrRequired` si ambos están vacíos), permitiendo publicar canales en modo **solo QR** sin exponer número de cuenta ni celular.
  - `AccountHolderName` y `AccountHolderDocument` son opcionales para permitir cuentas temporales sin publicar datos personales del titular en texto plano.
- Para canales `ExternalLink`: `ExternalUrl` (`http`/`https`) es obligatoria.
- `PublicVisibility` ([DonationChannelVisibility.cs](../../backend/src/ChurchPlatform.Domain/Donations/DonationChannelVisibility.cs)): value object persistido en `donations.donation_channels` (`show_channel_type`, `show_primary_badge`, `show_bank_name`, `show_account_type`, `show_currency`, todos `false` por defecto) que permite al administrador elegir qué metadatos complementarios se muestran en `/donaciones`.

## 3. Endpoints Administrativos (`/api/ministries/{ministryId}/donations`)

Implementados en [DonationsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Donations/DonationsController.cs) y orquestados por [DonationService.cs](../../backend/src/ChurchPlatform.Application/Donations/Services/DonationService.cs):

| Recurso | Rutas | Permisos RBAC | Descripción |
| :--- | :--- | :--- | :--- |
| Canales y QR | `GET /channels`, `GET /channels/{id}`, `POST /channels`, `PUT /channels/{id}`, `POST /channels/{id}/activate`, `POST /channels/{id}/deactivate`, `PUT /channels/reorder`, `DELETE /channels/{id}`, `POST /channels/qr-image` | `donations:catalog:read`, `donations:catalog:manage`, `donations:catalog:delete` | CRUD completo de canales oficiales, marcado de cuenta principal y carga de imagen QR convertida a WebP (`<= 5 MB`, categoría `donations`). `DonationChannelDto` incluye `QrImageUrl` (ruta persistida) y `QrPreviewUrl` (URL firmada temporal de 30 min para previsualización en consola cuando Nginx bloquea `/images/uploads/donations/`). |
| Fondos | `GET /funds`, `GET /funds/{id}`, `POST /funds`, `PUT /funds/{id}`, `POST /funds/{id}/activate`, `POST /funds/{id}/deactivate`, `PUT /funds/reorder`, `DELETE /funds/{id}` | `donations:catalog:read`, `donations:catalog:manage`, `donations:catalog:delete` | CRUD y ordenamiento de destinos de ofrenda con slug único y concepto sugerido de transferencia. |
| FAQs | `GET /faqs`, `GET /faqs/{id}`, `POST /faqs`, `PUT /faqs/{id}`, `POST /faqs/{id}/activate`, `POST /faqs/{id}/deactivate`, `PUT /faqs/reorder`, `DELETE /faqs/{id}` | `donations:catalog:read`, `donations:catalog:manage`, `donations:catalog:delete` | CRUD y ordenamiento de preguntas frecuentes sobre transparencia y certificados. |

## 4. Aislamiento RBAC (`treasury`)

Sembrado de forma idempotente en [DbInitializer.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/DbInitializer.cs):

- **Ministerio:** `treasury` (*Tesorería*).
- **Roles del sistema:** `Treasury Leader` (`read`, `manage`, `delete`) y `Treasury Viewer` (`read`).
- **Seeding idempotente de destinos:** cuando `donations.donation_funds` está vacía, `DbInitializer.cs` crea automáticamente los 3 destinos base activos (`Diezmos y Ofrendas Generales`, `Misiones y Evangelismo` y `Acción Social y Diaconía`).
- Los roles de `Communications` no tienen acceso al módulo `Donations`.
