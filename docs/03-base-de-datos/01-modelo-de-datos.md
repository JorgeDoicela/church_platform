# Modelo de Datos PostgreSQL

La persistencia se gestiona mediante EF Core 10 y `Npgsql.EntityFrameworkCore.PostgreSQL` con un único [ApplicationDbContext.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/ApplicationDbContext.cs) y **10 schemas PostgreSQL separados por dominio** (32 tablas en total):

- `identity` (8 tablas): usuarios, ministerios, roles, permisos, asignaciones contextuales, Passkeys FIDO2 y tokens de restablecimiento de contraseña.
- `communications` (3 tablas): proyectos de coordinación, tareas del equipo y frases bíblicas destacadas.
- `broadcasting` (6 tablas): transmisiones en vivo, enlaces multiplataforma, snapshots de métricas, eventos anónimos de telemetría, peticiones de oración y canales permanentes de transmisión.
- `sermons` (2 tablas): series bíblicas y catálogo curado de sermones.
- `schedules` (1 tabla): horarios semanales de cultos y reuniones de la iglesia.
- `events` (1 tabla): próximas actividades y eventos institucionales.
- `ministries` (1 tabla): catálogo público de ministerios y espacios semanales mostrados en `/conocenos`.
- `donations` (3 tablas): canales de transferencia/QR, fondos de ofrenda y preguntas frecuentes.
- `assistant` (2 tablas): conversaciones y mensajes del asistente virtual público.
- `pastoral` (5 tablas): guías bíblicas de ayuda, solicitudes confidenciales de oración/consejería, temas de versículos por situación, tarjetas 3D con reflexión/oración y videos devocionales de redes sociales.

> [!IMPORTANT]
> **Convención física en PostgreSQL:** los nombres de **schemas y tablas** están en `snake_case` (definidos explícitamente mediante `ToTable("...", "schema")`), pero EF Core no usa `EFCore.NamingConventions` ni `.HasColumnName(...)`, por lo que **todas las columnas físicas en PostgreSQL se crean en `PascalCase`** (por ejemplo, `"Id"`, `"MinistryId"`, `"CreatedAtUtc"`, `"TagsJson"`). En consultas SQL directas contra PostgreSQL, los nombres de columna deben citarse con comillas dobles.

> [!NOTE]
> **Columnas de auditoría (`AuditableEntity`):** 24 de las 32 tablas heredan de `AuditableEntity` e incluyen automáticamente `CreatedAtUtc` (`timestamptz`), `CreatedBy` (`uuid`, nullable), `UpdatedAtUtc` (`timestamptz`, nullable) y `UpdatedBy` (`uuid`, nullable), gestionadas por `ApplicationDbContext.SaveChangesAsync`. Las únicas 8 tablas que no heredan de `AuditableEntity` son tablas catálogo/pivote o de eventos de alta frecuencia: `identity.permissions`, `identity.role_permissions`, `identity.user_ministry_roles`, `broadcasting.broadcast_platform_links`, `broadcasting.broadcast_metric_snapshots`, `broadcasting.broadcast_engagement_events`, `assistant.assistant_conversations` y `assistant.assistant_messages`.

---

## 1. Diagramas Entidad-Relación

### 1.1 Schemas `identity` y `communications`

