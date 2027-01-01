# Entorno Local, Configuración, Pruebas y Despliegue

## 1. Infraestructura Local (100% Nativa, sin Docker)

El proyecto opera de forma nativa tanto en desarrollo local como en producción:

- **PostgreSQL 17:** servicio nativo local (puerto configurable en `ConnectionStrings:DefaultConnection`, por ejemplo `5432` o `5433`) con 10 schemas separados por dominio: `identity`, `communications`, `broadcasting`, `sermons`, `schedules`, `events`, `ministries`, `donations`, `assistant` y `pastoral`.
- **Almacenamiento público de imágenes WebP:** las portadas cargadas desde el panel administrativo se convierten con `cwebp` (paquete `webp`, `<= 10 MiB`, lectura por streaming acotada y directorio temporal `PublicMedia:RootPath/.tmp` en el mismo filesystem para movimiento atómico) y se almacenan de forma persistente en `PublicMedia:RootPath` (en local apunta a `frontend/public/images/uploads`; en producción a `/var/lib/church_platform/uploads`).
- **Frontend (Angular 21):** no almacena secretos; usa [environment.ts](../../frontend/src/environments/environment.ts) en desarrollo (`http://localhost:5000/api`) y [environment.prod.ts](../../frontend/src/environments/environment.prod.ts) en producción (`/api`).

## 2. Arquitectura de Configuración y Secretos (.NET 10 Nativo)

Toda la configuración del backend sigue el estándar nativo JSON de ASP.NET Core sin archivos `.env`:

- **Base versionada en Git:** [appsettings.json](../../backend/src/ChurchPlatform.Api/appsettings.json) es el único archivo `appsettings` del repositorio y define únicamente la estructura y valores por defecto no sensibles (`ConnectionStrings:DefaultConnection` y `Jwt:SecretKey` vacíos).
- **Desarrollo local:** los secretos y parámetros propios de la máquina se configuran mediante `dotnet user-secrets` (`--project backend/src/ChurchPlatform.Api`), almacenados en formato JSON fuera del repositorio y cargados automáticamente tanto en `dotnet run` como en `dotnet ef`.
- **Producción / Staging (AWS Lightsail):** [Program.cs](../../backend/src/ChurchPlatform.Api/Program.cs) carga `/etc/church_platform/appsettings.{EnvironmentName}.json` (ruta personalizable mediante `CHURCH_PLATFORM_CONFIG_FILE`, dueño `root:churchapp` con permisos `640`, fuera de `/opt/church_platform/backend` para no verse afectado por `rsync --delete`), usando como plantilla [appsettings.Production.example.json](../../deploy/lightsail/appsettings.Production.example.json). Se preserva la precedencia oficial de ASP.NET Core: `appsettings.json` < `user-secrets` / JSON externo < variables de entorno < argumentos CLI.
- **Validación *fail-fast*:** [DependencyInjection.cs](../../backend/src/ChurchPlatform.Infrastructure/DependencyInjection.cs) valida al iniciar que `ConnectionStrings:DefaultConnection` y `Jwt:SecretKey` (mínimo 32 caracteres y sin placeholders) estén configurados antes de levantar la API.

