# Protección de Donaciones con Cloudflare Turnstile, WAF y QR Firmado

Este documento describe la arquitectura de mitigación contra scraping e indexación implementada para la ruta pública `/donaciones` y proporciona el procedimiento operativo completo para configurar Cloudflare, Nginx y el backend en producción.

> [!NOTE]
> **Alcance de seguridad:** Estos controles bloquean scrapers automatizados, bots e indexación en motores de búsqueda y evitan descargas directas del archivo QR sin verificación. No ocultan el nombre del titular cuando una persona real escanea un QR de cuenta personal (por ejemplo, Deuna! / Banco Pichincha), dado que la aplicación bancaria muestra el titular antes de confirmar el pago. La mitigación definitiva es migrar a cuenta jurídica con RUC institucional apenas esté disponible.

---

## 1. Arquitectura de Defensa en Profundidad

```mermaid
sequenceDiagram
    autonumber
    actor Visitante
    participant CF as Cloudflare Edge (WAF / Bot Fight)
    participant NG as Nginx Reverse Proxy
    participant API as ChurchPlatform.Api (.NET 10)
    participant TS as Cloudflare Turnstile siteverify

    Visitante->>CF: GET /donaciones
    CF->>NG: Reenvía tráfico filtrado (CF-Connecting-IP)
    NG-->>Visitante: index.html + X-Robots-Tag: noindex, nofollow + CSP (challenges.cloudflare.com)

    Visitante->>API: GET /api/public/donations
    API-->>Visitante: funds + faqs + requiresVerification: true + channels: [] + turnstileSiteKey

    Visitante->>TS: Completa widget Turnstile (action: donations_reveal)
    TS-->>Visitante: turnstileToken (uso único)

    Visitante->>API: POST /api/public/donations/channels/reveal { turnstileToken }
    API->>TS: POST /turnstile/v0/siteverify (secret, token, remoteip)
    TS-->>API: { success: true, hostname, action }
    API-->>Visitante: channels[] con qrImageUrl firmada (HMAC-SHA256, TTL configurable) + Cache-Control: no-store, no-cache, must-revalidate, private

    Visitante->>API: GET /api/public/donations/channels/{id}/qr?exp=...&sig=...
    API-->>Visitante: image/webp (Cache-Control: private, max-age=300, must-revalidate + X-Robots-Tag: noindex, nofollow)
```

### Capas implementadas

| Capa | Ubicación | Control aplicado |
| :--- | :--- | :--- |
| Navegador / SEO | [donations.page.ts](../../frontend/src/app/features/donations/pages/donations.page.ts) | `<meta name="robots" content="noindex, nofollow">` dinámico al entrar en `/donaciones`. |
| Borde CDN / WAF | Cloudflare Dashboard | Bot Fight Mode, Rate Limiting sobre `/api/public/donations*` y Transform Rule `X-Robots-Tag: noindex, nofollow`. |
| Reverse Proxy | [nginx-church_platform.conf](../../deploy/lightsail/nginx-church_platform.conf) | `location ^~ /images/uploads/donations/ { return 404; }`, `location ^~ /images/uploads/.tmp/ { return 404; }`, `location ~ ^/donaciones/?$` con `X-Robots-Tag: noindex, nofollow` y CSP estricta (`base-uri`, `form-action`, `object-src 'none'`, `https://challenges.cloudflare.com`). |
| API `.NET 10` | [PublicDonationsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Donations/PublicDonationsController.cs) | `GET /api/public/donations` oculta `channels` cuando Turnstile está activo; `POST /channels/reveal` valida Turnstile (coincidencia estricta de `action` y `hostname`) con Rate Limiting `public-donations-reveal` (`12 req / 5 min`); `GET /channels/{id}/qr` usa `public-donations-qr` (`60 req / 5 min`). |
| Firma de QR | [DonationQrTokenService.cs](../../backend/src/ChurchPlatform.Infrastructure/Security/DonationQrTokenService.cs) | URLs efímeras firmadas con HMAC-SHA256 y comparación en tiempo constante (`FixedTimeEquals`), con vigencia acotada (`10 min` por defecto). |

