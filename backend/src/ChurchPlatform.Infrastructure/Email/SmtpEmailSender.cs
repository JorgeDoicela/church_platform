using System.Net;
using System.Net.Mail;
using System.Text;
using ChurchPlatform.Application.Common.Interfaces;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace ChurchPlatform.Infrastructure.Email;

public sealed class PasswordResetLinkBuilder(IOptions<EmailOptions> options) : IPasswordResetLinkBuilder
{
    private readonly EmailOptions _options = options.Value;

    public int TokenExpirationMinutes => _options.TokenExpirationMinutes is > 0 and <= 120
        ? _options.TokenExpirationMinutes
        : 30;

    public string BuildResetUrl(string rawToken)
    {
        var baseUrl = string.IsNullOrWhiteSpace(_options.PublicAppBaseUrl)
            ? "http://localhost:4200"
            : _options.PublicAppBaseUrl.TrimEnd('/');

        return $"{baseUrl}/auth/reset-password?token={Uri.EscapeDataString(rawToken)}";
    }
}

public sealed class SmtpEmailSender(
    IOptions<EmailOptions> options,
    IHostEnvironment hostEnvironment,
    ILogger<SmtpEmailSender> logger) : IEmailSender
{
    private readonly EmailOptions _options = options.Value;

    public async Task SendPasswordResetEmailAsync(
        PasswordResetEmailMessage message,
        CancellationToken cancellationToken = default)
    {
        if (!_options.HasConfiguredSmtpHost)
        {
            if (hostEnvironment.IsDevelopment())
            {
                logger.LogWarning(
                    "SMTP no configurado en Development. Enlace de recuperación generado para {Email} (expira en {Minutes} min): {ResetUrl}",
                    message.ToEmail,
                    message.ExpirationMinutes,
                    message.ResetUrl);
                return;
            }

            throw new InvalidOperationException(
                "Email:SmtpHost no está configurado. Define la configuración SMTP en /etc/church_platform/appsettings.Production.json o mediante variables de entorno.");
        }

        using var mail = new MailMessage
        {
            From = new MailAddress(_options.FromAddress, _options.FromName, Encoding.UTF8),
            Subject = PasswordResetEmailTemplate.Subject,
            SubjectEncoding = Encoding.UTF8,
            BodyEncoding = Encoding.UTF8,
            IsBodyHtml = true,
            Body = PasswordResetEmailTemplate.BuildHtmlBody(message)
        };

        if (!string.IsNullOrWhiteSpace(_options.ReplyToAddress))
        {
            mail.ReplyToList.Add(new MailAddress(_options.ReplyToAddress.Trim()));
        }

        mail.To.Add(new MailAddress(message.ToEmail, message.RecipientName, Encoding.UTF8));

        var plainTextView = AlternateView.CreateAlternateViewFromString(
            PasswordResetEmailTemplate.BuildPlainTextBody(message),
            Encoding.UTF8,
            "text/plain");
        mail.AlternateViews.Add(plainTextView);

        var timeoutMs = Math.Clamp(_options.TimeoutSeconds, 5, 30) * 1000;
        using var smtpClient = new SmtpClient(_options.SmtpHost, _options.SmtpPort)
        {
            EnableSsl = _options.EnableSsl,
            DeliveryMethod = SmtpDeliveryMethod.Network,
            Timeout = timeoutMs
        };

        if (!string.IsNullOrWhiteSpace(_options.Username))
        {
            smtpClient.UseDefaultCredentials = false;
            smtpClient.Credentials = new NetworkCredential(_options.Username, _options.Password);
        }

        await smtpClient.SendMailAsync(mail, cancellationToken);

        logger.LogInformation(
            "Correo de recuperación de contraseña enviado a {Email} vía {SmtpHost}:{SmtpPort}",
            message.ToEmail,
            _options.SmtpHost,
            _options.SmtpPort);
    }

    public async Task SendPastoralCareNotificationAsync(
        PastoralCareNotificationEmailMessage message,
        CancellationToken cancellationToken = default)
    {
        var destination = _options.ResolvePastoralNotificationAddress();
        if (!_options.HasConfiguredSmtpHost)
        {
            if (hostEnvironment.IsDevelopment())
            {
                logger.LogWarning(
                    "SMTP no configurado en Development. Alerta pastoral ({Type}, prioridad {Urgency}) destinada a {Email}.",
                    message.RequestTypeLabel,
                    message.UrgencyLabel,
                    destination);
                return;
            }

            throw new InvalidOperationException("Email:SmtpHost no está configurado para alertas pastorales.");
        }

        var (subject, htmlBody, textBody) = PastoralCareNotificationEmailTemplate.Build(
            message,
            string.IsNullOrWhiteSpace(_options.PublicAppBaseUrl) ? "http://localhost:4200" : _options.PublicAppBaseUrl);

        using var mail = new MailMessage
        {
            From = new MailAddress(_options.FromAddress, _options.FromName, Encoding.UTF8),
            Subject = subject,
            SubjectEncoding = Encoding.UTF8,
            BodyEncoding = Encoding.UTF8,
            IsBodyHtml = true,
            Body = htmlBody
        };

        mail.To.Add(new MailAddress(destination.Trim(), _options.FromName, Encoding.UTF8));
        mail.AlternateViews.Add(AlternateView.CreateAlternateViewFromString(textBody, Encoding.UTF8, "text/plain"));

        var timeoutMs = Math.Clamp(_options.TimeoutSeconds, 5, 30) * 1000;
        using var smtpClient = new SmtpClient(_options.SmtpHost, _options.SmtpPort)
        {
            EnableSsl = _options.EnableSsl,
            DeliveryMethod = SmtpDeliveryMethod.Network,
            Timeout = timeoutMs
        };

        if (!string.IsNullOrWhiteSpace(_options.Username))
        {
            smtpClient.UseDefaultCredentials = false;
            smtpClient.Credentials = new NetworkCredential(_options.Username, _options.Password);
        }

        await smtpClient.SendMailAsync(mail, cancellationToken);
    }
}