| Clave de configuración (`appsettings.json`) | Tipo | Valor por defecto | Obligatoria | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `ConnectionStrings:DefaultConnection` | `string` | — | Sí | Cadena de conexión Npgsql hacia PostgreSQL 17 (`Host`, `Port`, `Database`, `Username`, `Password`). |
| `Cors:AllowedOrigins` | `string[]` | `["http://localhost:4200"]` | No | Orígenes permitidos por la política CORS `FrontendPolicy`. |
| `Jwt:Issuer` | `string` | `ChurchPlatform.Api` | Sí | Emisor válido para tokens JWT. |
| `Jwt:Audience` | `string` | `ChurchPlatform.Web` | Sí | Audiencia válida para tokens JWT. |
| `Jwt:SecretKey` | `string` | — | Sí | Llave simétrica mínima de 32 caracteres para firma HMAC-SHA256. |
| `Jwt:AccessTokenMinutes` | `int` | `60` | No | Vigencia en minutos del Access Token. |
| `Email:Provider` | `string` | `Auto` | No | Proveedor de correo saliente: `Resend` (HTTP API recomendada en producción), `Smtp` (fallback) o `Auto` (elige `Resend` si `ResendApiKey` está configurada, de lo contrario `Smtp` si `SmtpHost` está configurado). |
| `Email:PublicAppBaseUrl` | `string` | `http://localhost:4200` | Sí (prod) | URL pública base usada para construir los enlaces de restablecimiento de contraseña. |
| `Email:TokenExpirationMinutes` | `int` | `30` | No | Vigencia en minutos de los tokens de restablecimiento de contraseña. |
| `Email:FromAddress` | `string` | `contacto@ibss-ec.com` | Sí (prod) | Dirección remitente unificada para correos transaccionales (debe pertenecer al dominio verificado en Resend). |
| `Email:FromName` | `string` | `Iglesia Bautista Soberano Señor` | No | Nombre visible del remitente. |
| `Email:ReplyToAddress` | `string` | `contacto@ibss-ec.com` | No | Dirección `Reply-To` opcional para respuestas de usuarios (enrutada vía Cloudflare Email Routing). |
| `Email:PastoralNotificationAddress` | `string` | `contacto@ibss-ec.com` (fallback a `FromAddress`) | No | Dirección destino para alertas discretas de nuevas solicitudes confidenciales de Cuidado Pastoral (`/ayuda#acompanamiento`), sin incluir el texto privado del mensaje. |
| `Email:ResendApiKey` | `string` | `""` | Sí (si `Resend`) | Clave de API de Resend (`Sending access` acotada a `ibss-ec.com`). |
| `Email:ResendBaseUrl` | `string` | `https://api.resend.com/` | No | URL base de la API HTTP de Resend. |
| `Email:TimeoutSeconds` | `int` | `15` | No | Timeout en segundos para envíos HTTP/SMTP (acotado entre `5` y `30`). |
| `Email:SmtpHost` | `string` | `""` | Sí (si `Smtp`) | Servidor SMTP para envío de correos cuando se usa el proveedor `Smtp`. |
| `Email:SmtpPort` | `int` | `587` | No | Puerto SMTP. |
| `Email:EnableSsl` | `bool` | `true` | No | Habilita STARTTLS/SSL en la conexión SMTP. |
| `Email:Username` | `string` | `""` | Sí (si `Smtp`) | Usuario de autenticación SMTP. |
| `Email:Password` | `string` | `""` | Sí (si `Smtp`) | Contraseña de autenticación SMTP. |
| `WebAuthn:RpId` | `string` | `localhost` | Sí | Dominio Relying Party de WebAuthn (en producción usar el dominio HTTPS, ej. `ibss-ec.com`). |
| `WebAuthn:RpName` | `string` | `Iglesia Bautista Soberano Señor` | No | Nombre legible mostrado en el prompt biométrico del navegador. |
| `WebAuthn:Origins` | `string[]` | `["http://localhost:4200"]` | Sí | Orígenes exactos permitidos para registro y login WebAuthn (en producción `https://...`). |
| `WebAuthn:TimestampDriftTolerance` | `int` | `300000` | No | Tolerancia de deriva temporal en milisegundos para verificaciones FIDO2. |
| `PublicMedia:RootPath` | `string` | `../../../frontend/public/images/uploads` | Sí | Carpeta raíz persistente donde se guardan las imágenes WebP públicas (en producción `/var/lib/church_platform/uploads`). |
| `PublicMedia:BaseUrlPath` | `string` | `/images/uploads` | Sí | Prefijo URL público con el que Nginx/Frontend sirve las imágenes subidas. |
| `PublicMedia:MaxUploadBytes` | `long` | `10485760` | No | Tamaño máximo de carga de imagen en bytes (10 MiB por defecto). |
| `PublicMedia:MaxWidthPx` | `int` | `1600` | No | Ancho máximo en píxeles al redimensionar y convertir a WebP (acotado internamente entre `320` y `3840`). |
| `PublicMedia:WebpQuality` | `int` | `82` | No | Calidad de compresión WebP (acotada entre 50 y 95 en servicio). |
| `PublicMedia:CwebpPath` | `string` | `cwebp` | Sí | Ruta o binario `cwebp` (paquete `webp`) para conversión de portadas públicas a WebP. |
| `Database:AutoMigrateOnStartup` | `bool` | `false` | No | Ejecuta `MigrateAsync()` al iniciar y habilita el bloque de seeding en entornos no `Development`. En `Development`, si es `false`, no corre `MigrateAsync()` pero sí corren los seeders. |
| `Database:SeedInitialCorpus` | `bool` | `true` | No | Ejecuta `DevelopmentCorpusSeeder.SeedAsync()` de forma idempotente para poblar sermones y transmisiones iniciales; en producción requiere `Database:AutoMigrateOnStartup = true` para ejecutarse. Puede establecerse en `false` cuando todo el contenido se gestione desde el panel admin. |
| `BootstrapAdmins` | `object[]` | `[]` | No | Lista de cuentas superadministradoras iniciales (`Email`, `Password`, `FullName`, `Username`). Reemplaza al formato legado `BootstrapAdmin`. |
| `BootstrapAdmin:Email` | `string` | — | No | Formato legado: correo del administrador inicial creado durante el bootstrap si no existe. |
| `BootstrapAdmin:Password` | `string` | — | No | Contraseña del administrador inicial; si está vacía no se crea cuenta bootstrap. |
| `YouTubeApi:ApiKey` | `string` | `""` | No | Clave de YouTube Data API v3 para polling automático de espectadores concurrentes durante transmisiones en estado `Live`. |
| `YouTubeApi:PollingIntervalSeconds` | `int` | `180` | No | Intervalo en segundos del worker `BroadcastMetricsSyncBackgroundService` (acotado entre `60` y `900`). |
| `BroadcastingAnalytics:DailySalt` | `string` | `""` | No | Sal secreta utilizada junto a la fecha UTC para derivar `session_hash` anónimo en telemetría web (sin almacenar IPs). |
| `AssistantProviders:ProviderOrder` | `string[]` | `["Groq", "Gemini", "Cloudflare", "DeepSeek"]` | No | Orden de prioridad y failover entre proveedores LLM del asistente virtual. Los proveedores sin credenciales válidas se omiten automáticamente. |
| `Groq:ApiKey` | `string` | `""` | No | Clave de API de Groq para el asistente virtual público (`POST /api/public/assistant/chat`). Se guarda en `dotnet user-secrets` en local y en `/etc/church_platform/appsettings.Production.json` en producción. |
| `Groq:BaseUrl` | `string` | `https://api.groq.com/openai/v1/` | No | URL base compatible con OpenAI para el endpoint `chat/completions` de Groq. |
| `Groq:Model` | `string` | `openai/gpt-oss-20b` | No | Modelo principal de Groq utilizado para generar respuestas del asistente virtual. |
| `Groq:FallbackModels` | `string[]` | `["openai/gpt-oss-120b", "qwen/qwen3.8-27b"]` | No | Lista ordenada de modelos de respaldo dentro de la misma organización Groq ante `429`, timeout o errores `5xx`. |
| `Groq:MaxCompletionTokens` | `int` | `600` | No | Límite máximo de tokens de salida por respuesta del asistente (acotado entre `64` y `2048`). |
| `Groq:Temperature` | `double` | `0.3` | No | Temperatura de generación (acotada entre `0.0` y `1.0`). |
| `Groq:TimeoutSeconds` | `int` | `15` | No | Timeout HTTP en segundos hacia Groq (acotado entre `5` y `45`). |
| `Gemini:ApiKey` | `string` | `""` | No | Clave de API de Google AI Studio (Gemini) para usar como respaldo o proveedor primario del asistente virtual. |
| `Gemini:BaseUrl` | `string` | `https://generativelanguage.googleapis.com/v1beta/openai/` | No | URL base OpenAI-compatible de la API de Gemini. |
| `Gemini:Model` | `string` | `gemini-3.5-flash-lite` | No | Modelo principal de Gemini para el asistente virtual. |
| `Gemini:FallbackModels` | `string[]` | `["gemini-3.1-flash-lite", "gemini-3.6-flash"]` | No | Modelos de respaldo dentro de Gemini ante `429`, timeout o errores `5xx`. |
| `Gemini:ReasoningEffort` | `string` | `minimal` | No | Nivel de razonamiento enviado al endpoint OpenAI-compatible de Gemini para mantener baja latencia. |
| `Gemini:MaxCompletionTokens` | `int` | `600` | No | Límite máximo de tokens de salida en Gemini (acotado entre `64` y `2048`). |
| `Gemini:Temperature` | `double` | `0.3` | No | Temperatura de generación en Gemini (acotada entre `0.0` y `1.0`). |
| `Gemini:TimeoutSeconds` | `int` | `15` | No | Timeout HTTP en segundos hacia Gemini (acotado entre `5` y `45`). |
| `CloudflareAi:AccountId` | `string` | `""` | No | ID de cuenta de Cloudflare para Workers AI (requerido junto a `ApiToken` para habilitar el proveedor). |
| `CloudflareAi:ApiToken` | `string` | `""` | No | Token de API de Cloudflare con permiso `Workers AI: Read`. |
| `CloudflareAi:BaseUrl` | `string` | `https://api.cloudflare.com/client/v4/` | No | URL base de la API de Cloudflare v4 (resuelve `accounts/{AccountId}/ai/v1/chat/completions`). |
| `CloudflareAi:Model` | `string` | `@cf/mistralai/mistral-small-3.1-24b-instruct` | No | Modelo principal de Cloudflare Workers AI. |
| `CloudflareAi:FallbackModels` | `string[]` | `["@cf/meta/llama-4-scout-17b-16e-instruct", "@cf/meta/llama-3.1-8b-instruct-fast"]` | No | Modelos de respaldo dentro de Cloudflare Workers AI. |
| `CloudflareAi:MaxCompletionTokens` | `int` | `600` | No | Límite máximo de tokens (`max_tokens`) en Cloudflare Workers AI (acotado entre `64` y `2048`). |
| `CloudflareAi:Temperature` | `double` | `0.3` | No | Temperatura de generación en Cloudflare Workers AI (acotada entre `0.0` y `1.0`). |
| `CloudflareAi:TimeoutSeconds` | `int` | `20` | No | Timeout HTTP en segundos hacia Cloudflare Workers AI (acotado entre `5` y `45`). |
| `DeepSeek:ApiKey` | `string` | `""` | No | Clave de API de DeepSeek para el asistente virtual. Si queda vacía, el proveedor se omite automáticamente. |
| `DeepSeek:BaseUrl` | `string` | `https://api.deepseek.com/` | No | URL base OpenAI-compatible de DeepSeek (`chat/completions`). |
| `DeepSeek:Model` | `string` | `deepseek-chat` | No | Modelo principal de DeepSeek para respuestas conversacionales rápidas. |
| `DeepSeek:FallbackModels` | `string[]` | `[]` | No | Modelos de respaldo opcionales dentro de DeepSeek. |
| `DeepSeek:MaxCompletionTokens` | `int` | `600` | No | Límite máximo de tokens (`max_tokens`) en DeepSeek (acotado entre `64` y `2048`). |
| `DeepSeek:Temperature` | `double` | `0.3` | No | Temperatura de generación en DeepSeek (acotada entre `0.0` y `1.0`). |
| `DeepSeek:TimeoutSeconds` | `int` | `20` | No | Timeout HTTP en segundos hacia DeepSeek (acotado entre `5` y `45`). |
| `CloudflareTurnstile:Enabled` | `bool` | `false` | No | Activa la compuerta Turnstile y firma HMAC de códigos QR en `/donaciones`, y la verificación Turnstile en el formulario confidencial `/ayuda#acompanamiento`. |
| `CloudflareTurnstile:SiteKey` | `string` | `""` | Sí (si `Enabled`) | Site Key pública del widget Cloudflare Turnstile entregada al frontend por `GET /api/public/donations`. |
| `CloudflareTurnstile:SecretKey` | `string` | `""` | Sí (si `Enabled`) | Secret Key privada usada por el backend contra `challenges.cloudflare.com/turnstile/v0/siteverify`. |
| `CloudflareTurnstile:ExpectedHostname` | `string` | `""` | No | Hostname esperado en la respuesta de `siteverify` (ej. `ibss-ec.com`) para prevenir reutilización de tokens entre dominios. |
| `CloudflareTurnstile:QrSigningKey` | `string` | `""` | Recomendada | Clave aleatoria (>= 32 caracteres) para firmar con HMAC-SHA256 las URLs efímeras de QR (`/api/public/donations/channels/{id}/qr`). |
| `CloudflareTurnstile:QrTokenTtlMinutes` | `int` | `10` | No | Vigencia en minutos de las URLs firmadas de QR (acotada entre `1` y `30`). |
| `CloudflareTurnstile:TimeoutSeconds` | `int` | `8` | No | Timeout HTTP en segundos para la llamada a `siteverify` (acotado entre `3` y `20`). |

