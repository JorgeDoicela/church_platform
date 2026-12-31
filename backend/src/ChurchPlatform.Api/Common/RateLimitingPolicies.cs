namespace ChurchPlatform.Api.Common;

public static class RateLimitingPolicies
{
    public const string PublicTelemetry = "public-telemetry";
    public const string PublicPrayers = "public-prayers";
    public const string PublicAssistant = "public-assistant";
    public const string PublicSearch = "public-search";
    public const string PublicDonationsReveal = "public-donations-reveal";
    public const string PublicDonationsQr = "public-donations-qr";
    public const string PublicPastoralRequests = "public-pastoral-requests";
    public const string AuthLogin = "auth-login";
    public const string AuthPasswordReset = "auth-password-reset";
}