---

## 2. Configuración Paso a Paso en Cloudflare Dashboard

Todos los pasos siguientes se realizan en `https://dash.cloudflare.com` seleccionando la zona del dominio (`ibss-ec.com`).

### Paso 1: Crear el widget de Cloudflare Turnstile

1. En el menú lateral izquierdo de la cuenta (nivel cuenta, antes de entrar a la zona o desde el menú principal), abrir **Turnstile**.
2. Hacer clic en **Add widget** (Añadir widget).
3. Completar el formulario:
   - **Widget name:** `IBSS Donaciones Produccion`
   - **Hostname Management > Add Hostnames:** agregar `ibss-ec.com` y `www.ibss-ec.com` (asegurando que la Redirect Rule de Cloudflare `www -> ibss-ec.com` permanezca activa para que `ExpectedHostname: "ibss-ec.com"` siempre coincida).
   - **Widget Mode:** seleccionar **Managed** (recomendado; muestra desafío interactivo solo cuando detecta tráfico sospechoso).
   - **Pre-clearance:** `No`.
4. Hacer clic en **Create**.
5. Copiar ambos valores generados:
   - **Site Key** (pública).
   - **Secret Key** (privada; nunca versionar en Git ni compartir en el frontend).

### Paso 2: Activar Bot Fight Mode

1. Entrar en la zona `ibss-ec.com`.
2. Ir a **Security > Bots**.
3. Activar **Bot Fight Mode** (disponible en el plan Free).

### Paso 3: Crear regla de Rate Limiting en WAF

1. Ir a **Security > WAF > Rate limiting rules**.
2. Hacer clic en **Create rule**:
   - **Rule name:** `Limit public donations endpoints`
   - **When incoming requests match:**
     - Field: `URI Path` | Operator: `starts with` | Value: `/api/public/donations`
   - **Characteristics:** `IP`
   - **Rate:** `15` requests per `1 minute` (plan Free permite ventana fija de 10 segundos; si es plan Free, usar `5` requests per `10 seconds`).
   - **Action:** `Block` (o `Managed Challenge` si el plan lo permite) durante `10 seconds` / `1 minute`.
3. Guardar y desplegar (**Deploy**).

### Paso 4: Añadir cabecera `X-Robots-Tag: noindex, nofollow` (Response Header Transform Rule)

1. Ir a **Rules > Overview** y hacer clic en **+ Create rule** > **Response Header Transform Rule**.
2. Configurar la regla:
   - **Rule name:** `Noindex donations page and API`
   - **When incoming requests match:** seleccionar **Custom filter expression** (o **Edit expression**) y pegar:
     ```text
     (http.request.uri.path eq "/donaciones") or (starts_with(http.request.uri.path, "/api/public/donations"))
     ```
   - **Then:** `Set static` -> Header name: `X-Robots-Tag` -> Value: `noindex, nofollow`.
3. Hacer clic en **Deploy**.

### Paso 5: Verificar modo SSL/TLS y Proxy DNS

1. En **DNS > Records**, confirmar que los registros `A` de `ibss-ec.com` y `www` tengan la nube naranja (**Proxied**) activada.
2. En **SSL/TLS > Overview**, confirmar modo **Full (strict)** (el servidor usa certificado Origin CA en `/etc/ssl/church_platform/origin.crt`).

---

## 3. Configuración en el Servidor de Producción (Linux)

### 3.1 Nginx

La configuración canónica reside en [nginx-church_platform.conf](../../deploy/lightsail/nginx-church_platform.conf) y en el servidor en `/etc/nginx/sites-available/church_platform`. Debe incluir:

