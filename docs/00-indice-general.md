# Índice General de Documentación Técnica

Catálogo maestro de la documentación técnica de **Church Platform** bajo el estándar Docs-as-Code.

[Volver al README](../README.md)

---

## 01 - Arquitectura

| Documento | Descripción técnica |
| :--- | :--- |
| [01 - Visión General](01-arquitectura/01-vision-general.md) | Propósito del sistema, decisiones arquitectónicas globales y diagrama de componentes integrados. |
| [02 - Backend Clean Architecture](01-arquitectura/02-backend-clean-architecture.md) | Estructura en 4 capas en .NET 10, reglas de dependencia, patrón `Result<T>`, RFC 7807 y pruebas de dominio. |
| [03 - Frontend Feature-Based](01-arquitectura/03-frontend-feature-based.md) | Estructura `core/`, `shared/` y `features/` en Angular 21 con Signals, Zoneless, mapa maestro de rutas y Design Tokens CSS. |

## 02 - Backend y Servicios

| Documento | Descripción técnica |
| :--- | :--- |
| [01 - Seguridad y RBAC](02-backend-servicios/01-seguridad-y-rbac.md) | Autenticación JWT, Passkeys/WebAuthn (FIDO2), endpoints `/api/auth`, modelo de permisos con alcance por ministerio, caché RBAC y rate limiting. |
| [02 - Módulo Comunicación (API)](02-backend-servicios/02-modulo-comunicacion-api.md) | Especificación de endpoints REST de proyectos y tablero de coordinación de tareas del ministerio. |
| [03 - Módulo Broadcasting (Lives, Analíticas y Oraciones)](02-backend-servicios/03-modulo-broadcasting-api.md) | Contratos REST públicos y RBAC, validación multiplataforma (`BroadcastUrl`), polling YouTube Data API v3, telemetría anónima y peticiones de oración. |
| [04 - Módulo Sermones (Catálogo y Series API)](02-backend-servicios/04-modulo-sermones-api.md) | Endpoints públicos y administrativos RBAC para gestión de sermones, series bíblicas, resolución de video (`SermonMediaUrl`), carga WebP y conteo atómico de vistas. |
| [05 - Módulo Horarios (API Pública y Administrativa)](02-backend-servicios/05-modulo-horarios-api.md) | Endpoints públicos y administrativos RBAC para gestión, activación y reordenamiento de horarios semanales de reuniones y cultos. |
| [06 - Módulo Donaciones (API Pública y Administrativa)](02-backend-servicios/06-modulo-donaciones-api.md) | Endpoints públicos y administrativos RBAC para canales de donación, fondos, preguntas frecuentes y carga de códigos QR. |
| [07 - Módulo Actividades (API Pública y Administrativa)](02-backend-servicios/07-modulo-actividades-api.md) | Endpoints públicos y administrativos RBAC para gestión de próximas actividades con fecha específica, publicación, cancelación, reordenamiento y subida de portadas WebP. |
| [08 - Buscador Público (API)](02-backend-servicios/08-buscador-publico-api.md) | Endpoint público de búsqueda global unificada en sermones, eventos, horarios y contenido institucional. |
| [09 - Asistente Virtual (API, Contexto y Widget)](02-backend-servicios/09-asistente-virtual-api.md) | Endpoints SSE del chatbot público, proveedor de contexto en caché (`v6`) con datos en tiempo real de PostgreSQL (incluyendo `/ayuda`) y widget conversacional. |
| [10 - Módulo Ministerios (API Pública y Administrativa)](02-backend-servicios/10-modulo-ministerios-api.md) | Endpoints públicos y administrativos RBAC para gestión de ministerios y espacios semanales, visibilidad, reordenamiento y subida de portadas WebP. |
| [11 - Módulo Cuidado Pastoral y Ayuda (API Pública y Administrativa)](02-backend-servicios/11-modulo-cuidado-pastoral-api.md) | Endpoints públicos y administrativos RBAC (ministerio `pastoral`) para guías bíblicas, solicitudes confidenciales con Turnstile/Rate Limiting y alertas discretas por correo. |

## 03 - Base de Datos

| Documento | Descripción técnica |
| :--- | :--- |
| [01 - Modelo de Datos PostgreSQL](03-base-de-datos/01-modelo-de-datos.md) | Diagrama entidad-relación completo (32 tablas en 10 schemas: `identity`, `communications`, `broadcasting`, `sermons`, `schedules`, `events`, `ministries`, `donations`, `assistant` y `pastoral`), diccionario de tablas, índices, políticas de borrado, 23 migraciones y seeders. |

## 04 - Frontend Web

