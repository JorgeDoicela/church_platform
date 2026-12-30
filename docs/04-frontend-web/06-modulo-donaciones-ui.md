# Módulo Donaciones (Interfaz Pública y Consola de Tesorería)

## 1. Vista Pública (`/donaciones`)

Implementada de forma aislada en `frontend/src/app/features/donations/` con lazy loading desde [app.routes.ts](../../frontend/src/app/app.routes.ts) y enlazada en el menú principal desde [top-navbar.presets.ts](../../frontend/src/app/shared/components/top-navbar/top-navbar.presets.ts):

- **Protección contra indexación ([donations.page.ts](../../frontend/src/app/features/donations/pages/donations.page.ts)):** actualiza dinámicamente `<meta name="robots" content="noindex, nofollow">` mientras la ruta `/donaciones` está montada y restaura `index, follow` al destruirse el componente.
- **Apertura tipográfica sin imagen ([donations-hero.component.ts](../../frontend/src/app/features/donations/components/donations-hero.component.ts)):** encabezado editorial sereno con propósito y fundamento bíblico (`2 Corintios 9:7`), sin imagen superior ni botones de anclaje redundantes.
- **Compuerta anti-bots con Cloudflare Turnstile ([donation-verification-gate.component.ts](../../frontend/src/app/features/donations/components/donation-verification-gate.component.ts)):** cuando el backend indica `requiresVerification = true`, los canales y códigos QR permanecen ocultos hasta que el visitante completa el widget explícito de Turnstile (`action: 'donations_reveal'`, carga diferida del script oficial solo en esta vista y re-renderizado reactivo ante cambios de tema claro/oscuro) y presiona *"Ver QR de donación"*. Ante un fallo en el backend reinicia el widget automáticamente; ante expiración o error del widget limpia el token y habilita el botón *"Reiniciar verificación"*.
- **Canales de transferencia bancaria + QR ([donation-channel-card.component.ts](../../frontend/src/app/features/donations/components/donation-channel-card.component.ts)):** superficie limpia sin cajas anidadas; soporta modo **solo QR** (omite la grilla de cuenta/titular/documento y el botón de copia cuando esos campos están vacíos), columna QR con fondo blanco puro (`#ffffff`) incluso en modo oscuro, modal de ampliación y descarga directa.
- **Destinos de ofrenda ([donation-funds-grid.component.ts](../../frontend/src/app/features/donations/components/donation-funds-grid.component.ts)):** grilla editorial abierta en 3 columnas (PC) con divisores superiores sutiles, referencia bíblica, descripción y copia rápida del concepto sugerido.
- **Preguntas frecuentes ([donation-faq.component.ts](../../frontend/src/app/features/donations/components/donation-faq.component.ts)):** layout en 2 columnas en PC (cabecera izquierda `sticky`), acordeón accesible (`aria-expanded`) con transición CSS Grid (`grid-template-rows: 0fr -> 1fr`) e icono SVG `+` rotatorio (`45deg`).

## 2. Consola Administrativa (`/donations`)

Implementada en `frontend/src/app/features/donations-admin/`, montada dentro de `MainShellComponent` bajo `authGuard` y `permissionGuard([PERMISSIONS.donations.catalogRead, PERMISSIONS.donations.catalogManage])`:

- **Pestañas de gestión ([donations-workspace.page.ts](../../frontend/src/app/features/donations-admin/pages/donations-workspace.page.ts)):** Canales y QR, Fondos de Ofrenda y Preguntas Frecuentes.
- **Formulario de canales ([donation-channel-form.component.ts](../../frontend/src/app/features/donations-admin/components/donation-channel-form.component.ts)):** moneda por defecto `USD`, campos `accountNumber`, `accountHolderName` y `accountHolderDocument` opcionales para modo solo-QR, carga multipart de imagen QR convertida a WebP y vista previa mediante `URL.createObjectURL` al subir un archivo nuevo o `qrPreviewUrl` firmada al editar un canal existente (compatible con el bloqueo `404` de `/images/uploads/donations/` en Nginx).