## 3. Verificación Operativa Local y Pruebas

1. Configurar secretos locales con `dotnet user-secrets`:
   ```bash
   dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5433;Database=church_platform;Username=<usuario>;Password=<contraseña>" --project backend/src/ChurchPlatform.Api
   dotnet user-secrets set "Jwt:SecretKey" "<clave-aleatoria-minimo-32-caracteres>" --project backend/src/ChurchPlatform.Api
   ```
2. Aplicar migraciones EF Core contra PostgreSQL 17:
   ```bash
   dotnet ef database update --project backend/src/ChurchPlatform.Infrastructure --startup-project backend/src/ChurchPlatform.Api
   ```
3. Ejecutar suites de pruebas automatizadas:
   - **Backend (xUnit):** `dotnet test backend/ChurchPlatform.sln` (`ChurchPlatform.Domain.UnitTests` + `ChurchPlatform.Infrastructure.UnitTests` con `AssistantMultiProviderTests` y pruebas opt-in `GeminiLiveIntegrationTests`).
   - **Frontend (Vitest):** `npm --prefix frontend test` (26 suites cubriendo autenticación, passkeys, títulos de ruta, navbar, select, breadcrumb, markdown, buscador global, asistente virtual, portada, horarios, eventos, mapa 3D, lives, sermones, Conócenos y tarjetas 3D de Cuidado Pastoral).
