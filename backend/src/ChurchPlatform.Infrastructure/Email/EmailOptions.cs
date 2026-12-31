namespace ChurchPlatform.Infrastructure.Email;

public static class EmailProviders
{
    public const string Auto = "Auto";
    public const string Resend = "Resend";
    public const string Smtp = "Smtp";
}

public sealed class EmailOptions
{
    public const string SectionName = "Email";

    public string Provider { get; init; } = EmailProviders.Auto;
    public string PublicAppBaseUrl { get; init; } = "http://localhost:4200";
    public int TokenExpirationMinutes { get; init; } = 30;
    public string FromAddress { get; init; } = "contacto@ibss-ec.com";
    public string FromName { get; init; } = "Iglesia Bautista Soberano Señor";
    public string? ReplyToAddress { get; init; }
    public string? PastoralNotificationAddress { get; init; }

    public string ResolvePastoralNotificationAddress() =>
        string.IsNullOrWhiteSpace(PastoralNotificationAddress)
            ? FromAddress
            : PastoralNotificationAddress.Trim();

    public string ResendApiKey { get; init; } = string.Empty;
    public string ResendBaseUrl { get; init; } = "https://api.resend.com/";
    public int TimeoutSeconds { get; init; } = 15;

    public string SmtpHost { get; init; } = string.Empty;
    public int SmtpPort { get; init; } = 587;
    public bool EnableSsl { get; init; } = true;
    public string Username { get; init; } = string.Empty;
    public string Password { get; init; } = string.Empty;

    public bool HasConfiguredResendApiKey => IsConfiguredValue(ResendApiKey);

    public bool HasConfiguredSmtpHost => IsConfiguredValue(SmtpHost);

    public string ResolveEffectiveProvider()
    {
        var configured = Provider?.Trim();
        if (string.Equals(configured, EmailProviders.Resend, StringComparison.OrdinalIgnoreCase))
        {
            return EmailProviders.Resend;
        }

        if (string.Equals(configured, EmailProviders.Smtp, StringComparison.OrdinalIgnoreCase))
        {
            return EmailProviders.Smtp;
        }

        if (string.IsNullOrWhiteSpace(configured)
            || string.Equals(configured, EmailProviders.Auto, StringComparison.OrdinalIgnoreCase))
        {
            if (HasConfiguredResendApiKey)
            {
                return EmailProviders.Resend;
            }

            if (HasConfiguredSmtpHost)
            {
                return EmailProviders.Smtp;
            }

            return EmailProviders.Resend;
        }

        throw new InvalidOperationException(
            $"Email:Provider '{Provider}' no es válido. Usa 'Resend', 'Smtp' o 'Auto'.");
    }

    private static bool IsConfiguredValue(string? value)
    {
        return !string.IsNullOrWhiteSpace(value)
            && !value.Contains("REPLACE_WITH_", StringComparison.OrdinalIgnoreCase);
    }
}
