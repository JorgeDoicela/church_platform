namespace ChurchPlatform.Application.Common.Interfaces;

public interface IDonationQrTokenService
{
    string CreateSignedPath(Guid channelId, TimeSpan? ttl = null);
    bool ValidateToken(Guid channelId, long expiresUnix, string signature);
}
