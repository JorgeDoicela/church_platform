using System.Globalization;
using System.Net;
using ChurchPlatform.Application.Common.Interfaces;

namespace ChurchPlatform.Infrastructure.Email;

internal static class PastoralCareNotificationEmailTemplate
{
    private static readonly TimeSpan EcuadorOffset = TimeSpan.FromHours(-5);

    public static (string Subject, string HtmlBody, string TextBody) Build(
        PastoralCareNotificationEmailMessage message,
        string portalBaseUrl)
    {
        var localTime = message.CreatedAtUtc.ToOffset(EcuadorOffset);
        var formattedDate = localTime.ToString("dd/MM/yyyy HH:mm", CultureInfo.InvariantCulture) + " (UTC-5)";
        var panelUrl = $"{portalBaseUrl.TrimEnd('/')}/pastoral-care";

        var subject = string.Equals(message.UrgencyLabel, "Prioritaria", StringComparison.OrdinalIgnoreCase)
            ? "[Cuidado Pastoral - Prioritaria] Nueva solicitud recibida"
            : "[Cuidado Pastoral] Nueva solicitud recibida";

        var encodedType = WebUtility.HtmlEncode(message.RequestTypeLabel);
        var encodedUrgency = WebUtility.HtmlEncode(message.UrgencyLabel);
        var encodedTopic = string.IsNullOrWhiteSpace(message.TopicSlug)
            ? "General"
            : WebUtility.HtmlEncode(message.TopicSlug);
        var anonymityText = message.IsAnonymous ? "Anónima" : "Con identificación";
        var encodedPanelUrl = WebUtility.HtmlEncode(panelUrl);

        var htmlBody = $"""
            <!DOCTYPE html>
            <html lang="es">
            <head><meta charset="utf-8" /></head>
            <body style="margin:0;padding:24px;background:#f4f7fb;font-family:Inter,Segoe UI,Arial,sans-serif;color:#071a3f;">
              <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #dce4ef;border-radius:16px;padding:28px;">
                <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#4a5970;">Iglesia Bautista Soberano Señor · Cuidado Pastoral</p>
                <h1 style="margin:0 0 16px;font-size:20px;color:#071a3f;">Nueva solicitud confidencial recibida</h1>
                <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#4a5970;">
                  Se ha registrado una nueva solicitud a través de la sección de ayuda. Por confidencialidad pastoral, el contenido del mensaje se consulta únicamente dentro del portal autenticado.
                </p>
                <table style="width:100%;border-collapse:collapse;margin-bottom:20px;font-size:14px;">
                  <tr><td style="padding:8px 0;border-bottom:1px solid #dce4ef;color:#4a5970;">Tipo</td><td style="padding:8px 0;border-bottom:1px solid #dce4ef;font-weight:600;text-align:right;">{encodedType}</td></tr>
                  <tr><td style="padding:8px 0;border-bottom:1px solid #dce4ef;color:#4a5970;">Prioridad</td><td style="padding:8px 0;border-bottom:1px solid #dce4ef;font-weight:600;text-align:right;">{encodedUrgency}</td></tr>
                  <tr><td style="padding:8px 0;border-bottom:1px solid #dce4ef;color:#4a5970;">Tema relacionado</td><td style="padding:8px 0;border-bottom:1px solid #dce4ef;font-weight:600;text-align:right;">{encodedTopic}</td></tr>
                  <tr><td style="padding:8px 0;border-bottom:1px solid #dce4ef;color:#4a5970;">Modalidad</td><td style="padding:8px 0;border-bottom:1px solid #dce4ef;font-weight:600;text-align:right;">{anonymityText}</td></tr>
                  <tr><td style="padding:8px 0;color:#4a5970;">Fecha y hora</td><td style="padding:8px 0;font-weight:600;text-align:right;">{formattedDate}</td></tr>
                </table>
                <a href="{encodedPanelUrl}" style="display:inline-block;padding:12px 22px;background:#071a3f;color:#ffffff;text-decoration:none;border-radius:9999px;font-weight:600;font-size:14px;">Abrir panel de Cuidado Pastoral</a>
              </div>
            </body>
            </html>
            """;

        var textBody = $"""
            Iglesia Bautista Soberano Señor - Cuidado Pastoral

            Se ha registrado una nueva solicitud confidencial en /ayuda.
            Por privacidad, el mensaje completo solo se consulta dentro del portal autenticado.

            - Tipo: {message.RequestTypeLabel}
            - Prioridad: {message.UrgencyLabel}
            - Tema relacionado: {(string.IsNullOrWhiteSpace(message.TopicSlug) ? "General" : message.TopicSlug)}
            - Modalidad: {anonymityText}
            - Fecha y hora: {formattedDate}

            Revisar en: {panelUrl}
            """;

        return (subject, htmlBody, textBody);
    }
}