```mermaid
erDiagram
    USERS ||--o{ USER_MINISTRY_ROLES : "has"
    USERS ||--o{ USER_PASSKEYS : "registers"
    USERS ||--o{ PASSWORD_RESET_TOKENS : "requests"
    ROLES ||--o{ USER_MINISTRY_ROLES : "assigned_in"
    MINISTRIES ||--o{ USER_MINISTRY_ROLES : "scopes"
    ROLES ||--o{ ROLE_PERMISSIONS : "grants"
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : "included_in"

    MEDIA_PROJECTS ||--o{ COORDINATION_TASKS : "groups"

    USERS {
        uuid Id PK
        varchar Email UK
        varchar Username UK
        varchar FullName
        varchar PasswordHash
        boolean IsActive
        boolean IsSuperAdmin
    }

    MINISTRIES {
        uuid Id PK
        varchar Code UK
        varchar Name
        varchar Description
        boolean IsActive
    }

    ROLES {
        uuid Id PK
        varchar Name UK
        varchar Description
        boolean IsSystemRole
    }

    PERMISSIONS {
        uuid Id PK
        varchar Code UK
        varchar Module
        varchar Description
    }

    ROLE_PERMISSIONS {
        uuid RoleId PK
        uuid PermissionId PK
    }

    USER_MINISTRY_ROLES {
        uuid Id PK
        uuid UserId FK
        uuid RoleId FK
        uuid MinistryId FK
    }

    USER_PASSKEYS {
        uuid Id PK
        uuid UserId FK
        bytea CredentialId UK
        bytea PublicKey
        bytea UserHandle
        bigint SignCount
        uuid AaGuid
        varchar CredType
        varchar DeviceName
        varchar Transports
        boolean IsBackedUp
        timestamptz LastUsedAtUtc
    }

    PASSWORD_RESET_TOKENS {
        uuid Id PK
        uuid UserId FK
        varchar TokenHash UK
        timestamptz ExpiresAtUtc
        timestamptz UsedAtUtc
        timestamptz RevokedAtUtc
        varchar RequestedFromIp
    }

    MEDIA_PROJECTS {
        uuid Id PK
        uuid MinistryId
        varchar Name
        varchar Description
        timestamptz EventDateUtc
        boolean IsArchived
    }

    COORDINATION_TASKS {
        uuid Id PK
        uuid MinistryId
        uuid MediaProjectId FK
        varchar Title
        varchar Description
        varchar Status
        varchar Priority
        uuid AssignedUserId
        timestamptz DueDateUtc
    }
```

### 1.2 Schemas `broadcasting` y `sermons`

```mermaid
erDiagram
    LIVE_BROADCASTS ||--o{ BROADCAST_PLATFORM_LINKS : "streams_on"
    LIVE_BROADCASTS ||--o{ BROADCAST_METRIC_SNAPSHOTS : "records"
    LIVE_BROADCASTS ||--o{ BROADCAST_ENGAGEMENT_EVENTS : "tracks"
    LIVE_BROADCASTS ||--o{ BROADCAST_PRAYER_REQUESTS : "receives"

    SERMON_SERIES ||--o{ SERMONS : "groups"

    LIVE_BROADCASTS {
        uuid Id PK
        uuid MinistryId
        uuid MediaProjectId
        varchar Slug UK
        varchar Title
        varchar Description
        varchar SpeakerName
        varchar SeriesName
        varchar ScriptureReference
        varchar SermonNotesMarkdown
        varchar ThumbnailUrl
        varchar Status
        boolean IsFeatured
        boolean PrayerRequestsEnabled
        timestamptz ScheduledStartUtc
        timestamptz ActualStartUtc
        timestamptz EndedAtUtc
        jsonb ChaptersJson
        jsonb CtasJson
    }

    BROADCAST_PLATFORM_LINKS {
        uuid Id PK
        uuid BroadcastId FK
        varchar Platform
        varchar OriginalUrl
        varchar EmbedUrl
        varchar ExternalVideoId
        boolean SupportsEmbed
        boolean IsPrimary
        boolean ChatEnabled
        int DisplayOrder
        boolean IsActive
    }

    BROADCAST_METRIC_SNAPSHOTS {
        uuid Id PK
        uuid BroadcastId FK
        varchar Platform
        varchar Source
        int ConcurrentViewers
        int TotalViews
        int LikesCount
        int CommentsCount
        int SharesCount
        timestamptz CapturedAtUtc
    }

    BROADCAST_ENGAGEMENT_EVENTS {
        uuid Id PK
        uuid BroadcastId FK
        varchar EventType
        varchar Platform
        varchar SessionHash
        varchar DeviceType
        varchar UtmSource
        varchar UtmCampaign
        varchar ReferrerHost
        jsonb MetadataJson
        timestamptz OccurredAtUtc
    }

    BROADCAST_PRAYER_REQUESTS {
        uuid Id PK
        uuid BroadcastId FK
        varchar RequesterName
        varchar RequestText
        varchar ContactInfo
        boolean IsAnonymous
        varchar Status
        uuid ReviewedByUserId
        timestamptz ReviewedAtUtc
        timestamptz CreatedAtUtc
    }

    SERMON_SERIES {
        uuid Id PK
        uuid MinistryId
        varchar Slug UK
        varchar Title
        varchar Description
        varchar ScriptureRange
        varchar CoverImageUrl
        varchar Status
        int DisplayOrder
    }

    SERMONS {
        uuid Id PK
        uuid MinistryId
        uuid SeriesId FK
        uuid LiveBroadcastId
        varchar Slug UK
        varchar Title
        varchar Summary
        varchar SpeakerName
        varchar SpeakerRole
        date PreachedOn
        varchar ScriptureReference
        varchar BibleBook
        varchar VideoPlatform
        varchar VideoUrl
        varchar VideoEmbedUrl
        varchar AudioUrl
        varchar ThumbnailUrl
        varchar StudyGuideUrl
        varchar KeyQuote
        varchar NotesMarkdown
        jsonb TagsJson
        int DurationSeconds
        varchar Status
        boolean IsFeatured
        timestamptz PublishedAtUtc
        bigint ViewCount
    }
```