4. Iniciar Backend: `dotnet run --project backend/src/ChurchPlatform.Api` y verificar `GET http://localhost:5000/health` (debe responder `200 Healthy`).
5. Iniciar Frontend: `npm --prefix frontend start` y abrir `http://localhost:4200`.

## 4. Utilidades Operativas del Repositorio

### 4.1 Conversión Recursiva de Imágenes a WebP ([scripts/convert-to-webp.mjs](../../scripts/convert-to-webp.mjs))

Script Node.js sin dependencias npm externas que invoca `cwebp` (`libwebp`, `-m 6 -mt`) para optimizar imágenes estáticas (`.png`, `.jpg`, `.jpeg`, `.tif`, `.tiff`) a `.webp`:

```bash
npm --prefix frontend run images:webp
# o con opciones personalizadas:
node scripts/convert-to-webp.mjs --dir frontend/public/images --quality 82 --dry-run
```

| Opción | Valor por defecto | Descripción |
| :--- | :--- | :--- |
| `--dir <ruta>` | `frontend/public/images` | Directorio raíz a recorrer recursivamente. |
| `--quality <0-100>` | `82` | Calidad de compresión WebP. |
| `--max-width <px>` | `null` | Redimensiona el ancho manteniendo proporción (`cwebp -resize <px> 0`, rango `100`–`10000`). |
| `--lossless` | `false` | Activa compresión sin pérdida (recomendado solo para gráficos/iconos). |
| `--force` | `false` | Reconvierte aunque ya exista un `.webp` más reciente que el original. |
| `--delete-originals` | `false` | Elimina los archivos originales tras una conversión exitosa. |
| `--dry-run` | `false` | Simula la ejecución mostrando los archivos que se procesarían sin modificar el disco. |

