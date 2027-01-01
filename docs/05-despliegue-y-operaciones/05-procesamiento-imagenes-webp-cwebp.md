# Procesamiento de Imágenes WebP con `cwebp` (`libwebp`)

Este documento especifica el funcionamiento, la justificación técnica, la instalación (en servidor Linux de producción y en entorno local Windows) y el diagnóstico del pipeline de conversión automática de imágenes a formato WebP en **Church Platform**.

---

## 1. Arquitectura y Flujo de Conversión

Toda subida de imágenes públicas desde el panel administrativo pasa por [PublicWebpImageStorageService.cs](../../backend/src/ChurchPlatform.Infrastructure/Storage/PublicWebpImageStorageService.cs) (`IPublicImageStorageService`), que invoca el binario nativo `cwebp` (del paquete oficial `libwebp`).

### Categorías habilitadas

| Categoría | Módulo consumidor | Ruta relativa resultante |
| :--- | :--- | :--- |
| `sermons` | Portadas de sermones | `/images/uploads/sermons/YYYY/MM/<slug>-<id>.webp` |
| `series` | Portadas de series bíblicas | `/images/uploads/series/YYYY/MM/<slug>-<id>.webp` |
| `events` | Portadas de actividades | `/images/uploads/events/YYYY/MM/<slug>-<id>.webp` |
| `ministries` | Portadas de ministerios y espacios semanales (`/conocenos`) | `/images/uploads/ministries/YYYY/MM/<slug>-<id>.webp` |
| `donations` | Códigos QR de donación (servidos únicamente vía endpoint firmado HMAC) | `/images/uploads/donations/YYYY/MM/<slug>-<id>.webp` |
| `pastoral` | Portadas de videos devocionales de Cuidado Pastoral (`/ayuda`) | `/images/uploads/pastoral/YYYY/MM/<slug>-<id>.webp` |

### Pipeline interno de procesamiento

```mermaid
flowchart LR
    A["Upload multipart/form-data (<= 10 MiB)"] --> B["Lectura por streaming acotada"]
    B --> C["Validación de magic bytes (PNG / JPG / WebP)"]
    C --> D["Archivo temporal en RootPath/.tmp"]
    D --> E["Subproceso cwebp -q 82 -m 6 -mt (-resize 1600 0 si ancho > 1600px)"]
    E --> F["Movimiento atómico a RootPath/<categoria>/YYYY/MM/<slug>-<id>.webp"]
    F --> G["Limpieza garantizada en bloque finally"]
```

- **Seguridad de formato:** No confía en la extensión ni en el `Content-Type` HTTP; inspecciona los primeros 12 bytes reales del archivo (`PNG`, `JPEG` o `RIFF....WEBP`).
- **Control de dimensiones:** Lee el ancho real desde las cabeceras del archivo y solo aplica `-resize <MaxWidthPx> 0` cuando la imagen supera `PublicMedia:MaxWidthPx` (`1600` px por defecto).
- **Aislamiento y timeout:** El subproceso `cwebp` se ejecuta con `UseShellExecute = false`, sin ventana y con un timeout estricto de 30 segundos.
- **Movimiento atómico:** El directorio temporal `.tmp` vive dentro del mismo filesystem (`PublicMedia:RootPath/.tmp`) para que `File.Move` sea atómico y no copie bloques entre particiones.

---

## 2. Evaluación Técnica: Por qué `cwebp` es la Opción Recomendada para este Servidor

El servidor de producción opera en una instancia Linux de recursos acotados (1 GB RAM) con límites estrictos en `systemd` (`DOTNET_GCHeapHardLimit=256 MiB`, `MemoryHigh=320M`, `MemoryMax=480M` para `church_platform_api.service`).

| Alternativa | Huella en disco | Impacto en RAM del proceso `.NET` | Evaluación para VPS 1 GB RAM |
| :--- | :--- | :--- | :--- |
| **`cwebp` (`webp` / `libwebp`)** | ~1 MB | Nulo (proceso corto externo de ~15–35 MB liberado al instante por el kernel) | **Recomendada.** Codificador de referencia oficial de Google, cero dependencias NuGet, compatible con `NoNewPrivileges=true` y `MemoryMax=480M`. |
| `SixLabors.ImageSharp` / `SkiaSharp` (en proceso `.NET`) | Dependencia NuGet + nativos | Alto (una foto de 12 MP decodificada en RGBA ocupa ~48 MB en el Large Object Heap de .NET, sumando presión al GC bajo el límite de 256 MiB) | No recomendada para VPS de 1 GB RAM; eleva riesgo de OOM bajo cargas concurrentes. |
| `FFmpeg` | ~80–150 MB | Bajo (proceso externo) | Innecesariamente pesado si solo se requiere compresión de imágenes estáticas. |
| `ImageMagick` (`magick` / `convert`) | ~30–60 MB | Medio (proceso externo) | Mayor superficie de ataque histórica (políticas de delegados) y mayor consumo de RAM que `cwebp`. |
| `libvips` (`vipsthumbnail`) | ~15–25 MB | Muy bajo (proceso externo por streaming) | Excelente para alto volumen (cientos de imágenes por minuto o AVIF), innecesario para subidas administrativas esporádicas. |

