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
    participant LLM as GroqChatClient

    U->>W: Envía pregunta o prompt rápido
    W->>API: POST /api/public/assistant/chat/stream (SSE)
    API->>SVC: PrepareStreamAsync(request, fingerprint)
    SVC->>CTX: GetContextAsync()
    alt Caché vencida (> 3 min)
        CTX->>DB: Horarios, Eventos, Donaciones, Lives, Sermones
        DB-->>CTX: Datos públicos activos
    end
    CTX-->>SVC: Prompt de sistema estructurado (v2)
    SVC->>LLM: StreamCompleteAsync(system + historial + pregunta)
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

- **Límites y protección:** máximo `600` caracteres por mensaje de usuario, límite de mensajes por conversación definido en [AssistantConversation.cs](../../backend/src/ChurchPlatform.Domain/Assistant/AssistantConversation.cs), hash de sesión anónimo con sal (`IAnalyticsSaltProvider`) sobre la IP real (`CF-Connecting-IP` detrás de Cloudflare) y rate limiting encadenado en dos capas (`public-assistant`: **10 req / 5 min** + **30 req / 24 h** por IP).
- **Resiliencia y failover automático de modelos (`GroqChatClient`):** implementado en [GroqChatClient.cs](../../backend/src/ChurchPlatform.Infrastructure/Assistant/GroqChatClient.cs) y [GroqOptions.cs](../../backend/src/ChurchPlatform.Infrastructure/Assistant/GroqOptions.cs). Ante `429 TooManyRequests`, `Timeout` o indisponibilidad `5xx` en el modelo principal (`openai/gpt-oss-20b`), cambia automáticamente antes de emitir tokens al siguiente modelo configurado en `Groq:FallbackModels` (`openai/gpt-oss-120b` y `qwen/qwen3.8-27b`), triplicando la cuota gratuita efectiva por organización sin requerir múltiples cuentas.

---

## 3. Proveedor de Contexto en Caché (`CachedAssistantContextProvider`)

Implementado en [CachedAssistantContextProvider.cs](../../backend/src/ChurchPlatform.Infrastructure/Assistant/CachedAssistantContextProvider.cs) con clave `assistant:church-context:v2` y TTL de `3 minutos`:

| Fuente | Tipo | Datos incluidos |
| :--- | :--- | :--- |
| Identidad institucional | Estática en código | Misión y Visión oficial de IBSS con concordancia bíblica, Pastor Principal (`Pastor Adrián Muñoz`), resumen de Declaración de Fe (6 artículos), ministerios semanales, 11 referencias geográficas alrededor del templo, guía de primera visita y rutas públicas (`/`, `/conocenos`, `/sermones`, `/visitanos`, `/envivo`, `/donaciones`). |
| `IServiceScheduleRepository` | Base de datos (tiempo real) | Horarios semanales activos (`ListActivePublicAsync`). |
| `IChurchEventRepository` | Base de datos (tiempo real) | Próximos 5 eventos públicos a partir de la fecha local de Ecuador (`UTC-5`). |
| `IDonationChannelRepository`, `IDonationFundRepository`, `IDonationFaqRepository` | Base de datos (tiempo real) | Canales oficiales activos de transferencia/QR, destinos de ofrenda con concepto sugerido y preguntas frecuentes de donaciones. |
| `ILiveBroadcastRepository` | Base de datos (tiempo real) | Transmisión activa en vivo o próxima transmisión programada. |
| `ISermonRepository` | Base de datos (tiempo real) | Últimos 5 sermones públicos publicados con predicador, fecha, pasaje y ruta. |

---

## 4. Integración Frontend

| Archivo | Responsabilidad |
| :--- | :--- |
| [public-assistant.service.ts](../../frontend/src/app/shared/assistant/public-assistant.service.ts) | Cliente SSE con Signals (`messages`, `isSending`, `isAwaitingFirstToken`, `feedback`, `remainingMessages`), clasificación tipada de fallbacks (`rate_limited`, `service_busy`, `network`, `validation`), reintento (`retryLastMessage`) y sugerencias rápidas (`ASSISTANT_QUICK_PROMPTS`). |
| [assistant-widget.component.ts](../../frontend/src/app/shared/components/assistant-widget/assistant-widget.component.ts) | Botón flotante y panel conversacional global con renderizado Markdown, manejo de teclado (`Enter`/`Escape`), tarjeta de fallback amable con accesos directos (`/visitanos`, `/sermones`, `/donaciones`, `contacto@ibss-ec.com`) y botón de reintento. |
| [public-assistant.service.spec.ts](../../frontend/src/app/shared/assistant/public-assistant.service.spec.ts) | Pruebas unitarias Vitest del cliente SSE, rollback ante errores, clasificación de `429`/`service_busy` y reintento automático. |
