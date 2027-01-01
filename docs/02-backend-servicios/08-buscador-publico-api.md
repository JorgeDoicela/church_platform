# Buscador Público Multi-Dominio (API)

El módulo `Search` expone búsqueda unificada sobre el contenido público de la plataforma desde PostgreSQL (`unaccent`, `to_tsvector('spanish', ...)` con búsqueda por prefijo y `pg_trgm` `word_similarity` para tolerancia a errores tipográficos).

## 1. Endpoints Públicos (`/api/public/search`)

Implementados en [PublicSearchController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Search/PublicSearchController.cs) y orquestados por [PublicSearchService.cs](../../backend/src/ChurchPlatform.Application/Search/Services/PublicSearchService.cs):

| Método | Ruta | Acceso | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/public/search?q={term}&scope={scope}&limit={n}` | Anónimo · `OutputCache` (`60 s`, `VaryByQuery("q","scope","limit")`) · Rate Limit `public-search` | Ejecuta búsqueda unificada sobre los dominios públicos y devuelve `PublicSearchResponse` con totales y resultados rankeados por relevancia. | `200`, `400` |
| `GET` | `/api/public/search/suggestions` | Anónimo · `OutputCache` (`60 s`) · Rate Limit `public-search` | Devuelve `PublicSearchSuggestionsResponse` para el estado inicial del buscador: transmisión activa o programada (`liveHighlight`), hasta 3 actividades próximas (`upcomingEvents`) y temas/libros bíblicos frecuentes (`popularTopics`). | `200` |

### Parámetro `scope`

Valores aceptados: `all` (por defecto), `sermons`, `series`, `events`, `schedules`, `broadcasts`, `donations`. Cualquier otro valor responde `400 Bad Request` (`ProblemDetails`, código `Search.InvalidScope`).

## 2. Dominios Indexados y Privacidad

Implementados en [PublicSearchRepository.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/Repositories/PublicSearchRepository.cs) con índices GIN creados en `AddPublicSearchIndexes` y `ExpandPublicSearchIndexes`:

| Dominio | Tabla PostgreSQL | Filtro público | Campos indexados |
| :--- | :--- | :--- | :--- |
| Sermones | `sermons.sermons` | `Status = 'Published'` | Título, pasaje bíblico, libro bíblico, predicador, resumen, frase clave, tags y serie asociada. |
| Series | `sermons.sermon_series` | `Status IN ('Active', 'Completed')` | Título, rango bíblico, descripción y conteo de sermones publicados. |
| Eventos | `events.church_events` | `Status = 'Published'` | Título, ubicación y descripción, priorizando eventos próximos (`EventDate >= CURRENT_DATE`). |
| Horarios | `schedules.service_schedules` | `IsActive = TRUE` | Título, etiqueta, día de la semana en español, modalidad (`presencial`, `en linea`, `hibrido`), lugar, descripción y nota de audiencia. |
| Transmisiones | `broadcasting.live_broadcasts` | `Status IN ('Live', 'Scheduled', 'Ended')` | Título, predicador, pasaje, serie y descripción, priorizando transmisiones `Live` y `Scheduled`. |
| Donaciones | `donations.donation_funds` y `donations.donation_faqs` | `IsActive = TRUE` | Destinos de ofrenda y preguntas frecuentes. **Excluye cuentas bancarias y datos de titulares** por privacidad. |

## 3. Invalidación de Caché

La política `OutputCachePolicies.PublicSearch` en [Program.cs](../../backend/src/ChurchPlatform.Api/Program.cs) está etiquetada con `public-search`, `public-sermons`, `public-events`, `public-schedules`, `public-broadcasts`, `public-donations` y `public-pastoral`, garantizando invalidación automática ante cualquier publicación o edición desde los paneles administrativos.