### 1.3 Schemas `schedules`, `events`, `ministries`, `donations`, `assistant` y `pastoral`

```mermaid
erDiagram
    ASSISTANT_CONVERSATIONS ||--o{ ASSISTANT_MESSAGES : "contains"
    SCRIPTURE_TOPICS ||--o{ SCRIPTURE_CARDS : "groups"

    SERVICE_SCHEDULES {
        uuid Id PK
        uuid MinistryId
        varchar Title
        int DayOfWeek
        time StartTime
        time EndTime
        varchar Modality
        boolean IsLiveStreamed
        boolean IsActive
        int DisplayOrder
    }

    CHURCH_EVENTS {
        uuid Id PK
        uuid MinistryId
        varchar Slug UK
        varchar Title
        date EventDate
        time StartTime
        varchar Location
        varchar Status
        boolean IsFeatured
        int DisplayOrder
    }

    CHURCH_MINISTRIES {
        uuid Id PK
        uuid MinistryId
        varchar Slug UK
        varchar Name
        varchar ScheduleHint
        varchar ImageUrl
        jsonb GalleryImagesJson
        boolean IsActive
        int DisplayOrder
    }

    DONATION_CHANNELS {
        uuid Id PK
        uuid MinistryId
        varchar ChannelType
        varchar BankName
        varchar QrImageUrl
        boolean IsPrimary
        boolean IsActive
        int DisplayOrder
    }

    DONATION_FUNDS {
        uuid Id PK
        uuid MinistryId
        varchar Slug UK
        varchar Name
        boolean IsActive
        int DisplayOrder
    }

    DONATION_FAQS {
        uuid Id PK
        uuid MinistryId
        varchar Question
        boolean IsActive
        int DisplayOrder
    }

    ASSISTANT_CONVERSATIONS {
        uuid Id PK
        varchar SessionToken UK
        timestamptz LastActivityAtUtc
    }

    ASSISTANT_MESSAGES {
        uuid Id PK
        uuid ConversationId FK
        varchar Role
        text Content
        timestamptz CreatedAtUtc
    }

    CARE_GUIDES {
        uuid Id PK
        uuid MinistryId
        varchar Slug UK
        varchar Title
        varchar Category
        varchar Status
        boolean IsFeatured
        boolean IsCrisisTopic
        int DisplayOrder
    }

    CARE_REQUESTS {
        uuid Id PK
        uuid MinistryId
        varchar RequestType
        varchar UrgencyLevel
        varchar Status
        boolean IsAnonymous
        timestamptz CreatedAtUtc
    }

    SCRIPTURE_TOPICS {
        uuid Id PK
        varchar Slug UK
        varchar Title
        boolean IsActive
        int DisplayOrder
    }

    SCRIPTURE_CARDS {
        uuid Id PK
        uuid TopicId FK
        varchar Reference
        text VerseText
        boolean IsActive
        int DisplayOrder
    }

    CARE_VIDEOS {
        uuid Id PK
        varchar Platform
        varchar Title
        varchar Category
        boolean IsVertical
        boolean IsActive
        int DisplayOrder
    }
```

