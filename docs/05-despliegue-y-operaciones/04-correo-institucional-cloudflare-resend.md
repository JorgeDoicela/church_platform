# Correo Institucional, Transaccional y Enrutamiento (`ibss-ec.com`)

Este documento describe la arquitectura, registros DNS, credenciales, integración en backend y procedimientos operativos del sistema de correo de **Church Platform** para el dominio `ibss-ec.com`, combinando **Resend** (envío transaccional y SMTP autenticado) con **Cloudflare Email Routing** (recepción de direcciones institucionales).

---

## 1. Arquitectura de Correo

El sistema separa las responsabilidades de **envío saliente** y **recepción entrante** para operar sin costo mensual inicial, evitar conflictos de registros `MX` y garantizar entregabilidad con firma DKIM, SPF y DMARC válidas.

```mermaid
flowchart LR
    API["Church Platform API (.NET 10, AWS us-east-1)"] -->|"POST /emails (HTTPS 443, API Key backend)"| Resend["Resend (North Virginia us-east-1)"]
    GmailOut["Gmail Iglesia (Enviar como contacto@ibss-ec.com)"] -->|"SMTP SSL 465 (API Key gmail-contacto)"| Resend
    Resend -->|"DKIM + SPF en send.ibss-ec.com"| Dest["Destinatarios externos"]

    Ext["Remitentes externos"] -->|"SMTP hacia MX raíz ibss-ec.com"| CF["Cloudflare Email Routing"]
    CF -->|"Routing rule: contacto@ibss-ec.com"| GmailIn["Bandeja Gmail de la Iglesia"]
```

### Decisiones técnicas clave

1. **Región `North Virginia (us-east-1)` en Resend:** el servidor de producción de AWS Lightsail opera en la costa este de Estados Unidos. Ubicar el dominio en `us-east-1` minimiza la latencia entre la API `.NET 10` y Resend.
2. **Aislamiento de registros DNS:** Resend opera mediante registros delegados en subdominios (`send.ibss-ec.com`, `rsend.ibss-ec.com`, `resend._domainkey.ibss-ec.com`), dejando libre el registro `MX` y `SPF` de la raíz (`ibss-ec.com`) para Cloudflare Email Routing (o para una migración futura a Zoho Mail / Google Workspace).
3. **API HTTP nativa en el backend (sin `SmtpClient`):** [ResendEmailSender.cs](../../backend/src/ChurchPlatform.Infrastructure/Email/ResendEmailSender.cs) envía correos por HTTPS (`443`) usando `IHttpClientFactory`, evitando restricciones o throttling SMTP de AWS Lightsail, sin agregar paquetes NuGet externos y con soporte real de `CancellationToken`, `Idempotency-Key` y reintento acotado ante fallos transitorios (`429`, `5xx` o error de red).
4. **Separación de API Keys por principio de mínimo privilegio:** se crean dos llaves independientes con permiso `Sending access` restringido exclusivamente al dominio `ibss-ec.com`:
   - `gmail-contacto`: utilizada únicamente por el servidor SMTP configurado en Gmail.
   - `church-platform-backend`: utilizada únicamente por la API `.NET 10` en `/etc/church_platform/appsettings.Production.json`.

> [!IMPORTANT]
> No activar la opción **Receiving (Inbound)** de Resend sobre el dominio raíz `ibss-ec.com` mientras exista Cloudflare Email Routing (u otro proveedor de buzones), ya que ambos requieren controlar el registro `MX` de la raíz.

---

## 2. Registros DNS en Cloudflare (`ibss-ec.com`)

Todos los registros relacionados con correo deben permanecer en modo **DNS only (nube gris)**, nunca en modo Proxied.

| Tipo | Nombre | Contenido / Destino | Propósito | Gestionado por |
| :--- | :--- | :--- | :--- | :--- |
| `CNAME` | `send` | `send.forge.rmta.net` | Return-Path / SPF y rebote de envíos Resend | Resend (Domain Connect) |
| `CNAME` | `rsend` | `rsend.forge.rmta.net` | Enrutamiento MTA de Resend Forge | Resend (Domain Connect) |
| `TXT` | `resend._domainkey` | `p=MIGfMA0G...` (clave pública DKIM) | Firma criptográfica DKIM de correos salientes | Resend (Domain Connect) |
| `TXT` | `_dmarc` | `v=DMARC1; p=none;` | Política DMARC inicial en modo monitoreo | Manual en Cloudflare |
| `MX` | `@` (`ibss-ec.com`) | `route1/2/3.mx.cloudflare.net` | Recepción de correos entrantes `@ibss-ec.com` | Cloudflare Email Routing (Locked) |
| `TXT` | `@` (`ibss-ec.com`) | `v=spf1 include:_spf.mx.cloudflare.net ~all` | Autorización SPF en raíz para Email Routing | Cloudflare Email Routing (Locked) |

