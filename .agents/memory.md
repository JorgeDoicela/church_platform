# Memoria Técnica del Proyecto — Church Platform

Decisiones arquitectónicas críticas y restricciones técnicas permanentes para prevenir regresiones entre sesiones.

## 1. Protección de `/donaciones` (Cloudflare Turnstile + QR Firmado)
- **Flujo público:** `GET /api/public/donations` devuelve `channels: []` y `requiresVerification: true` cuando `CloudflareTurnstile:Enabled = true`. Los canales y QR solo se entregan tras validar Turnstile (`action: "donations_reveal"`, `ExpectedHostname: "ibss-ec.com"`) en `POST /api/public/donations/channels/reveal`.
- **QR efímero firmado:** Todos los QR locales se sirven únicamente vía `GET /api/public/donations/channels/{channelId}/qr?exp=...&sig=...` (HMAC-SHA256 con `QrSigningKey`, TTL configurable en `QrTokenTtlMinutes`, `Cache-Control: private, max-age=300, must-revalidate`).
- **Nginx en producción:** `/etc/nginx/sites-available/church_platform` (plantilla en `deploy/lightsail/nginx-church_platform.conf`) bloquea `location ^~ /images/uploads/donations/` y `location ^~ /images/uploads/.tmp/` con `404`, aplica `X-Robots-Tag: noindex, nofollow` en `location ~ ^/donaciones/?$`, e incluye `https://challenges.cloudflare.com` (`script-src`, `connect-src`, `frame-src`) y `blob:` (`img-src`) en `Content-Security-Policy`.
- **Previsualización admin (`/donations`):** Como Nginx bloquea `/images/uploads/donations/`, el panel admin usa `qrPreviewUrl` firmada (30 min) para canales existentes y `URL.createObjectURL` para archivos recién seleccionados.
- **Migración futura a cuenta jurídica con RUC:** Seguir el runbook completo en `docs/05-despliegue-y-operaciones/03-proteccion-cloudflare-donaciones.md`.

## 2. Gotchas Críticos de .NET 10 y Despliegue
- **Validación en `record` posicionales (.NET 10 MVC):** Usar `[Required, MaxLength(...)]` directamente sobre los parámetros del constructor primario, nunca `[property: ...]`, o ASP.NET Core lanzará `InvalidOperationException` (`ThrowIfRecordTypeHasValidationOnProperties`) en tiempo de ejecución.
- **IP real detrás de Cloudflare:** `ResolveClientIp` valida `CF-Connecting-IP` con `IPAddress.TryParse` antes de usarlo en `RateLimiter` o Turnstile `siteverify`.
- **Sincronización manual en VPS:** El workflow `deploy-lightsail.yml` no sobrescribe `/etc/nginx/sites-available/church_platform` ni `/etc/church_platform/appsettings.Production.json` (`root:churchapp`, `chmod 640`). Cualquier cambio en `deploy/lightsail/nginx-church_platform.conf` debe aplicarse también en el servidor y validarse con `nginx -t`.
- **Política de respaldo en VPS:** No dejar archivos `.bak` en `/etc/nginx/sites-available/` ni en `/etc/church_platform/` tras finalizar cambios validados.

## 3. Correo Institucional y Transaccional (`ibss-ec.com`)
- **Envío (Resend `us-east-1`):** `ResendEmailSender` envía por HTTP API (`POST https://api.resend.com/emails`, `FromAddress: contacto@ibss-ec.com`, `ReplyToAddress: contacto@ibss-ec.com`) usando los registros delegados `send`, `rsend` y `resend._domainkey`. `SmtpEmailSender` queda como fallback (`Email:Provider = Auto|Resend|Smtp`).
- **Recepción (Cloudflare Email Routing):** Controla el `MX` raíz de `ibss-ec.com` (`contacto@ibss-ec.com` -> Gmail institucional). Nunca activar **Receiving** en Resend sobre el dominio raíz para evitar colisión de registros `MX`. Runbook completo en `docs/05-despliegue-y-operaciones/04-correo-institucional-cloudflare-resend.md`.