### 4.2 Extracción de Secuencias de Video a WebP ([scripts/video-to-webp-sequence.mjs](../../scripts/video-to-webp-sequence.mjs))

Script Node.js sin dependencias npm externas que invoca `ffmpeg` y `ffprobe` para convertir un archivo de video local en una secuencia numerada de fotogramas `.webp` y generar un archivo `manifest.json` con metadatos de reproducción progresiva en `<canvas>`:

```bash
npm --prefix frontend run video:webp-seq
# o con opciones personalizadas:
node scripts/video-to-webp-sequence.mjs --input frontend/public/videos/landing/hero-bible-studio.mp4 --fps 18 --width 1440 --quality 76 --dry-run
```

| Opción | Valor por defecto | Descripción |
| :--- | :--- | :--- |
| `--input`, `-i <ruta>` | `frontend/public/videos/landing/hero-bible-studio.mp4` | Video origen a procesar. |
| `--out`, `-o <directorio>` | `<dir>/<nombre>-frames` | Carpeta destino para fotogramas y `manifest.json`. |
| `--fps <1-60>` | `18` | Fotogramas por segundo a extraer. |
| `--width <320-3840>` | `1440` | Ancho máximo en píxeles manteniendo proporción. |
| `--quality <0-100>` | `76` | Calidad de compresión WebP. |
| `--prefix <texto>` / `--pad <digitos>` | `frame-` / `4` | Prefijo y relleno numérico de cada fotograma. |
| `--clean` / `--force` / `--dry-run` | `false` | Limpia frames previos, fuerza regeneración o simula la ejecución sin escribir en disco. |

