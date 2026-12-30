namespace ChurchPlatform.Application.Common.Interfaces;

public interface IDonationQrTokenService
{
    string CreateSignedPath(Guid channelId, TimeSpan ttl);
    bool ValidateToken(Guid channelId, long expiresUnix, string signature);
}