> [!NOTE]
> Una vez verificado durante varias semanas que todos los correos legítimos (transaccionales y respuestas desde Gmail) pasan DKIM y SPF sin rechazos, elevar la política DMARC en `_dmarc` de `v=DMARC1; p=none;` a `v=DMARC1; p=quarantine;` para bloquear intentos de suplantación de dominio.

---

## 3. Configuración de Resend

1. **Dominio:** `ibss-ec.com`
2. **Región:** `North Virginia (us-east-1)`
3. **Custom Return-Path:** `send`
4. **Click tracking / Open tracking:** desactivados (preserva la integridad de enlaces transaccionales de recuperación de contraseña y mejora la entregabilidad).
5. **Cuota del plan gratuito:**
   - **Envío (compartido entre backend y Gmail SMTP):** 100 correos/día y 3,000 correos/mes.
   - **Recepción (Cloudflare Email Routing):** no consume cuota de Resend.

---

## 4. Configuración de Cloudflare Email Routing (Recepción)

Ubicación en el panel de Cloudflare: `Email Service > Email Routing > ibss-ec.com`.

1. **Destination addresses:** registrar y verificar la cuenta destino (ej. la cuenta Gmail institucional).
2. **Routing rules:** crear una regla por cada dirección institucional requerida:
   - Ejemplo activo: `contacto@ibss-ec.com` -> acción `Send to an email` -> cuenta Gmail verificada.
   - Pueden agregarse direcciones adicionales (`info@ibss-ec.com`, `pastor@ibss-ec.com`, `secretaria@ibss-ec.com`) apuntando al responsable correspondiente.
3. **Catch-all:** mantener en acción `Drop` y estado `Disabled` para descartar spam dirigido a direcciones inexistentes.

---

## 5. Configuración de Gmail para Enviar como `contacto@ibss-ec.com`

En la cuenta Gmail destino (`Configuración > Ver todos los ajustes > Cuentas e importación > Enviar correo como`):

| Parámetro | Valor |
| :--- | :--- |
| Nombre | `Iglesia Bautista Soberano Señor` |
| Dirección de correo electrónico | `contacto@ibss-ec.com` |
| Tratarlo como un alias | Marcado |
| Servidor SMTP | `smtp.resend.com` |
| Puerto | `465` |
| Seguridad | `SSL` |
| Nombre de usuario | `resend` |
| Contraseña | API Key `gmail-contacto` (`re_...`) |
| Comportamiento al responder | `Responder desde la misma dirección a la que se envió el mensaje` |
| Dirección predeterminada | `contacto@ibss-ec.com` |

---

## 6. Integración en Backend (`.NET 10`)

### Componentes en `ChurchPlatform.Infrastructure`

| Archivo | Responsabilidad |
| :--- | :--- |
| [EmailOptions.cs](../../backend/src/ChurchPlatform.Infrastructure/Email/EmailOptions.cs) | Modelo de opciones `Email:*`, detección de placeholders `REPLACE_WITH_` y resolución de proveedor (`Auto`, `Resend`, `Smtp`). |
| [PasswordResetEmailTemplate.cs](../../backend/src/ChurchPlatform.Infrastructure/Email/PasswordResetEmailTemplate.cs) | Generación centralizada del asunto, cabecera `From`, cuerpo HTML y cuerpo texto plano para recuperación de contraseña. |
| [PastoralCareNotificationEmailTemplate.cs](../../backend/src/ChurchPlatform.Infrastructure/Email/PastoralCareNotificationEmailTemplate.cs) | Generación de alertas discretas de nuevas solicitudes confidenciales de Cuidado Pastoral enviadas a `Email:PastoralNotificationAddress` (por defecto `FromAddress`), omitiendo el texto privado del mensaje. |
| [ResendEmailSender.cs](../../backend/src/ChurchPlatform.Infrastructure/Email/ResendEmailSender.cs) | Implementación de `IEmailSender` sobre `POST https://api.resend.com/emails` vía `IHttpClientFactory`, con `Authorization: Bearer`, `Idempotency-Key` y reintento único con espera de 500 ms ante `429`/`5xx`/error de red. |
| [SmtpEmailSender.cs](../../backend/src/ChurchPlatform.Infrastructure/Email/SmtpEmailSender.cs) | Implementación fallback SMTP sobre `IEmailSender` y constructor de enlaces `PasswordResetLinkBuilder`. |
| [DependencyInjection.cs](../../backend/src/ChurchPlatform.Infrastructure/DependencyInjection.cs) | Registro del cliente HTTP `ResendApi` (timeout acotado 5–30 s), validación temprana de `Email:Provider` y resolución de `IEmailSender`. |