---

## 2. Diccionario de Tablas e Índices

### 2.1 Schema `identity`

Configurado en [IdentityConfigurations.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/Configurations/IdentityConfigurations.cs).

| Tabla | Llave primaria | Índices relevantes | Política de borrado FK |
| :--- | :--- | :--- | :--- |
| `identity.users` | `Id` (`uuid`) | `UNIQUE (Email)`, `UNIQUE (Username)` | `Cascade` hacia `user_ministry_roles`, `user_passkeys` y `password_reset_tokens` |
| `identity.ministries` | `Id` (`uuid`) | `UNIQUE (Code)` | `Restrict` desde `user_ministry_roles` |
| `identity.roles` | `Id` (`uuid`) | `UNIQUE (Name)` | `Restrict` desde `user_ministry_roles`; `Cascade` hacia `role_permissions` |
| `identity.permissions` | `Id` (`uuid`) | `UNIQUE (Code)` | `Cascade` desde `role_permissions` |
| `identity.role_permissions` | `(RoleId, PermissionId)` | PK compuesta | `Cascade` desde `roles` y `permissions` |
| `identity.user_ministry_roles` | `Id` (`uuid`) | `UNIQUE (UserId, RoleId, MinistryId)` | `Cascade` desde `users`; `Restrict` desde `roles` y `ministries` |
| `identity.user_passkeys` | `Id` (`uuid`) | `UNIQUE (CredentialId)`, `(UserId)`, `(UserHandle)` | `Cascade` desde `users` |
| `identity.password_reset_tokens` | `Id` (`uuid`) | `UNIQUE (TokenHash)`, `(UserId)`, `(ExpiresAtUtc)` | `Cascade` desde `users` |

### 2.2 Schema `communications`

Configurado en [CommunicationsConfigurations.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/Configurations/CommunicationsConfigurations.cs).

| Tabla | Llave primaria | Índices relevantes | Política de borrado FK / Notas |
| :--- | :--- | :--- | :--- |
| `communications.media_projects` | `Id` (`uuid`) | `(MinistryId, IsArchived)` | `SetNull` en `coordination_tasks` |
| `communications.coordination_tasks` | `Id` (`uuid`) | `(MinistryId, Status)`, `(MinistryId, MediaProjectId)` | `SetNull` desde `media_projects`; `Status` y `Priority` como `varchar(32)` |
| `communications.featured_quotes` | `Id` (`uuid`) | `(MinistryId, IsActive, DisplayOrder)` | Frases bíblicas/editoriales mostradas en portada pública |

### 2.3 Schema `broadcasting`

Configurado en [BroadcastingConfigurations.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/Configurations/BroadcastingConfigurations.cs).

