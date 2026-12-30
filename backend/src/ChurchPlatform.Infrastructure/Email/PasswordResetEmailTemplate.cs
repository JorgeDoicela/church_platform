using System.Net;
using ChurchPlatform.Application.Common.Interfaces;

namespace ChurchPlatform.Infrastructure.Email;

internal static class PasswordResetEmailTemplate
{
    public const string Subject = "Restablecer contraseña — Portal de Ministerios IBSS";

    public static string FormatFromHeader(string fromAddress, string? fromName)
    {
        var address = fromAddress.Trim();
        if (string.IsNullOrWhiteSpace(fromName))
        {
            return address;
        }

        var sanitizedName = fromName.Trim().Replace("\"", "\\\"", StringComparison.Ordinal);
        return $"{sanitizedName} <{address}>";
    }

    public static string BuildPlainTextBody(PasswordResetEmailMessage message)
    {
        return $"""
            Hola {message.RecipientName},

            Recibimos una solicitud para restablecer la contraseña de tu cuenta en el Portal de Ministerios de la Iglesia Bautista Soberano Señor.

            Para definir una nueva contraseña, abre el siguiente enlace (válido por {message.ExpirationMinutes} minutos):
            {message.ResetUrl}

            Si no solicitaste este cambio, puedes ignorar este correo. Tu contraseña actual seguirá intacta.

            Iglesia Bautista Soberano Señor
            """;
    }

    public static string BuildHtmlBody(PasswordResetEmailMessage message)
    {
        var safeName = WebUtility.HtmlEncode(message.RecipientName);
        var safeUrl = WebUtility.HtmlEncode(message.ResetUrl);

        return $"""
            <!DOCTYPE html>
            <html lang="es">
            <head>
              <meta charset="utf-8" />
              <meta name="viewport" content="width=device-width, initial-scale=1.0" />
              <title>Restablecer contraseña</title>
            </head>
            <body style="margin:0;padding:32px 16px;background-color:#f4f7fb;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#040f26;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background-color:#ffffff;border:1px solid #dce4ef;border-radius:20px;overflow:hidden;">
                <tr>
                  <td style="padding:32px 32px 24px 32px;">
                    <p style="margin:0 0 8px 0;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#4a5970;">
                      IGLESIA BAUTISTA SOBERANO SEÑOR
                    </p>
                    <h1 style="margin:0 0 16px 0;font-size:24px;line-height:1.25;font-weight:700;color:#040f26;">
                      Restablecer contraseña
                    </h1>
                    <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#4a5970;">
                      Hola {safeName}, recibimos una solicitud para restablecer la contraseña de tu cuenta en el Portal de Ministerios.
                    </p>
                    <p style="margin:24px 0;">
                      <a href="{safeUrl}" style="display:inline-block;padding:12px 28px;background-color:#040f26;color:#ffffff;text-decoration:none;border-radius:9999px;font-size:14px;font-weight:600;">
                        Crear nueva contraseña
                      </a>
                    </p>
                    <p style="margin:0 0 12px 0;font-size:13px;line-height:1.6;color:#4a5970;">
                      Este enlace expirará en {message.ExpirationMinutes} minutos y es de un solo uso. Si el botón no funciona, copia y pega la siguiente dirección en tu navegador:
                    </p>
                    <p style="margin:0 0 20px 0;font-size:12px;line-height:1.5;word-break:break-all;color:#040f26;">
                      {safeUrl}
                    </p>
                    <p style="margin:0;padding-top:16px;border-top:1px solid #dce4ef;font-size:12px;line-height:1.5;color:#4a5970;">
                      Si no solicitaste este restablecimiento, ignora este mensaje. Tu contraseña actual permanecerá sin cambios.
                    </p>
                  </td>
                </tr>
              </table>
            </body>
            </html>
            """;
    }
}
