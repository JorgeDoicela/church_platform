# Asistente Virtual Público (API, Contexto Dinámico y Widget UI)

Documenta el asistente conversacional público de **Church Platform**, su arquitectura de contexto en caché conectado a PostgreSQL, los endpoints de streaming SSE y su integración en el frontend Angular 21.

---

## 1. Arquitectura y Flujo de Datos

```mermaid
sequenceDiagram
    participant U as Visitante (Angular)
    participant W as AssistantWidgetComponent
    participant API as PublicAssistantController
    participant SVC as AssistantService
    participant CTX as CachedAssistantContextProvider
    participant DB as PostgreSQL 17
    participant LLM as FailoverAssistantChatClient

    U->>W: Envía pregunta
    W->>API: POST /api/public/assistant/chat/stream (SSE)
    API->>SVC: PrepareStreamAsync(request, fingerprint)
    SVC->>CTX: GetContextAsync()
    alt Caché vencida (> 3 min)
        CTX->>DB: Horarios, Eventos, Donaciones, Lives, Sermones
        DB-->>CTX: Datos públicos activos
    end
    CTX-->>SVC: Prompt de sistema estructurado (v6)
    SVC->>LLM: StreamCompleteAsync(system + historial + pregunta)
    Note over LLM: Failover en cadena: Groq -> Gemini -> Cloudflare -> DeepSeek
    LLM-->>W: Eventos SSE (delta / done)
    SVC->>DB: Persiste conversación y mensajes (sesión hasheada)
```

---

## 2. Endpoints REST Públicos

Implementados en [PublicAssistantController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Assistant/PublicAssistantController.cs):

| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `POST` | `/api/public/assistant/chat` | Respuesta síncrona completa (`AssistantChatResponseDto`). |
| `POST` | `/api/public/assistant/chat/stream` | Respuesta incremental por Server-Sent Events (`text/event-stream`) con eventos `delta`, `done` y `error`. |

- **Límites y protección:** máximo `600` caracteres por mensaje de usuario, ventana de historial de los últimos `12` mensajes en el prompt (`AssistantService`), límite total de mensajes por conversación definido en [AssistantConversation.cs](../../backend/src/ChurchPlatform.Domain/Assistant/AssistantConversation.cs), hash de sesión anónimo con sal (`IAnalyticsSaltProvider`) sobre la IP real (`CF-Connecting-IP` detrás de Cloudflare) y rate limiting encadenado en dos capas (`public-assistant`: **10 req / 5 min** + **30 req / 24 h** por IP).
- **Resiliencia multi-proveedor y failover en dos niveles (`FailoverAssistantChatClient`):** implementado en [FailoverAssistantChatClient.cs](../../backend/src/ChurchPlatform.Infrastructure/Assistant/FailoverAssistantChatClient.cs) sobre un transporte OpenAI-compatible reutilizable ([OpenAiCompatibleChatTransport.cs](../../backend/src/ChurchPlatform.Infrastructure/Assistant/OpenAiCompatibleChatTransport.cs)).
  - **Nivel 1 (por modelo dentro del mismo proveedor):** ante `429 TooManyRequests`, `Timeout` o indisponibilidad `5xx` antes de emitir tokens, cada proveedor recorre su cadena `Model` + `FallbackModels`. Si un proveedor responde `401 Unauthorized` o `403 Forbidden` (`AuthenticationFailed`), cortocircuita los modelos restantes de ese proveedor para evitar llamadas inútiles y cede el turno de inmediato al siguiente proveedor.
  - **Nivel 2 (entre proveedores):** recorre `AssistantProviders:ProviderOrder` (por defecto `Groq` -> `Gemini` -> `Cloudflare` -> `DeepSeek`), omitiendo automáticamente cualquier proveedor sin credenciales válidas (`IsConfigured == false`) y cambiando de proveedor de forma transparente si el anterior falla antes del primer token. Si el stream ya emitió texto al cliente y se interrumpe a mitad, no conmuta de proveedor para evitar respuestas mezcladas.
  - **Timeouts de red:** los 4 `HttpClient` LLM (`GroqApi`, `GeminiApi`, `CloudflareAiApi`, `DeepSeekApi`) usan `SocketsHttpHandler` con `ConnectTimeout = 5 s` y `PooledConnectionLifetime = 2 min`.