| Tabla | Llave primaria | Índices relevantes | Política de borrado FK / Notas |
| :--- | :--- | :--- | :--- |
| `broadcasting.live_broadcasts` | `Id` (`uuid`) | `UNIQUE (Slug)`, `(Status, ScheduledStartUtc)`, `(Status, EndedAtUtc)`, `(MinistryId, Status, CreatedAtUtc)` | `Cascade` hacia enlaces, snapshots, eventos y oraciones; `ChaptersJson` y `CtasJson` en `jsonb` |
| `broadcasting.broadcast_platform_links` | `Id` (`uuid`) | `UNIQUE (BroadcastId, Platform)`, `(BroadcastId, DisplayOrder)` | `Cascade` desde `live_broadcasts` |
| `broadcasting.broadcast_metric_snapshots` | `Id` (`uuid`) | `(BroadcastId, Platform, CapturedAtUtc)`, `(BroadcastId, CapturedAtUtc)` | `Cascade` desde `live_broadcasts`; `Platform` y `Source` como `varchar(32)` |
| `broadcasting.broadcast_engagement_events` | `Id` (`uuid`) | `(BroadcastId, EventType, OccurredAtUtc)`, `(BroadcastId, OccurredAtUtc)`, `(BroadcastId, SessionHash)` | `Cascade` desde `live_broadcasts`; `MetadataJson` en `jsonb`; `SessionHash` `varchar(64)` |
| `broadcasting.broadcast_prayer_requests` | `Id` (`uuid`) | `(BroadcastId, Status, CreatedAtUtc)` | `Cascade` desde `live_broadcasts`; `Status` `varchar(24)` |
| `broadcasting.live_channels` | `Id` (`uuid`) | `(MinistryId, IsActive, DisplayOrder)` | Canales permanentes de transmisión (YouTube/Facebook/TikTok) asociados a `/envivo` |

### 2.4 Schema `sermons`

Configurado en [SermonsConfigurations.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/Configurations/SermonsConfigurations.cs).

| Tabla | Llave primaria | Índices relevantes | Política de borrado FK / Notas |
| :--- | :--- | :--- | :--- |
| `sermons.sermon_series` | `Id` (`uuid`) | `UNIQUE (Slug)`, `(MinistryId, Status, DisplayOrder)`, `GIN (immutable_unaccent(lower(Title)) gin_trgm_ops)` | `SetNull` hacia `sermons.SeriesId`; `Status` `varchar(24)` |
| `sermons.sermons` | `Id` (`uuid`) | `UNIQUE (Slug)`, `(Status, PreachedOn)`, `(MinistryId, Status, PreachedOn)`, `(SeriesId, Status, PreachedOn)`, `(Status, IsFeatured)`, `GIN (TagsJson)`, `GIN (search_tsv)` (`spanish` + `immutable_unaccent`), `GIN (title gin_trgm_ops)`, `GIN (meta gin_trgm_ops)` | `SetNull` desde `sermon_series`; `TagsJson` en `jsonb`; `NotesMarkdown` hasta `24000` chars |

### 2.5 Schema `schedules`

Configurado en [SchedulesConfigurations.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/Configurations/SchedulesConfigurations.cs).

| Tabla | Llave primaria | Índices relevantes | Política de borrado FK / Notas |
| :--- | :--- | :--- | :--- |
| `schedules.service_schedules` | `Id` (`uuid`) | `(MinistryId, IsActive, DisplayOrder, DayOfWeek, StartTime)`, `(IsActive, DisplayOrder, DayOfWeek, StartTime)` | `DayOfWeek` (`int` 0-6), `StartTime`/`EndTime` (`time`), `Modality` (`varchar(24)`: `InPerson`, `Online`, `Hybrid`), `AuditableEntity` |

### 2.6 Schema `events`

Configurado en [EventsConfigurations.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/Configurations/EventsConfigurations.cs).

| Tabla | Llave primaria | Índices relevantes | Política de borrado FK / Notas |
| :--- | :--- | :--- | :--- |
| `events.church_events` | `Id` (`uuid`) | `UNIQUE (Slug)`, `(MinistryId, Status, EventDate, DisplayOrder)`, `(Status, EventDate, DisplayOrder, StartTime)` | `EventDate` (`date`), `StartTime`/`EndTime` (`time`), `Status` (`varchar(24)`: `Draft`, `Published`, `Cancelled`), `IsFeatured` (`boolean`), `AuditableEntity` |

