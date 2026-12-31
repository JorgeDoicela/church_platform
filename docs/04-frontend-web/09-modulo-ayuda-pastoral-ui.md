# Frontend Web: Módulo de Ayuda y Cuidado Pastoral (`/ayuda` y `/pastoral-care`)

Documenta la experiencia pública de ayuda espiritual y acompañamiento confidencial en `/ayuda` y `/ayuda/:slug`, así como la consola administrativa aislada en `/pastoral-care`.

---

## 1. Feature Pública `care` (`/ayuda` y `/ayuda/:slug`)

Ubicada en [frontend/src/app/features/care](../../frontend/src/app/features/care) con carga diferida (`CARE_ROUTES`):

| Archivo | Responsabilidad |
| :--- | :--- |
| [care-hub.page.ts](../../frontend/src/app/features/care/pages/care-hub.page.ts) | Portada `/ayuda` con apertura tipográfica serena, bloque destacado del Evangelio (*¿Cómo ser salvo?*), catálogo de guías filtrable por categoría y sección `#acompanamiento`. |
| [care-guide-detail.page.ts](../../frontend/src/app/features/care/pages/care-guide-detail.page.ts) | Vista de lectura `/ayuda/:slug` con `MarkdownContentComponent`, versículos ancla destacados, oración guiada, sermones relacionados y CTA prellenado hacia el formulario confidencial. |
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

- **Pestaña Solicitudes confidenciales** (visible solo con `pastoral:requests:read`): bandeja privada (`CareRequestsInboxComponent`) con filtros por estado, lectura completa del mensaje, cambio de estado de seguimiento y notas internas privadas.
- **Pestaña Guías bíblicas** (visible con `pastoral:guides:read`): listado, publicación/borrador, eliminación y editor Markdown (`CareGuideEditorComponent`) con soporte de versículos ancla, oración guiada y bandera de aviso de crisis.