| Proveedor | Clase | Endpoint base OpenAI-compatible | Modelo principal / respaldos por defecto |
| :--- | :--- | :--- | :--- |
| `Groq` | [GroqChatProvider.cs](../../backend/src/ChurchPlatform.Infrastructure/Assistant/GroqChatProvider.cs) | `https://api.groq.com/openai/v1/` | `openai/gpt-oss-20b` -> `openai/gpt-oss-120b`, `qwen/qwen3.8-27b` |
| `Gemini` | [GeminiChatProvider.cs](../../backend/src/ChurchPlatform.Infrastructure/Assistant/GeminiChatProvider.cs) | `https://generativelanguage.googleapis.com/v1beta/openai/` | `gemini-3.5-flash-lite` -> `gemini-3.1-flash-lite`, `gemini-3.6-flash` (`reasoning_effort: minimal`) |
| `Cloudflare` | [CloudflareAiChatProvider.cs](../../backend/src/ChurchPlatform.Infrastructure/Assistant/CloudflareAiChatProvider.cs) | `https://api.cloudflare.com/client/v4/accounts/{AccountId}/ai/v1/` | `@cf/mistralai/mistral-small-3.1-24b-instruct` -> `@cf/meta/llama-4-scout-17b-16e-instruct`, `@cf/meta/llama-3.1-8b-instruct-fast` |
| `DeepSeek` | [DeepSeekChatProvider.cs](../../backend/src/ChurchPlatform.Infrastructure/Assistant/DeepSeekChatProvider.cs) | `https://api.deepseek.com/` | `deepseek-chat` |

---

## 3. Proveedor de Contexto en Caché (`CachedAssistantContextProvider`)

Implementado en [CachedAssistantContextProvider.cs](../../backend/src/ChurchPlatform.Infrastructure/Assistant/CachedAssistantContextProvider.cs) con clave `assistant:church-context:v6` y TTL de `3 minutos`. Combina reglas estrictas de información institucional (sin inventar datos ni entregar números de cuenta o teléfonos) con directrices de acompañamiento espiritual (empatía, consulta del nombre del visitante, citas bíblicas pertinentes en Reina-Valera 1960 e invitación a acercarse a Dios, la Biblia, `/ayuda` y la iglesia local):

| Fuente | Tipo | Datos incluidos |
| :--- | :--- | :--- |
| Identidad institucional | Estática en código | Misión y Visión oficial de IBSS con concordancia bíblica, Pastor Principal (`Pastor Adrián Muñoz`), resumen de Declaración de Fe (6 artículos), ministerios semanales, 11 referencias geográficas alrededor del templo, guía de primera visita, protocolo de orientación ante crisis severas (`ECU 911` / `MSP 171 opción 6`) y rutas públicas (`/`, `/conocenos`, `/sermones`, `/visitanos`, `/envivo`, `/ayuda`, `/donaciones`). |
| `IServiceScheduleRepository` | Base de datos (tiempo real) | Horarios semanales activos (`ListActivePublicAsync`). |
| `IChurchEventRepository` | Base de datos (tiempo real) | Próximos 5 eventos públicos a partir de la fecha local de Ecuador (`UTC-5`). |
| `IDonationChannelRepository`, `IDonationFundRepository`, `IDonationFaqRepository` | Base de datos (tiempo real) | Canales oficiales activos de transferencia/QR, destinos de ofrenda con concepto sugerido y preguntas frecuentes de donaciones. |
| `ILiveBroadcastRepository` | Base de datos (tiempo real) | Transmisión activa en vivo o próxima transmisión programada. |
| `ISermonRepository` | Base de datos (tiempo real) | Últimos 5 sermones públicos publicados con predicador, fecha, pasaje y ruta. |
| `ICareGuideRepository` | Base de datos (tiempo real) | Guías bíblicas publicadas en `/ayuda/:slug` con categoría, título y resumen para acompañamiento espiritual y situaciones difíciles. |

---

## 4. Integración Frontend

| Archivo | Responsabilidad |
| :--- | :--- |
| [public-assistant.service.ts](../../frontend/src/app/shared/assistant/public-assistant.service.ts) | Cliente SSE con Signals (`messages`, `isSending`, `isAwaitingFirstToken`, `feedback`, `remainingMessages`), clasificación tipada de fallbacks (`rate_limited`, `service_busy`, `network`, `validation`) y reintento (`retryLastMessage`). |
| [assistant-widget.component.ts](../../frontend/src/app/shared/components/assistant-widget/assistant-widget.component.ts) | Botón flotante y panel conversacional global con renderizado Markdown, manejo de teclado (`Enter`/`Escape`), tarjeta de fallback amable con accesos directos (`/visitanos`, `/sermones`, `/donaciones`, `contacto@ibss-ec.com`) y botón de reintento. |
| [public-assistant.service.spec.ts](../../frontend/src/app/shared/assistant/public-assistant.service.spec.ts) | Pruebas unitarias Vitest del cliente SSE, rollback ante errores, clasificación de `429`/`service_busy` y reintento automático. |
