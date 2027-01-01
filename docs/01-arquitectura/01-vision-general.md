# Visión General de Arquitectura

## 1. Propósito del Sistema

**Church Platform** centraliza la operación digital de los distintos ministerios de la iglesia y la difusión pública de contenidos (portada institucional, transmisiones en vivo, catálogo de sermones, actividades, guía de visita, identidad institucional, sección de ayuda y cuidado pastoral `/ayuda`, donaciones protegidas, buscador global y asistente virtual) bajo una única plataforma extensible con control de acceso granular (RBAC contextual). Cada ministerio opera sobre su propio dominio funcional manteniendo un núcleo común de identidad, autorización y observabilidad.

## 2. Decisiones Arquitectónicas Principales

| Decisión | Elección | Justificación técnica |
| :--- | :--- | :--- |
| Arquitectura Backend | **Clean Architecture pura (.NET 10)** | Aislamiento estricto en 4 proyectos (`Domain`, `Application`, `Infrastructure`, `Api`) verificado en tiempo de compilación, evitando acoplar reglas de negocio al ORM o a HTTP. |
| Arquitectura Frontend | **Feature-Based Architecture pura (Angular 21)** | Separación nativa en `core/`, `shared/` y `features/` con carga diferida (`lazy loading`) por módulo, estado nativo con Signals y detección de cambios Zoneless. |
| Persistencia Relacional | **PostgreSQL 17 con schemas por dominio** | Uso de 10 schemas separados (`identity`, `communications`, `broadcasting`, `sermons`, `schedules`, `events`, `ministries`, `donations`, `assistant` y `pastoral`; 32 tablas en total) dentro de una única instancia transaccional ACID, con extensiones `unaccent` y `pg_trgm` para búsqueda global. |
| Almacenamiento de Imágenes Públicas | **Disco persistente local en WebP optimizado** | `PublicWebpImageStorageService` (`IPublicImageStorageService`) valida magic bytes (PNG/JPG/WebP) mediante lectura por streaming acotada, lee dimensiones desde el encabezado binario y convierte portadas de sermones, series, actividades, ministerios, videos devocionales y códigos QR de donaciones a WebP mediante `cwebp` (`libwebp`) en `PublicMedia:RootPath` (servido directamente por Nginx en producción bajo `/images/uploads/`, con bloqueo `404` sobre `donations/` y `.tmp/`). |
| Correo Transaccional e Institucional | **Resend HTTP API (`us-east-1`) + Cloudflare Email Routing** | `ResendEmailSender` envía correos transaccionales (`contacto@ibss-ec.com`) y alertas discretas de Cuidado Pastoral por HTTPS `443` con `Idempotency-Key` y reintento acotado (`SmtpEmailSender` como fallback). Cloudflare Email Routing gestiona el `MX` raíz para recibir direcciones `@ibss-ec.com` sin colisionar con Resend. |
| Autenticación y Control de Acceso | **JWT + Passkeys/WebAuthn (FIDO2) + RBAC contextual** | Permite autenticación con contraseña o biometría sin contraseña, y asigna 36 permisos atómicos con alcance por `ministryId` (`communications`, `treasury`, `pastoral`) sin hardcodear nombres de roles en el código. |
| Protección y Caché HTTP | **ForwardedHeaders + Rate Limiting + Turnstile + OutputCache + RFC 7807** | Resuelve IP real validando `CF-Connecting-IP` desde proxies confiables, aplica 9 políticas de Rate Limiting por IP (`auth-login`, `auth-password-reset`, `public-telemetry`, `public-prayers`, `public-pastoral-requests`, `public-assistant`, `public-search`, `public-donations-reveal`, `public-donations-qr`), protege `/donaciones` y `/ayuda#acompanamiento` con Cloudflare Turnstile y URLs QR firmadas HMAC-SHA256, y aplica `OutputCache` acotado con invalidación automática. |