1. Bloqueo de descarga directa de QRs y temporales antes de `location ^~ /images/uploads/`:
   ```nginx
   location ^~ /images/uploads/donations/ {
       return 404;
   }

   location ^~ /images/uploads/.tmp/ {
       return 404;
   }
   ```
2. Cabecera `X-Robots-Tag: noindex, nofollow` en `location ~ ^/donaciones/?$`.
3. `base-uri 'self'; form-action 'self'; object-src 'none';` y `https://challenges.cloudflare.com` en `script-src`, `connect-src` y `frame-src` de `Content-Security-Policy`, más `blob:` en `img-src`.

Validación y recarga:

```bash
sudo nginx -t && sudo systemctl reload nginx
```

### 3.2 Activar llaves de Turnstile en `/etc/church_platform/appsettings.Production.json`

El archivo `/etc/church_platform/appsettings.Production.json` (permisos `640`, propietario `root:churchapp`) ya contiene la sección `CloudflareTurnstile` con una `QrSigningKey` aleatoria generada en el servidor. Para activarlo tras crear el widget en Cloudflare:

1. Crear respaldo:
   ```bash
   sudo cp -a /etc/church_platform/appsettings.Production.json "/etc/church_platform/appsettings.Production.json.bak.$(date +%Y%m%d_%H%M%S)"
   ```
2. Editar el archivo (`sudo nano /etc/church_platform/appsettings.Production.json`) y completar `SiteKey`, `SecretKey` y cambiar `Enabled` a `true`:
   ```json
   "CloudflareTurnstile": {
     "Enabled": true,
     "SiteKey": "<TU_SITE_KEY_DE_CLOUDFLARE>",
     "SecretKey": "<TU_SECRET_KEY_DE_CLOUDFLARE>",
     "ExpectedHostname": "ibss-ec.com",
     "QrSigningKey": "<MANTENER_CLAVE_ALEATORIA_EXISTENTE>",
     "QrTokenTtlMinutes": 10,
     "TimeoutSeconds": 8
   }
   ```
3. Mantener permisos seguros, reiniciar la API y eliminar el respaldo temporal `.bak` tras validar la salud del servicio:
   ```bash
   sudo chown root:churchapp /etc/church_platform/appsettings.Production.json
   sudo chmod 640 /etc/church_platform/appsettings.Production.json
   sudo systemctl restart church_platform_api
   sudo systemctl status church_platform_api --no-pager
   sudo rm -f /etc/church_platform/appsettings.Production.json.bak.*
   ```

---

## 4. Verificación Post-Despliegue

Ejecutar las siguientes comprobaciones tras desplegar el código y activar `CloudflareTurnstile:Enabled = true`:

```bash
# 1. Salud del backend
curl -fsS http://127.0.0.1:5000/health

# 2. Confirmar que /donaciones responde noindex y CSP con challenges.cloudflare.com
curl -sI https://ibss-ec.com/donaciones | grep -iE "x-robots-tag|content-security-policy"

# 3. Confirmar que GET /api/public/donations oculta canales y exige verificación
curl -fsS https://ibss-ec.com/api/public/donations

# 4. Confirmar que el acceso directo al directorio de QRs devuelve 404
curl -sI https://ibss-ec.com/images/uploads/donations/cualquier-qr.webp | head -n 1

# 5. Confirmar que un reveal sin token válido devuelve 400 ProblemDetails
curl -s -X POST https://ibss-ec.com/api/public/donations/channels/reveal \
  -H "Content-Type: application/json" \
  -d '{"turnstileToken":"invalid"}'
```

Resultados esperados:
- `GET /api/public/donations`: `requiresVerification: true`, `channels: []` y `turnstileSiteKey` poblado.
- `GET /images/uploads/donations/...`: `HTTP/2 404`.
- `POST /api/public/donations/channels/reveal` con token inválido: `400 Bad Request` (`Donations.TurnstileVerificationFailed`).

---

