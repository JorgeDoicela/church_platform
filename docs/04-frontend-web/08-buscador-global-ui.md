# Buscador Global del Portal Público (UI)

El buscador global permite a los visitantes localizar contenido en vivo, sermones, series bíblicas, eventos, horarios de culto, transparencia de donaciones y secciones institucionales desde cualquier vista pública.

## 1. Arquitectura de Componentes

Ubicado en `frontend/src/app/shared/search/` y `frontend/src/app/shared/components/global-search/`:

| Archivo | Responsabilidad |
| :--- | :--- |
| [global-search.service.ts](../../frontend/src/app/shared/search/global-search.service.ts) | Orquesta búsqueda híbrida: `Fuse.js` local (tolerante a acentos y errores tipográficos sobre [site-search-index.data.ts](../../frontend/src/app/shared/search/site-search-index.data.ts)) + `GET /api/public/search` con debounce (`220 ms`), caché en memoria (LRU de 30 entradas), carga perezosa de `GET /api/public/search/suggestions`, filtros por categoría (`activeScope`) e historial reciente en `localStorage`. |
| [global-search-modal.component.ts](../../frontend/src/app/shared/components/global-search/global-search-modal.component.ts) | Contenedor del panel desplegable, gestión de foco, atajos globales (`Ctrl+K` / `Cmd+K` y `/`), navegación por teclado unificada (`ArrowUp`, `ArrowDown`, `Home`, `End`, `Enter`, `Escape`) y barra de pestañas de filtro (`role="tablist"`). |
| [global-search-discovery.component.ts](../../frontend/src/app/shared/components/global-search/global-search-discovery.component.ts) | Estado inicial (antes de escribir): transmisión en directo o próxima destacada (si existe) y enlaces rápidos. |
| [global-search-results.component.ts](../../frontend/src/app/shared/components/global-search/global-search-results.component.ts) | Presentación agrupada de resultados multi-dominio con resaltado de coincidencias (`<mark>`), estados de carga, error con reintento (sin bloquear resultados locales) y estado vacío. |

## 2. Destinos de Navegación por Tipo de Resultado

| Categoría | Ruta de destino |
| :--- | :--- |
| Transmisión en vivo / Replay | `/envivo/:slug` |
| Sermón | `/sermones/:slug` (y enlace de catálogo `/sermones?search=:query`) |
| Serie bíblica | `/sermones?series=:slug` |
| Evento / Actividad | `/#eventos` |
| Horario de culto | `/visitanos` (o `/envivo` si es modalidad `Online` con transmisión) |
| Destino de ofrenda / FAQ | `/donaciones#destinos-ofrenda` o `/donaciones#preguntas-frecuentes` |
| Sección institucional | Ruta y fragmento definidos en `PUBLIC_SITE_SEARCH_INDEX` |