## 3. Diagrama de Arquitectura Integrada

```mermaid
flowchart LR
    subgraph PublicUI ["Frontend Público (Angular 21)"]
        Landing["Landing (/) + Buscador + Asistente"]
        LiveUI["Visor En Vivo (/envivo)"]
        SermonsUI["Catálogo Sermones (/sermones)"]
        VisitUI["Visítanos (/visitanos) y Conócenos (/conocenos)"]
        CareUI["Ayuda y Esperanza (/ayuda + Turnstile)"]
        DonationsUI["Donaciones (/donaciones + Turnstile)"]
    end

    subgraph AdminUI ["Frontend Administrativo (MainShell + RBAC)"]
        AuthUI["Auth (/auth/*) y Security (/security)"]
        CommsUI["Communications (/communications)"]
        BroadcastUI["Broadcasting (/broadcasting)"]
        SermonsAdminUI["Sermons (/sermons), Schedules (/schedules) y Events (/events)"]
        MinistriesPastoralUI["Ministries (/ministries), Pastoral (/pastoral-care) y Donations (/donations)"]
    end

    subgraph Backend ["Backend (.NET 10 - Clean Architecture)"]
        Api["ChurchPlatform.Api (REST + SSE + OutputCache + RateLimit + RFC 7807)"]
        App["ChurchPlatform.Application (Use Cases + DTOs + Ports)"]
        Dom["ChurchPlatform.Domain (Entities + Value Objects + Result)"]
        Infra["ChurchPlatform.Infrastructure (EF Core + WebP + WebAuthn + Resend + Groq + Turnstile + YouTube API)"]
    end

    subgraph Data ["Infraestructura de Datos, Medios y Servicios Externos"]
        PG[("PostgreSQL 17 (10 schemas, 32 tablas)")]
        PublicDisk[("Imágenes WebP Públicas (PublicMedia:RootPath)")]
        ExtSvc["Resend HTTP API / Groq / Cloudflare Turnstile / YouTube API"]
    end

    Landing -->|"REST Público / SSE"| Api
    LiveUI -->|"REST Público + Telemetría"| Api
    SermonsUI -->|"REST Público"| Api
    VisitUI -->|"REST Público"| Api
    CareUI -->|"REST Público + Turnstile"| Api
    DonationsUI -->|"REST Público + Turnstile"| Api
    AuthUI -->|"JWT / WebAuthn"| Api
    CommsUI -->|"REST + JWT"| Api
    BroadcastUI -->|"REST + JWT"| Api
    SermonsAdminUI -->|"REST + JWT + Upload WebP"| Api
    MinistriesPastoralUI -->|"REST + JWT + Upload WebP"| Api

    Api --> App
    Api -.->|"Composición DI"| Infra
    App --> Dom
    Infra --> App
    Infra --> PG
    Infra --> PublicDisk
    Infra --> ExtSvc
```

## 4. Documentos Relacionados

- [Backend: Clean Architecture](02-backend-clean-architecture.md)
- [Frontend: Feature-Based Architecture](03-frontend-feature-based.md)
- [Seguridad y RBAC](../02-backend-servicios/01-seguridad-y-rbac.md)
- [Modelo de Datos](../03-base-de-datos/01-modelo-de-datos.md)
- [Entorno Local, Variables y Despliegue](../05-despliegue-y-operaciones/01-entorno-local-y-variables.md)
- [Protección de Donaciones con Cloudflare Turnstile y WAF](../05-despliegue-y-operaciones/03-proteccion-cloudflare-donaciones.md)
- [Correo Institucional, Transaccional y Enrutamiento (`ibss-ec.com`)](../05-despliegue-y-operaciones/04-correo-institucional-cloudflare-resend.md)
- [Procesamiento de Imágenes WebP con `cwebp`](../05-despliegue-y-operaciones/05-procesamiento-imagenes-webp-cwebp.md)
