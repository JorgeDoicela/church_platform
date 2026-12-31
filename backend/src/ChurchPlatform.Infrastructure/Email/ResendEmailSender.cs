using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json.Serialization;
using ChurchPlatform.Application.Common.Interfaces;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace ChurchPlatform.Infrastructure.Email;

public sealed class ResendEmailSender(
    IHttpClientFactory httpClientFactory,
    IOptions<EmailOptions> options,
    IHostEnvironment hostEnvironment,
    ILogger<ResendEmailSender> logger) : IEmailSender
{
    public const string HttpClientName = "ResendApi";
    private const int MaxAttempts = 2;
    private static readonly TimeSpan RetryDelay = TimeSpan.FromMilliseconds(500);

    private readonly EmailOptions _options = options.Value;

    public async Task SendPasswordResetEmailAsync(
        PasswordResetEmailMessage message,
        CancellationToken cancellationToken = default)
    {
        if (!_options.HasConfiguredResendApiKey)
        {
            if (hostEnvironment.IsDevelopment())
            {
                logger.LogWarning(
                    "ResendApiKey no configurada en Development. Enlace de recuperación generado para {Email} (expira en {Minutes} min): {ResetUrl}",
                    message.ToEmail,
                    message.ExpirationMinutes,
                    message.ResetUrl);
                return;
            }

            throw new InvalidOperationException(
                "Email:ResendApiKey no está configurada. Define la clave de Resend en /etc/church_platform/appsettings.Production.json o mediante variables de entorno.");
        }

        if (string.IsNullOrWhiteSpace(_options.FromAddress))
        {
            throw new InvalidOperationException("Email:FromAddress es obligatorio para enviar correos vía Resend.");
        }

        var payload = new ResendSendEmailRequest
        {
            From = PasswordResetEmailTemplate.FormatFromHeader(_options.FromAddress, _options.FromName),
            To = [message.ToEmail.Trim()],
            ReplyTo = string.IsNullOrWhiteSpace(_options.ReplyToAddress)
                ? null
                : _options.ReplyToAddress.Trim(),
            Subject = PasswordResetEmailTemplate.Subject,
            Html = PasswordResetEmailTemplate.BuildHtmlBody(message),
            Text = PasswordResetEmailTemplate.BuildPlainTextBody(message)
        };

        var idempotencyKey = $"pwd-reset-{Guid.NewGuid():N}";
        var client = httpClientFactory.CreateClient(HttpClientName);

        for (var attempt = 1; attempt <= MaxAttempts; attempt++)
        {
            try
            {
                using var request = new HttpRequestMessage(HttpMethod.Post, "emails")
                {
                    Content = JsonContent.Create(payload)
                };
                request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _options.ResendApiKey.Trim());
                request.Headers.Add("Idempotency-Key", idempotencyKey);

                using var response = await client.SendAsync(request, cancellationToken);
                if (response.IsSuccessStatusCode)
                {
                    var result = await response.Content.ReadFromJsonAsync<ResendSendEmailResponse>(
                        cancellationToken: cancellationToken);

                    logger.LogInformation(
                        "Correo de recuperación enviado a {Email} vía Resend (EmailId={EmailId})",
                        message.ToEmail,
                        result?.Id ?? "unknown");
                    return;
                }

                var errorBody = await ReadBoundedErrorBodyAsync(response, cancellationToken);
                var statusCode = response.StatusCode;

                if (attempt < MaxAttempts && IsTransientStatusCode(statusCode))
                {
                    logger.LogWarning(
                        "Resend respondió HTTP {StatusCode} en intento {Attempt}/{MaxAttempts} para {Email}. Reintentando...",
                        (int)statusCode,
                        attempt,
                        MaxAttempts,
                        message.ToEmail);
                    await Task.Delay(RetryDelay, cancellationToken);
                    continue;
                }

                logger.LogError(
                    "Resend rechazó el envío de recuperación a {Email} con HTTP {StatusCode}: {ErrorBody}",
                    message.ToEmail,
                    (int)statusCode,
                    errorBody);

                throw new InvalidOperationException(
                    $"No se pudo enviar el correo de recuperación vía Resend (HTTP {(int)statusCode}).");
            }
            catch (HttpRequestException ex) when (attempt < MaxAttempts && !cancellationToken.IsCancellationRequested)
            {
                logger.LogWarning(
                    ex,
                    "Error de red al contactar Resend en intento {Attempt}/{MaxAttempts} para {Email}. Reintentando...",
                    attempt,
                    MaxAttempts,
                    message.ToEmail);
                await Task.Delay(RetryDelay, cancellationToken);
            }
        }
    }

    public async Task SendPastoralCareNotificationAsync(
        PastoralCareNotificationEmailMessage message,
        CancellationToken cancellationToken = default)
    {
        var destination = _options.ResolvePastoralNotificationAddress();
        if (!_options.HasConfiguredResendApiKey)
        {
            if (hostEnvironment.IsDevelopment())
            {
                logger.LogWarning(
                    "ResendApiKey no configurada en Development. Alerta pastoral ({Type}, prioridad {Urgency}) destinada a {Email}.",
                    message.RequestTypeLabel,
                    message.UrgencyLabel,
                    destination);
                return;
            }

            throw new InvalidOperationException("Email:ResendApiKey no está configurada para alertas pastorales.");
        }

        if (string.IsNullOrWhiteSpace(_options.FromAddress) || string.IsNullOrWhiteSpace(destination))
        {
            throw new InvalidOperationException("Email:FromAddress y el correo pastoral son obligatorios.");
        }

        var (subject, htmlBody, textBody) = PastoralCareNotificationEmailTemplate.Build(
            message,
            string.IsNullOrWhiteSpace(_options.PublicAppBaseUrl) ? "http://localhost:4200" : _options.PublicAppBaseUrl);

        var payload = new ResendSendEmailRequest
        {
            From = PasswordResetEmailTemplate.FormatFromHeader(_options.FromAddress, _options.FromName),
            To = [destination.Trim()],
            ReplyTo = string.IsNullOrWhiteSpace(_options.ReplyToAddress) ? null : _options.ReplyToAddress.Trim(),
            Subject = subject,
            Html = htmlBody,
            Text = textBody
        };

        var idempotencyKey = $"pastoral-alert-{Guid.NewGuid():N}";
        var client = httpClientFactory.CreateClient(HttpClientName);

        for (var attempt = 1; attempt <= MaxAttempts; attempt++)
        {
            try
            {
                using var request = new HttpRequestMessage(HttpMethod.Post, "emails")
                {
                    Content = JsonContent.Create(payload)
                };
                request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _options.ResendApiKey.Trim());
                request.Headers.Add("Idempotency-Key", idempotencyKey);

                using var response = await client.SendAsync(request, cancellationToken);
                if (response.IsSuccessStatusCode)
                {
                    logger.LogInformation(
                        "Alerta discreta de Cuidado Pastoral enviada a {Email} vía Resend ({Type}).",
                        destination,
                        message.RequestTypeLabel);
                    return;
                }

                var statusCode = response.StatusCode;
                if (attempt < MaxAttempts && IsTransientStatusCode(statusCode))
                {
                    await Task.Delay(RetryDelay, cancellationToken);
                    continue;
                }

                var errorBody = await ReadBoundedErrorBodyAsync(response, cancellationToken);
                throw new InvalidOperationException(
                    $"Resend rechazó la alerta pastoral con HTTP {(int)statusCode}: {errorBody}");
            }
            catch (HttpRequestException) when (attempt < MaxAttempts && !cancellationToken.IsCancellationRequested)
            {
                await Task.Delay(RetryDelay, cancellationToken);
            }
        }
    }

    private static bool IsTransientStatusCode(HttpStatusCode statusCode)
    {
        var numeric = (int)statusCode;
        return statusCode == HttpStatusCode.TooManyRequests
            || statusCode == HttpStatusCode.RequestTimeout
            || numeric >= 500;
    }

    private static async Task<string> ReadBoundedErrorBodyAsync(
        HttpResponseMessage response,
        CancellationToken cancellationToken)
    {
        var raw = await response.Content.ReadAsStringAsync(cancellationToken);
        if (string.IsNullOrWhiteSpace(raw))
        {
            return "<empty>";
        }

        const int maxLength = 512;
        return raw.Length <= maxLength ? raw : raw[..maxLength];
    }

    private sealed class ResendSendEmailRequest
    {
        [JsonPropertyName("from")]
        public required string From { get; init; }

        [JsonPropertyName("to")]
        public required string[] To { get; init; }

        [JsonPropertyName("reply_to")]
        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
        public string? ReplyTo { get; init; }

        [JsonPropertyName("subject")]
        public required string Subject { get; init; }

        [JsonPropertyName("html")]
        public required string Html { get; init; }

        [JsonPropertyName("text")]
        public required string Text { get; init; }
    }

    private sealed class ResendSendEmailResponse
    {
        [JsonPropertyName("id")]
        public string? Id { get; init; }
    }
}
