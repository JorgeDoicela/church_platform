namespace ChurchPlatform.Application.Common.Interfaces;

public sealed record TurnstileVerificationResult(bool IsValid, string? ErrorCode = null);

public interface ITurnstileVerifier
{
    bool IsEnabled { get; }
    string? SiteKey { get; }
    Task<TurnstileVerificationResult> VerifyAsync(
        string token,
        string? remoteIp,
        string? expectedAction = null,
        CancellationToken cancellationToken = default);
}
