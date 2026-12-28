# Módulo Donaciones (Interfaz Pública y Consola de Tesorería)

## 1. Vista Pública (`/donaciones`)

Implementada de forma aislada en `frontend/src/app/features/donations/` con lazy loading desde [app.routes.ts](../../frontend/src/app/app.routes.ts) y enlazada en el menú principal desde [top-navbar.presets.ts](../../frontend/src/app/shared/components/top-navbar/top-navbar.presets.ts):

- **Hero editorial ([donations-hero.component.ts](../../frontend/src/app/features/donations/components/donations-hero.component.ts)):** fundamento bíblico (2 Corintios 9:7) y anclas directas a canales oficiales y destinos de ofrenda.
- **Tarjetas de transferencia bancaria + QR ([donation-channel-card.component.ts](../../frontend/src/app/features/donations/components/donation-channel-card.component.ts)):** copia rápida individual (número de cuenta, titular, NIT/documento), copia consolidada de todos los datos, contenedor QR siempre sobre fondo blanco puro (`#ffffff`) incluso en modo oscuro para lectura fiable con cámara, modal de ampliación y descarga directa.
- **Destinos de ofrenda ([donation-funds-grid.component.ts](../../frontend/src/app/features/donations/components/donation-funds-grid.component.ts)):** descripción de cada fondo y copia rápida del concepto sugerido para la referencia bancaria.
- **Preguntas frecuentes ([donation-faq.component.ts](../../frontend/src/app/features/donations/components/donation-faq.component.ts)):** acordeón accesible (`aria-expanded`).

## 2. Consola Administrativa (`/donations`)

Implementada en `frontend/src/app/features/donations-admin/`, montada dentro de `MainShellComponent` bajo `authGuard` y `permissionGuard([PERMISSIONS.donations.catalogRead, PERMISSIONS.donations.catalogManage])`:

- **Pestañas de gestión ([donations-workspace.page.ts](../../frontend/src/app/features/donations-admin/pages/donations-workspace.page.ts)):** Canales y QR, Fondos de Ofrenda y Preguntas Frecuentes.
- **Formulario de canales ([donation-channel-form.component.ts](../../frontend/src/app/features/donations-admin/components/donation-channel-form.component.ts)):** soporte para carga multipart de imagen QR con conversión WebP y vista previa inmediata.