### 2.7 Schema `ministries`

Configurado en [MinistriesConfigurations.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/Configurations/MinistriesConfigurations.cs).

| Tabla | Llave primaria | Índices relevantes | Política de borrado FK / Notas |
| :--- | :--- | :--- | :--- |
| `ministries.church_ministries` | `Id` (`uuid`) | `UNIQUE (Slug)`, `(MinistryId, IsActive, DisplayOrder)`, `(IsActive, DisplayOrder)` | Catálogo público de ministerios y espacios semanales (`Name`, `ScheduleHint`, `Description`, `ImageUrl` WebP, `ImageAlt`, `ImagePosition`, `GalleryImagesJson` en `jsonb` hasta 8 imágenes, `IsActive`, `DisplayOrder`, `AuditableEntity`) |

### 2.8 Schema `donations`

Configurado en [DonationConfigurations.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/Configurations/DonationConfigurations.cs).

| Tabla | Llave primaria | Índices relevantes | Política de borrado FK / Notas |
| :--- | :--- | :--- | :--- |
| `donations.donation_channels` | `Id` (`uuid`) | `(MinistryId, IsActive, DisplayOrder)`, `(IsActive, DisplayOrder)` | Canales bancarios y solo-QR con banderas de visibilidad pública opcional y `AuditableEntity` |
| `donations.donation_funds` | `Id` (`uuid`) | `(MinistryId, IsActive, DisplayOrder)`, `(IsActive, DisplayOrder)` | Destinos de ofrenda (`Diezmos`, `Misiones`, `Obra Social`, etc.) |
| `donations.donation_faqs` | `Id` (`uuid`) | `(MinistryId, IsActive, DisplayOrder)`, `(IsActive, DisplayOrder)` | Preguntas frecuentes de `/donaciones` |

### 2.9 Schema `assistant`

Configurado en [AssistantConfigurations.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/Configurations/AssistantConfigurations.cs).

| Tabla | Llave primaria | Índices relevantes | Política de borrado FK / Notas |
| :--- | :--- | :--- | :--- |
| `assistant.assistant_conversations` | `Id` (`uuid`) | `UNIQUE (SessionToken)`, `(LastActivityAtUtc)` | Sesiones anónimas del asistente virtual público |
| `assistant.assistant_messages` | `Id` (`uuid`) | `(ConversationId, CreatedAtUtc)` | `Cascade` desde `assistant_conversations`; historial de turnos `user` / `assistant` |

### 2.10 Schema `pastoral`

Configurado en [PastoralConfigurations.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/Configurations/PastoralConfigurations.cs).

| Tabla | Llave primaria | Índices relevantes | Política de borrado FK / Notas |
| :--- | :--- | :--- | :--- |
| `pastoral.care_guides` | `Id` (`uuid`) | `UNIQUE (Slug)`, `(Status, DisplayOrder)`, `(MinistryId, Category, DisplayOrder)` | Guías bíblicas públicas en Markdown con `AnchorScripturesJson` (`jsonb`), `RelatedSermonIdsJson` (`jsonb`), `GuidedPrayer`, `IsFeatured`, `IsCrisisTopic` y `AuditableEntity` |
| `pastoral.care_requests` | `Id` (`uuid`) | `(MinistryId, Status, UrgencyLevel, CreatedAtUtc)`, `(MinistryId, RequestType, CreatedAtUtc)` | Solicitudes confidenciales de oración, decisión de fe y consejería (sin IP almacenada; `InternalNotes` solo en endpoints RBAC `pastoral:requests:*`) |
| `pastoral.scripture_topics` | `Id` (`uuid`) | `UNIQUE (Slug)`, `(IsActive, DisplayOrder)` | Temas de la sección interactiva *Versículos según lo que estás viviendo* en `/ayuda` |
| `pastoral.scripture_cards` | `Id` (`uuid`) | `(TopicId, IsActive, DisplayOrder)` | `Cascade` desde `scripture_topics`; tarjetas 3D con `Reference`, `VerseText`, `Reflection` (*Para hoy*) y `Prayer` (*Oración breve*) |
| `pastoral.care_videos` | `Id` (`uuid`) | `(IsActive, IsFeatured, DisplayOrder)`, `(Category, IsActive)`, `(RelatedGuideSlug)` | Videos devocionales multiplataforma (`YouTube`, `YouTubeShorts`, `TikTok`, `Instagram`, `Facebook`, `Vimeo`) con `EmbedUrl`, `SupportsEmbed`, `IsVertical` y `ThumbnailUrl` WebP |