### Configuración en Producción (`/etc/church_platform/appsettings.Production.json`)

Basada en [appsettings.Production.example.json](../../deploy/lightsail/appsettings.Production.example.json):

```json
"Email": {
  "Provider": "Resend",
  "PublicAppBaseUrl": "https://ibss-ec.com",
  "TokenExpirationMinutes": 30,
  "FromAddress": "contacto@ibss-ec.com",
  "FromName": "Iglesia Bautista Soberano Señor",
  "ReplyToAddress": "contacto@ibss-ec.com",
  "ResendApiKey": "<CLAVE_CHURCH_PLATFORM_BACKEND>",
  "ResendBaseUrl": "https://api.resend.com/",
  "TimeoutSeconds": 15
}
```

> [!CAUTION]
> El archivo `/etc/church_platform/appsettings.Production.json` debe conservar dueño `root:churchapp` y permisos `640`. No dejar respaldos `.bak` dentro de `/etc/church_platform/` tras finalizar cambios validados.

---

## 7. Diagnóstico y Migración Futura de Buzones

### Verificación operativa

- **Salud del backend:** `curl -fsS http://127.0.0.1:5000/health`
- **Logs de envío en el servidor:** `sudo journalctl -u church_platform_api -n 100 --no-pager | grep -iE "resend|recuperación|email"`
- **Trazabilidad de entregas salientes:** panel **Resend > Logs** (cada envío exitoso registra `EmailId` en los logs de la API).
- **Trazabilidad de correos entrantes:** panel **Cloudflare > Email Routing > ibss-ec.com > Activity log**.

### Endurecimiento progresivo de DMARC

El registro `_dmarc.ibss-ec.com` inicia en modo observación (`v=DMARC1; p=none;`) para verificar entregas reales sin riesgo de falsos positivos:

1. Tras 1 a 2 semanas de operación estable (confirmando en **Resend > Logs** y en clientes Gmail/Outlook que los envíos transaccionales y respuestas pasan DKIM y SPF), actualizar el registro `TXT` `_dmarc` en Cloudflare a:
   ```text
   v=DMARC1; p=quarantine;
   ```
2. Una vez validada la política de cuarentena sin rechazos legítimos, puede elevarse a `v=DMARC1; p=reject;` para impedir el envío de correos suplantados con el dominio `@ibss-ec.com`.

### Rotación de API Keys de Resend (cero downtime)

Para rotar periódicamente la clave del backend o la clave SMTP de Gmail sin interrumpir el servicio:

1. Crear una nueva API Key en **Resend > API keys** con permiso `Sending access` restringido exclusivamente a `ibss-ec.com`.
2. Actualizar el valor `Email:ResendApiKey` en `/etc/church_platform/appsettings.Production.json` manteniendo dueño `root:churchapp` y permisos `640` (sin conservar archivos `.bak`).
3. Reiniciar el servicio y verificar salud:
   ```bash
   sudo systemctl restart church_platform_api
   curl -fsS --retry 10 --retry-delay 1 --retry-connrefused http://127.0.0.1:5000/health
   ```
4. Confirmar un envío real en **Resend > Logs** y revocar la API Key anterior desde el panel de Resend.
5. Si se rota la clave SMTP de Gmail, actualizar únicamente la contraseña del servidor `smtp.resend.com` (puerto `465`, SSL) en `Configuración > Cuentas e importación > Enviar correo como` antes de revocar la clave anterior.

### Migración futura a buzones independientes (Zoho Mail / Google Workspace)

Si en el futuro se requieren buzones independientes por usuario sin compartir la cuota diaria de Resend para respuestas humanas:

1. Deshabilitar Cloudflare Email Routing en `ibss-ec.com` (libera los registros `MX` y `TXT SPF` de la raíz).
2. Cargar los registros `MX`, `SPF` raíz y `DKIM` propios del nuevo proveedor de buzones (Zoho Mail Forever Free o Google Workspace for Nonprofits).
3. **No modificar** los registros de Resend (`send`, `rsend`, `resend._domainkey`): el backend de `church_platform` continuará enviando correos transaccionales sin cambios ni interrupciones.
