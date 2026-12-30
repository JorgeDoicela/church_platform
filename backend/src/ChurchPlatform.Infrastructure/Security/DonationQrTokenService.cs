using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Infrastructure.Auth;
using Microsoft.Extensions.Options;

namespace ChurchPlatform.Infrastructure.Security;

public sealed class DonationQrTokenService : IDonationQrTokenService
{
    private readonly byte[] _signingKey;
    private readonly TimeSpan _defaultTtl;
    private readonly IDateTimeProvider _dateTimeProvider;

    public DonationQrTokenService(
        IOptions<CloudflareTurnstileOptions> turnstileOptions,
        IOptions<JwtOptions> jwtOptions,
        IDateTimeProvider dateTimeProvider)
    {
        _dateTimeProvider = dateTimeProvider;

        var configuredMinutes = Math.Clamp(turnstileOptions.Value.QrTokenTtlMinutes, 1, 30);
        _defaultTtl = TimeSpan.FromMinutes(configuredMinutes);

        var configuredKey = turnstileOptions.Value.QrSigningKey;
        var baseSecret = !string.IsNullOrWhiteSpace(configuredKey)
            ? configuredKey.Trim()
            : jwtOptions.Value.SecretKey;

        // Derive a dedicated purpose-scoped key so it never reuses the raw JWT signing key directly.
        _signingKey = SHA256.HashData(Encoding.UTF8.GetBytes($"church-platform:donation-qr-v1:{baseSecret}"));
    }

    public string CreateSignedPath(Guid channelId, TimeSpan? ttl = null)
    {
        var requestedTtl = ttl ?? _defaultTtl;
        var boundedTtl = requestedTtl < TimeSpan.FromMinutes(1)
            ? TimeSpan.FromMinutes(1)
            : requestedTtl > TimeSpan.FromMinutes(30)
                ? TimeSpan.FromMinutes(30)
                : requestedTtl;

        var expiresUnix = _dateTimeProvider.UtcNow.Add(boundedTtl).ToUnixTimeSeconds();
        var signature = ComputeSignature(channelId, expiresUnix);

        return $"/api/public/donations/channels/{channelId:D}/qr?exp={expiresUnix}&sig={signature}";
    }

    public bool ValidateToken(Guid channelId, long expiresUnix, string signature)
    {
        if (channelId == Guid.Empty || string.IsNullOrWhiteSpace(signature))
        {
            return false;
        }

        var nowUnix = _dateTimeProvider.UtcNow.ToUnixTimeSeconds();
        if (expiresUnix < nowUnix || expiresUnix > nowUnix + (long)TimeSpan.FromMinutes(35).TotalSeconds)
        {
            return false;
        }

        var expected = ComputeSignature(channelId, expiresUnix);
        var expectedBytes = Encoding.ASCII.GetBytes(expected);
        var providedBytes = Encoding.ASCII.GetBytes(signature.Trim());

        return expectedBytes.Length == providedBytes.Length
            && CryptographicOperations.FixedTimeEquals(expectedBytes, providedBytes);
    }

    private string ComputeSignature(Guid channelId, long expiresUnix)
    {
        var payload = $"{channelId:N}:{expiresUnix.ToString(CultureInfo.InvariantCulture)}";
        var hash = HMACSHA256.HashData(_signingKey, Encoding.UTF8.GetBytes(payload));
        return Convert.ToBase64String(hash)
            .TrimEnd('=')
            .Replace('+', '-')
            .Replace('/', '_');
    }
}