---

## 3. Instalación y Verificación en Servidor Linux (Ubuntu / Debian — Producción)

### 3.1 Instalar el paquete `webp`

Ejecutar en el servidor por SSH:

```bash
sudo apt update
sudo apt install -y webp
```

### 3.2 Verificar binario y versión

```bash
which cwebp
cwebp -version
```

Estado verificado en producción (**Debian GNU/Linux 13 trixie**): `/usr/bin/cwebp` versión `1.5.0` (`libsharpyuv: 0.4.1`), ejecutable por `churchapp`, con `/var/lib/church_platform/uploads/ministries` aprovisionado en modo `2750` (`churchapp:www-data`).

### 3.3 Verificar permisos del directorio persistente y ejecución como `churchapp`

Confirmar que el usuario de servicio `churchapp` puede ejecutar `cwebp` y escribir en `/var/lib/church_platform/uploads`, mientras `www-data` (Nginx) mantiene acceso de lectura:

```bash
sudo mkdir -p /var/lib/church_platform/uploads
sudo chown -R churchapp:www-data /var/lib/church_platform/uploads
sudo chmod 2750 /var/lib/church_platform/uploads
sudo -u churchapp /usr/bin/cwebp -version
```

> [!NOTE]
> El modo `2750` (bit setgid `g+s`) garantiza que las subcarpetas `ministries/YYYY/MM/` y archivos `.webp` creados por `churchapp` hereden el grupo `www-data` para que Nginx pueda servirlos directamente.

### 3.4 Configuración en `/etc/church_platform/appsettings.Production.json`

Verificar que la sección `PublicMedia` esté definida (puede usar `"cwebp"` o la ruta absoluta `"/usr/bin/cwebp"`):

```json
"PublicMedia": {
  "RootPath": "/var/lib/church_platform/uploads",
  "BaseUrlPath": "/images/uploads",
  "MaxUploadBytes": 10485760,
  "MaxWidthPx": 1600,
  "WebpQuality": 82,
  "CwebpPath": "/usr/bin/cwebp"
}
```

> [!IMPORTANT]
> No es necesario reiniciar el servidor completo tras instalar `webp`. Si modificas `appsettings.Production.json`, reinicia únicamente la API:
> ```bash
> sudo systemctl restart church_platform_api
> sudo systemctl status church_platform_api --no-pager
> ```

---

## 4. Instalación en Windows (Desarrollo Local)

### Opción A: Mediante `winget` (recomendada)

Abrir PowerShell y ejecutar:

```powershell
winget install --id Google.Libwebp -e
```

Cerrar y volver a abrir la terminal, luego comprobar:

```powershell
cwebp -version
```

### Opción B: Binario oficial portable sin modificar el PATH global

1. Descargar el paquete `libwebp-<version>-windows-x64.zip` desde el repositorio oficial de Google (`https://storage.googleapis.com/downloads.webmproject.org/releases/webp/index.html`).
2. Extraer `bin\cwebp.exe` en una ruta fija, por ejemplo `C:\tools\libwebp\bin\cwebp.exe`.
3. Registrar la ruta exacta en `dotnet user-secrets` del proyecto API:

```powershell
dotnet user-secrets set "PublicMedia:CwebpPath" "C:\tools\libwebp\bin\cwebp.exe" --project backend/src/ChurchPlatform.Api
```

---

## 5. Diagnóstico de Errores Frecuentes

| Síntoma / Código de error | Causa raíz habitual | Solución |
| :--- | :--- | :--- |
| `PublicImage.EncoderUnavailable` (`500`) | `cwebp` no está instalado o no está en el `PATH` del usuario `churchapp` / terminal local. | Instalar `webp` (`apt install -y webp` / `winget install Google.Libwebp`) o configurar ruta absoluta en `PublicMedia:CwebpPath`. |
| `413 Request Entity Too Large` desde Nginx | El archivo supera `client_max_body_size` en Nginx. | Verificar `client_max_body_size 15m;` en `/etc/nginx/sites-available/church_platform` y recargar Nginx (`sudo nginx -t && sudo systemctl reload nginx`). |
| `403 Forbidden` al abrir `/images/uploads/ministries/...` | Permisos insuficientes para `www-data` en `/var/lib/church_platform/uploads`. | Reaplicar `sudo chown -R churchapp:www-data /var/lib/church_platform/uploads && sudo chmod -R g+rX /var/lib/church_platform/uploads && sudo chmod g+s /var/lib/church_platform/uploads`. |
| `Access to the path '.../.tmp' is denied` en logs de `journalctl` | `ReadWritePaths` en `church_platform_api.service` no incluye `PublicMedia:RootPath` o el dueño de la carpeta es `root`. | Verificar `ReadWritePaths=/var/lib/church_platform/uploads` en `/etc/systemd/system/church_platform_api.service` y `chown -R churchapp:www-data`. |
| `PublicImage.UnsupportedFormat` (`400`) | El archivo subido es AVIF, HEIC, SVG o un archivo renombrado que no tiene cabecera real PNG/JPG/WebP. | Convertir o exportar la imagen original como PNG, JPG o WebP antes de subirla. |