## 5. CI/CD y Despliegue en Producción (AWS Lightsail)

- **Integración Continua ([ci.yml](../../.github/workflows/ci.yml)):** En cada `push` o `pull_request` a `main`, compila `backend/ChurchPlatform.sln` en `Release`, ejecuta las pruebas unitarias de dominio (`ChurchPlatform.Domain.UnitTests`) e infraestructura (`ChurchPlatform.Infrastructure.UnitTests`), compila el bundle de producción de Angular (`npm run build`) y ejecuta las pruebas unitarias de frontend (`npx ng test --watch=false`).
- **Despliegue ([deploy-lightsail.yml](../../.github/workflows/deploy-lightsail.yml)):** Se ejecuta en `push` a `main` o manualmente (`workflow_dispatch`) con control de concurrencia (`deploy-lightsail-production`). Requiere los secretos de GitHub Actions `LIGHTSAIL_HOST`, `LIGHTSAIL_USER` y `LIGHTSAIL_SSH_KEY`:
  - Publica `ChurchPlatform.Api` en modo framework-dependent portable (`-p:UseAppHost=false`, compatible tanto con `linux-x64` como con `linux-arm64` / Oracle Ampere A1) y compila el frontend en configuración `production`.
  - Sincroniza artefactos vía `rsync` con verificación de host SSH (`StrictHostKeyChecking=yes`).
  - Copia imágenes semilla de `/images/uploads/` hacia `/var/lib/church_platform/uploads/` con `--ignore-existing` (sin `--delete`) para preservar las subidas existentes de producción, y aplica `chown -R churchapp:www-data`, `chmod -R g+rX` y `chmod g+s` para heredar permisos de lectura para Nginx.
  - Reinicia `church_platform_api`, valida `nginx -t`, recarga `nginx` y verifica `GET /health`, `/api/public/sermons/featured?recentCount=3` y `/api/public/broadcasts/active`.
- **Servicio systemd ([church_platform_api.service](../../deploy/lightsail/church_platform_api.service)):** Ejecuta `/opt/church_platform/backend/ChurchPlatform.Api.dll` bajo el usuario `churchapp` (`SupplementaryGroups=www-data`, `UMask=0027`) con `ASPNETCORE_ENVIRONMENT=Production`, `ASPNETCORE_URLS=http://127.0.0.1:5000`, perfil de GC de bajo consumo (`DOTNET_gcServer=0`, `DOTNET_GCConserveMemory=9`, `DOTNET_GCHeapHardLimit=0x10000000` = 256 MiB), dependencia sobre `postgresql.service`, cuotas de recursos (`CPUQuota=75%`, `MemoryHigh=320M`, `MemoryMax=480M`, `TimeoutStopSec=60`, `LimitNOFILE=65536`), hardening (`NoNewPrivileges=true`, `PrivateTmp=true`, `ProtectSystem=strict`, `ProtectHome=true`, `ProtectKernelTunables=true`, `ProtectControlGroups=true`, `RestrictSUIDSGID=true`, `LockPersonality=true`), lectura de configuración desde `/etc/church_platform/appsettings.Production.json` y escritura restringida a `/var/lib/church_platform/uploads`.
- **Caché HTTP acotada en API:** `OutputCache` en [Program.cs](../../backend/src/ChurchPlatform.Api/Program.cs) opera con `SizeLimit = 16 MiB` y `MaximumBodySize = 512 KiB` para prevenir crecimiento no acotado de RAM en el VPS.
- **Reverse Proxy Nginx ([nginx-church_platform.conf](../../deploy/lightsail/nginx-church_platform.conf)):**
  - Redirige HTTP (`80`) a HTTPS (`443`, `http2 on`, TLS 1.2/1.3, `server_tokens off`, `ssl_session_cache shared:SSL:10m`).
  - Habilita compresión `gzip` (`comp_level 5`) para JSON, JS (`text/javascript` y `application/javascript`), CSS y SVG.
  - Sirve el frontend estático desde `/var/www/church_platform` con caché `no-cache` para `index.html`, caché `public, immutable` de 1 año para bundles y assets con hash, caché `public` de 7 días para `location ^~ /assets/maplibre/` (con MIME `text/javascript` para `maplibre-gl-worker.mjs` y estilos `maplibre-gl.css`), y fallback SPA (`/index.html`).
  - Bloquea el acceso estático directo a `location ^~ /images/uploads/donations/` y `location ^~ /images/uploads/.tmp/` con `404` para impedir la descarga pública de códigos QR o archivos temporales sin pasar por el endpoint firmado del backend.
  - Sirve `/images/uploads/` directamente desde `/var/lib/church_platform/uploads/` mediante `location ^~ /images/uploads/` con caché inmutable de 30 días preservando las cabeceras de seguridad.
  - Aplica `X-Robots-Tag: noindex, nofollow` en `location ~ ^/donaciones/?$`.
  - Limita el cuerpo de peticiones a `15m` (`client_max_body_size 15m`) y reenvía `location ^~ /api/` y `location = /health` a `http://127.0.0.1:5000` (timeouts de `60s`).
  - Aplica cabeceras de seguridad en todos los bloques: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` y `Content-Security-Policy` con allowlist explícita (`base-uri 'self'`, `form-action 'self'`, `object-src 'none'`, `script-src`, `connect-src` y `frame-src` incluyendo `https://challenges.cloudflare.com` para Turnstile, `worker-src 'self' blob:`, `img-src` con `blob:`, OpenFreeMap, Overture Maps, Google Maps, YouTube, Facebook, TikTok y Vimeo).

