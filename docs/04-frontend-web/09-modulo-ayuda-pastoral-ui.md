# Frontend Web: Módulo de Ayuda y Cuidado Pastoral (`/ayuda` y `/pastoral-care`)

Documenta la experiencia pública de ayuda espiritual y acompañamiento confidencial en `/ayuda` y `/ayuda/:slug`, así como la consola administrativa aislada en `/pastoral-care`.

---

## 1. Feature Pública `care` (`/ayuda` y `/ayuda/:slug`)

Ubicada en [frontend/src/app/features/care](../../frontend/src/app/features/care) con carga diferida (`CARE_ROUTES`):

| Archivo | Responsabilidad |
| :--- | :--- |
| [care-hub.page.ts](../../frontend/src/app/features/care/pages/care-hub.page.ts) | Portada `/ayuda` con hero fotográfico adaptativo (`CareHeroComponent`), bloque destacado *¿Cómo ser salvo?*, tarjetas 3D dinámicas por situación (`ScripturesByMoodComponent`), catálogo de guías, sección `#devocionales` (`CareVideosSectionComponent`) y formulario confidencial `#acompanamiento`. |
| [care-guide-detail.page.ts](../../frontend/src/app/features/care/pages/care-guide-detail.page.ts) | Vista de lectura `/ayuda/:slug` en 2 columnas (`1200px`) con `BreadcrumbComponent`, `MarkdownContentComponent`, panel sticky de versículos ancla, oración guiada, videos devocionales relacionados y sermones relacionados. |
| [scriptures-by-mood.component.ts](../../frontend/src/app/features/care/components/scriptures-by-mood.component.ts) | Tarjetas 3D dinámicas desde PostgreSQL con frente de versículo RVR1960 y reverso con reflexión *Para hoy*, *Oración breve* y copia al portapapeles. |
| [care-videos-section.component.ts](../../frontend/src/app/features/care/components/care-videos-section.component.ts) | Grilla de videos devocionales con modal reproductor embebido (`16:9` y `9:16` para YouTube/Shorts/Vimeo/TikTok) y enlace directo a la red social para Instagram/Facebook. |
| [care-request-form.component.ts](../../frontend/src/app/features/care/components/care-request-form.component.ts) | Formulario confidencial con selección de motivo, opción de anonimato, preferencia de contacto, prioridad urgente e integración explícita de Cloudflare Turnstile (`action: "pastoral_care_request"`). |
| [crisis-support-notice.component.ts](../../frontend/src/app/features/care/components/crisis-support-notice.component.ts) | Aviso sobrio de emergencias médicas que aclara el alcance pastoral e informa líneas oficiales en Ecuador (`ECU 911` y `MSP 171 opción 6`). |
| [public-care-api.service.ts](../../frontend/src/app/features/care/services/public-care-api.service.ts) | Cliente HTTP hacia `/api/public/pastoral`. |

### Integración en Navegación, Portada, Buscador y Asistente
- **Navbar y Footer:** enlace `Ayuda` (`/ayuda`) agregado en `top-navbar.presets.ts` y `public-footer.component.ts`.
- **Portada (`/`):** tercera tarjeta *¿Necesitas ayuda?* añadida en `DEFAULT_LANDING_CONTENT.involvementCards`.
- **Buscador Global:** entradas indexadas en `site-search-index.data.ts` para búsquedas como depresión, ansiedad, duelo, cómo ser salvo, oración y consejería.
- **Asistente Virtual:** `CachedAssistantContextProvider` (`v6`) inyecta las guías publicadas y las rutas `/ayuda`, `/ayuda/como-ser-salvo` y `/ayuda#acompanamiento`.

---

## 2. Feature Administrativa `pastoral-admin` (`/pastoral-care`)

Ubicada en [frontend/src/app/features/pastoral-admin](../../frontend/src/app/features/pastoral-admin) bajo `MainShellComponent`, protegida por `permissionGuard` con permisos `pastoral:*`:

- **Pestaña Solicitudes confidenciales** (visible solo con `pastoral:requests:read` en ministerio `pastoral`): bandeja privada (`CareRequestsInboxComponent`) con filtros por estado, lectura completa del mensaje, cambio de estado de seguimiento y notas internas privadas.
- **Pestaña Guías bíblicas** (visible con `pastoral:guides:read`): listado, publicación/borrador, eliminación y editor Markdown (`CareGuideEditorComponent`).
- **Pestaña Versículos y tarjetas 3D** (visible con `pastoral:guides:read`): gestión completa de temas y tarjetas 3D (`ScriptureTopicsManagerComponent`).
- **Pestaña Videos devocionales** (visible con `pastoral:guides:read`): gestión de videos con detección automática de enlace, formato `9:16`/`16:9` y subida de portada WebP (`CareVideosManagerComponent`).