| Documento | Descripción técnica |
| :--- | :--- |
| [01 - Módulo Comunicación UI](04-frontend-web/01-modulo-comunicacion-ui.md) | Rutas protegidas, servicios Signals y catálogo de componentes de la feature `communications` (proyectos y tablero de coordinación). |
| [02 - Landing Pública, Auth y Seguridad UI](04-frontend-web/02-landing-y-seguridad-ui.md) | Portada pública (`/`), `TopNavbarComponent`, flujo de acceso y recuperación de contraseña (`/auth/*`) y gestión de Passkeys (`/security`). |
| [03 - Módulo Broadcasting y Visor En Vivo UI](04-frontend-web/03-modulo-broadcasting-y-live-ui.md) | Visor público `/envivo` (YouTube/Facebook/TikTok, oraciones), consola `/broadcasting` y dashboard SVG de analíticas. |
| [04 - Módulo Sermones UI (Catálogo Público y Panel)](04-frontend-web/04-modulo-sermones-ui.md) | Biblioteca pública `/sermones`, reproductor y notas en `/sermones/:slug`, consola administrativa `/sermons` e integración con portada. |
| [05 - Módulo Visítanos y Gestión de Horarios UI (`/visitanos` y `/schedules`)](04-frontend-web/05-modulo-visitanos-ui.md) | Página pública `/visitanos` conectada a `/api/public/schedules`, Mapa 3D optimizado con 11 referencias y panel administrativo `/schedules`. |
| [06 - Módulo Donaciones UI (`/donaciones` y `/donations`)](04-frontend-web/06-modulo-donaciones-ui.md) | Página pública de donaciones sin imagen superior, canales de transferencia/QR sin cuadros anidados, fondos, FAQ y consola administrativa. |
| [07 - Módulo Conócenos y Gestión de Ministerios UI (`/conocenos` y `/ministries`)](04-frontend-web/07-modulo-conocenos-ui.md) | Identidad institucional pública con sección de ministerios conectada a `/api/public/ministries` y panel administrativo `/ministries` con subida automática WebP y reordenamiento. |
| [08 - Buscador Global UI](04-frontend-web/08-buscador-global-ui.md) | Modal de búsqueda global integrado en `TopNavbarComponent` con resultados locales y remotos. |
| [09 - Módulo Ayuda y Cuidado Pastoral UI (`/ayuda` y `/pastoral-care`)](04-frontend-web/09-modulo-ayuda-pastoral-ui.md) | Sección pública de guías bíblicas, salvación, aviso de emergencias y formulario confidencial, más consola pastoral RBAC. |
| [10 - Módulo Actividades UI (`/events` y `/#eventos`)](04-frontend-web/10-modulo-actividades-ui.md) | Consola administrativa `/events` para gestionar actividades con fecha específica, carga WebP, reordenamiento e integración con `/#eventos` en portada. |

## 05 - Despliegue y Operaciones

| Documento | Descripción técnica |
| :--- | :--- |
| [01 - Entorno Local, Variables y Despliegue](05-despliegue-y-operaciones/01-entorno-local-y-variables.md) | Configuración nativa de PostgreSQL 17, `appsettings.json` + `dotnet user-secrets` (local), `/etc/church_platform/appsettings.Production.json` (producción), CI/CD, Lightsail, Nginx, perfil de bajo consumo, pruebas y scripts auxiliares. |
| [02 - Migración a Servidor Compartido](05-despliegue-y-operaciones/02-migracion-servidor-compartido.md) | Guía paso a paso para respaldar, aprovisionar, migrar y convivir con otros proyectos en otro servidor Linux (puertos, vhosts Nginx sin `_`, PostgreSQL compartido, `sudoers` y GitHub Actions). |
| [03 - Protección de Donaciones con Cloudflare Turnstile y WAF](05-despliegue-y-operaciones/03-proteccion-cloudflare-donaciones.md) | Arquitectura de defensa en profundidad para `/donaciones`, configuración paso a paso en Cloudflare (Turnstile, Bot Fight Mode, Rate Limiting, Transform Rules), hardening de Nginx y procedimiento operativo para canales temporales solo-QR. |
| [04 - Correo Institucional, Transaccional y Enrutamiento (`ibss-ec.com`)](05-despliegue-y-operaciones/04-correo-institucional-cloudflare-resend.md) | Arquitectura completa de correo con Resend HTTP API (`us-east-1`), Cloudflare Email Routing (`contacto@ibss-ec.com`), Gmail SMTP autenticado, registros DNS (DKIM/SPF/DMARC/MX), integración en `.NET 10` y plan de migración futura. |
| [05 - Procesamiento de Imágenes WebP con `cwebp`](05-despliegue-y-operaciones/05-procesamiento-imagenes-webp-cwebp.md) | Flujo técnico de `PublicWebpImageStorageService`, comparativa para VPS de 1 GB RAM, instalación de `webp`/`cwebp` en Ubuntu/Debian y Windows, permisos Nginx/`churchapp` y resolución de errores. |
