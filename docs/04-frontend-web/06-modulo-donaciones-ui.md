# Módulo Donaciones (Interfaz Pública y Consola de Tesorería)

## 1. Vista Pública (`/donaciones`)

Implementada de forma aislada en `frontend/src/app/features/donations/` con lazy loading desde [app.routes.ts](../../frontend/src/app/app.routes.ts) y enlazada en el menú principal desde [top-navbar.presets.ts](../../frontend/src/app/shared/components/top-navbar/top-navbar.presets.ts):

- **Apertura tipográfica sin imagen ([donations-hero.component.ts](../../frontend/src/app/features/donations/components/donations-hero.component.ts)):** encabezado editorial sereno con propósito y fundamento bíblico (`2 Corintios 9:7`), sin imagen superior ni botones de anclaje redundantes para dar acceso inmediato a los datos de transferencia.
- **Canales de transferencia bancaria + QR ([donation-channel-card.component.ts](../../frontend/src/app/features/donations/components/donation-channel-card.component.ts)):** superficie limpia sin cajas anidadas; filas planas separadas por divisores sutiles con acciones textuales de copia individual, botón pill consolidado (`Copiar todos los datos`), columna QR con fondo blanco puro (`#ffffff`) incluso en modo oscuro, modal de ampliación con cierre SVG limpio y descarga directa.
- **Destinos de ofrenda ([donation-funds-grid.component.ts](../../frontend/src/app/features/donations/components/donation-funds-grid.component.ts)):** grilla editorial abierta en 3 columnas (PC) con divisores superiores sutiles, referencia bíblica, descripción y copia rápida del concepto sugerido.
- **Preguntas frecuentes ([donation-faq.component.ts](../../frontend/src/app/features/donations/components/donation-faq.component.ts)):** layout en 2 columnas en PC (cabecera izquierda `sticky`), acordeón accesible (`aria-expanded`) con transición CSS Grid (`grid-template-rows: 0fr -> 1fr`) e icono SVG `+` rotatorio (`45deg`).

## 2. Consola Administrativa (`/donations`)

Implementada en `frontend/src/app/features/donations-admin/`, montada dentro de `MainShellComponent` bajo `authGuard` y `permissionGuard([PERMISSIONS.donations.catalogRead, PERMISSIONS.donations.catalogManage])`:

- **Pestañas de gestión ([donations-workspace.page.ts](../../frontend/src/app/features/donations-admin/pages/donations-workspace.page.ts)):** Canales y QR, Fondos de Ofrenda y Preguntas Frecuentes.
- **Formulario de canales ([donation-channel-form.component.ts](../../frontend/src/app/features/donations-admin/components/donation-channel-form.component.ts)):** soporte para carga multipart de imagen QR con conversión WebP y vista previa inmediata.