---

## 3. Historial de Migraciones EF Core

Ubicadas en [backend/src/ChurchPlatform.Infrastructure/Persistence/Migrations](../../backend/src/ChurchPlatform.Infrastructure/Persistence/Migrations):

| Orden | Migración | Alcance |
| :--- | :--- | :--- |
| 1 | `20261212044325_InitialSchema` | Creación inicial de schemas `identity` (sin passkeys) y `communications`. |
| 2 | `20261217043050_AddUserPasskeys` | Tabla `identity.user_passkeys` e índices para WebAuthn/FIDO2. |
| 3 | `20261217205300_AddBroadcastingCore` | Schema `broadcasting` con `live_broadcasts` y `broadcast_platform_links`. |
| 4 | `20261217210846_AddBroadcastingAnalytics` | Tablas `broadcast_metric_snapshots` y `broadcast_engagement_events`. |
| 5 | `20261217211529_AddBroadcastingPrayers` | Tabla `broadcast_prayer_requests`. |
| 6 | `20261218171611_AddSermonsModule` | Schema `sermons` con `sermon_series` y `sermons`. |
| 7 | `20261224173804_AddSchedulesModule` | Schema `schedules` con tabla `service_schedules` e índices de consulta pública y administrativa. |
| 8 | `20261224174905_AddPasswordResetTokens` | Tabla `identity.password_reset_tokens` e índices (`TokenHash` único, `UserId`, `ExpiresAtUtc`) para restablecimiento de contraseña. |
| 9 | `20261224175243_AddUserUsername` | Columna `Username` (`varchar(100)`) e índice único `IX_users_Username` en `identity.users` con backfill SQL desde `Email`. |
| 10 | `20261226042951_RemoveEphemeralMediaAndAddPerformanceIndexes` | Eliminación de `communications.media_jobs` y `communications.media_assets`; índices GIN en `sermons.TagsJson` y compuestos en `live_broadcasts (Status, EndedAtUtc)`, `broadcast_metric_snapshots (BroadcastId, CapturedAtUtc)` y `broadcast_engagement_events (BroadcastId, OccurredAtUtc)`. |
| 11 | `20261228173223_AddAssistantConversations` | Schema `assistant` con `assistant_conversations` y `assistant_messages`. |
| 12 | `20261228182035_AddDonationsModule` | Schema `donations` con `donation_channels`, `donation_funds` y `donation_faqs`. |
| 13 | `20261228193000_AddPublicSearchIndexes` | Extensiones PostgreSQL `unaccent` y `pg_trgm`, función `public.immutable_unaccent(text)` e índices GIN (`ix_sermons_search_tsv`, `ix_sermons_search_title_trgm`, `ix_sermons_search_meta_trgm`, `ix_sermon_series_title_trgm`) para búsqueda global en español tolerante a tildes y errores tipográficos. |
| 14 | `20261228193245_AddFeaturedQuotes` | Tabla `communications.featured_quotes` para frases bíblicas destacadas en portada. |
| 15 | `20261228233042_AddScheduleIsLiveStreamed` | Columna `IsLiveStreamed` en `schedules.service_schedules` para marcar cultos transmitidos en vivo. |
| 16 | `20261228234356_AddLiveChannels` | Tabla `broadcasting.live_channels` para canales permanentes de transmisión. |
| 17 | `20261229015009_AddEventsModule` | Schema `events` con tabla `church_events` e índices para consulta de próximas actividades públicas y gestión administrativa por ministerio. |
| 18 | `20261229024500_ExpandPublicSearchIndexes` | Expansión de índices de búsqueda global (`unaccent` / `pg_trgm`) sobre eventos y horarios públicos. |
| 19 | `20261230062008_AddDonationChannelPublicVisibility` | Columnas de visibilidad pública opcional en `donations.donation_channels` (`show_channel_type`, `show_primary_badge`, `show_bank_name`, `show_account_type`, `show_currency`, por defecto `false`). |
| 20 | `20261230194409_AddChurchMinistriesCatalog` | Schema `ministries` con tabla `church_ministries` e índices para consulta pública y administración por ministerio. |
| 21 | `20261230195917_AddChurchMinistryGalleryImages` | Columna `GalleryImagesJson` (`jsonb`, default `'[]'::jsonb`) en `ministries.church_ministries` para soportar múltiples imágenes WebP (hasta 8) por ministerio. |
| 22 | `20261231030934_AddPastoralCareModule` | Schema `pastoral` con tablas `care_guides` y `care_requests` e índices de consulta pública y seguimiento confidencial. |
| 23 | `20261231051332_AddPastoralDynamicScripturesAndVideos` | Tablas `pastoral.scripture_topics`, `pastoral.scripture_cards` y `pastoral.care_videos` para tarjetas 3D y videos devocionales 100% dinámicos desde BD. |