## 5. Operación de Cuenta Temporal Solo-QR y Migración a Cuenta Jurídica con RUC

### 5.1 Alta de cuenta temporal (Deuna! / Banco Pichincha) en `/donations`

- **Tipo de canal:** `Billetera Digital / QR`
- **Título visible:** `Banco Pichincha — Deuna!`
- **Banco o entidad:** `Banco Pichincha`
- **Tipo de cuenta:** `Billetera Digital`
- **Moneda:** `USD`
- **Número de cuenta / Titular / RUC:** dejar vacíos.
- **Código QR:** subir la imagen del QR de Deuna! (se convierte automáticamente a WebP).
- **Instrucciones:** *"Cuenta temporal autorizada por la tesorería de la iglesia. Si tienes dudas antes de transferir, confírmalo con tesorería o en recepción."*

### 5.2 Runbook de transición cuando la iglesia obtenga cuenta jurídica con RUC

Cuando la iglesia cuente con RUC institucional y cuenta bancaria jurídica (o Deuna Negocios a nombre de la iglesia), seguir este procedimiento ordenado:

1. **Panel administrativo (`/donations`):**
   - Crear el nuevo canal con los datos jurídicos oficiales (razón social, RUC, número de cuenta institucional y QR corporativo).
   - Marcar el nuevo canal como **Cuenta principal** y **Visible en `/donaciones`**.
   - Desactivar y eliminar el canal temporal de persona natural.
   - *(Opcional en el servidor)* Eliminar el archivo WebP antiguo del QR personal en `/var/lib/church_platform/uploads/donations/`.
2. **Decidir si mantener o desactivar la compuerta Turnstile (recomendado según preferencia):**
   - **Opción recomendada (mantener protección contra bots):** dejar `CloudflareTurnstile:Enabled = true`, Bot Fight Mode y Rate Limiting activos. El código y Nginx no requieren cambios.
   - **Opción abierta (mostrar cuenta jurídica directamente sin clic de verificación):**
     1. En `/etc/church_platform/appsettings.Production.json`, cambiar `"CloudflareTurnstile": { "Enabled": false }`.
     2. Reiniciar la API: `sudo systemctl restart church_platform_api`.
     3. Al desactivar Turnstile, `GET /api/public/donations` devuelve `requiresVerification: false` y entrega `channels[]` directamente, y `/donaciones` oculta automáticamente el widget de Turnstile.
     4. *(Nota sobre QR local)*: incluso con `CloudflareTurnstile:Enabled = false`, el backend sigue firmando las URLs locales de QR (`/api/public/donations/channels/{id}/qr?...`), por lo que el bloqueo `location ^~ /images/uploads/donations/ { return 404; }` de Nginx no rompe la visualización del QR. Solo debes quitar ese bloqueo si decides servir los QRs como archivos estáticos sin pasar por la API.
3. **Si deseas que `/donaciones` vuelva a ser indexable en Google con la cuenta jurídica:**
   - En Cloudflare Dashboard (**Rules > Overview**): pausar o eliminar la `Response Header Transform Rule` (`Noindex donations page and API`).
   - En Nginx (`/etc/nginx/sites-available/church_platform` y [nginx-church_platform.conf](../../deploy/lightsail/nginx-church_platform.conf)): eliminar `add_header X-Robots-Tag "noindex, nofollow" always;` del bloque `location ~ ^/donaciones/?$` (o eliminar ese bloque para que use `location /`).
   - En backend ([PublicDonationsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Donations/PublicDonationsController.cs)) y frontend ([donations.page.ts](../../frontend/src/app/features/donations/pages/donations.page.ts)): retirar `X-Robots-Tag: noindex, nofollow` y el `meta.updateTag({ name: 'robots', content: 'noindex, nofollow' })`.
   - Mantener siempre activos **Bot Fight Mode** y la regla **WAF Rate Limiting** sobre `/api/public/donations`.