### 5.1 Configuración Inicial / Migración en el Servidor Linux

1. Crear `/etc/church_platform/appsettings.Production.json` basado en [appsettings.Production.example.json](../../deploy/lightsail/appsettings.Production.example.json) (con `Database:AutoMigrateOnStartup: true` y `PublicMedia:RootPath: /var/lib/church_platform/uploads`) con permisos restringidos (`chown root:churchapp` y `chmod 640`).
2. Crear `/var/lib/church_platform/uploads` con dueño `churchapp:www-data`, permisos `750` (`g+rX`) y bit setgid (`chmod g+s`) para que la API escriba y Nginx sirva los archivos WebP.
3. Asegurar que `/etc/systemd/system/church_platform_api.service` coincida con [church_platform_api.service](../../deploy/lightsail/church_platform_api.service) (incluyendo `/var/lib/church_platform/uploads` en `ReadWritePaths`).
4. Recargar `systemd`, validar Nginx y reiniciar servicios: `sudo systemctl daemon-reload && sudo systemctl restart church_platform_api && sudo nginx -t && sudo systemctl reload nginx`.
5. Verificar salud y endpoints públicos: `curl -fsS http://127.0.0.1:5000/health`, `/api/public/sermons/featured?recentCount=3` y `/api/public/broadcasts/active`.

### 5.2 Perfil de Bajo Consumo en VPS Lightsail (1 GB RAM)

Para permitir la convivencia prolongada con otros servicios en una instancia de 1 GB RAM sin escalar de plan, el servidor aplica los siguientes límites permanentes:

| Servicio | Archivo en servidor | Configuración aplicada |
| :--- | :--- | :--- |
| API `.NET 10` | `/etc/systemd/system/church_platform_api.service` | `DOTNET_gcServer=0`, `DOTNET_GCConserveMemory=9`, `DOTNET_GCHeapHardLimit=0x10000000` (256 MiB), `MemoryHigh=320M`, `MemoryMax=480M`, `CPUQuota=75%`. |
| PostgreSQL 17 | `/etc/postgresql/17/main/conf.d/99-lightsail-lowmem.conf` | `shared_buffers = 64MB`, `max_connections = 35`, `work_mem = 2MB`, `effective_cache_size = 256MB`. |
| `systemd-journald` | `/etc/systemd/journald.conf.d/99-lowmem.conf` | `SystemMaxUse=50M`, `RuntimeMaxUse=16M`. |
| Nginx | `/etc/nginx/nginx.conf` | `worker_processes 1;`. |
| APT | `/var/cache/apt` | Limpieza periódica con `sudo apt-get clean`. |