### Comandos de Generación y Aplicación

```bash
dotnet ef migrations add <NombreMigracion> \
  --project backend/src/ChurchPlatform.Infrastructure \
  --startup-project backend/src/ChurchPlatform.Api \
  --output-dir Persistence/Migrations

dotnet ef database update \
  --project backend/src/ChurchPlatform.Infrastructure \
  --startup-project backend/src/ChurchPlatform.Api
```

## 4. Seeding Idempotente al Arranque

Controlado en [Program.cs](../../backend/src/ChurchPlatform.Api/Program.cs) bajo la condición `Database:AutoMigrateOnStartup == true || Environment.IsDevelopment()`:

1. **Migración automática (`MigrateAsync`):** solo se ejecuta si `Database:AutoMigrateOnStartup = true` (en `Development` con valor `false` no aplica migraciones automáticamente, únicamente ejecuta los seeders).
2. **[DbInitializer.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/DbInitializer.cs):** sincroniza los 36 permisos de `Permissions.All()`, crea los ministerios base (`communications`, `treasury` y `pastoral`), sincroniza los 6 roles de sistema, crea las cuentas de `BootstrapAdmins` (o `BootstrapAdmin`) si se configuraron correo y contraseña, y siembra de forma idempotente (solo si cada tabla está vacía) la frase destacada inicial, los 3 destinos base en `donations.donation_funds`, los 7 ministerios iniciales en `ministries.church_ministries`, los 7 horarios semanales en `schedules.service_schedules`, los 3 canales permanentes en `broadcasting.live_channels`, las 4 guías iniciales en `pastoral.care_guides`, los 8 temas con 32 tarjetas 3D en `pastoral.scripture_topics`/`scripture_cards` ([PastoralScripturesSeedData.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/PastoralScripturesSeedData.cs)) y los 3 videos devocionales base en `pastoral.care_videos`. En producción requiere `Database:AutoMigrateOnStartup = true` para ejecutarse.
3. **[DevelopmentCorpusSeeder.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/DevelopmentCorpusSeeder.cs):** se ejecuta en `Development` o en producción cuando `Database:AutoMigrateOnStartup = true` y `Database:SeedInitialCorpus = true`, para poblar de forma idempotente la serie `Navidad en Cristo`, los 5 sermones y transmisiones base y el evento `Primer Servicio del Año 2027` si sus tablas están vacías.
