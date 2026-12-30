using System.Net.Http.Json;
using System.Text.Json.Serialization;
using ChurchPlatform.Application.Common.Interfaces;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace ChurchPlatform.Infrastructure.Security;

public sealed class CloudflareTurnstileOptions
{
    public const string SectionName = "CloudflareTurnstile";

    public bool Enabled { get; init; }
    public string SiteKey { get; init; } = string.Empty;
    public string SecretKey { get; init; } = string.Empty;
    public string? ExpectedHostname { get; init; }
    public string? QrSigningKey { get; init; }
    public int QrTokenTtlMinutes { get; init; } = 10;
    public int TimeoutSeconds { get; init; } = 8;
}

public sealed class CloudflareTurnstileVerifier(
    IHttpClientFactory httpClientFactory,
    IOptions<CloudflareTurnstileOptions> options,
    IHostEnvironment hostEnvironment,
    ILogger<CloudflareTurnstileVerifier> logger) : ITurnstileVerifier
{
    private const string VerifyEndpoint = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
    private readonly CloudflareTurnstileOptions _options = options.Value;

    public bool IsEnabled => _options.Enabled;

    public string? SiteKey => _options.Enabled && !string.IsNullOrWhiteSpace(_options.SiteKey)
        ? _options.SiteKey.Trim()
        : null;

    public async Task<TurnstileVerificationResult> VerifyAsync(
        string token,
        string? remoteIp,
        string? expectedAction = null,
        CancellationToken cancellationToken = default)
    {
        if (!_options.Enabled)
        {
            return new TurnstileVerificationResult(true);
        }

        if (string.IsNullOrWhiteSpace(_options.SecretKey) || string.IsNullOrWhiteSpace(_options.SiteKey))
        {
            logger.LogError("CloudflareTurnstile is enabled but SiteKey or SecretKey is missing.");
            return new TurnstileVerificationResult(false, "turnstile-misconfigured");
        }

        if (string.IsNullOrWhiteSpace(token) || token.Length > 2048)
        {
            return new TurnstileVerificationResult(false, "missing-input-response");
        }

        var formFields = new Dictionary<string, string>
        {
            ["secret"] = _options.SecretKey.Trim(),
            ["response"] = token.Trim()
        };

        if (!string.IsNullOrWhiteSpace(remoteIp) && !string.Equals(remoteIp, "unknown", StringComparison.OrdinalIgnoreCase))
        {
            formFields["remoteip"] = remoteIp.Trim();
        }

        try
        {
            var client = httpClientFactory.CreateClient("CloudflareTurnstile");
            using var content = new FormUrlEncodedContent(formFields);
            using var response = await client.PostAsync(VerifyEndpoint, content, cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                logger.LogWarning("Cloudflare Turnstile siteverify returned HTTP {StatusCode}.", (int)response.StatusCode);
                return new TurnstileVerificationResult(false, "siteverify-http-error");
            }

            var payload = await response.Content.ReadFromJsonAsync<TurnstileVerifyResponse>(cancellationToken: cancellationToken);
            if (payload is null)
            {
                logger.LogWarning("Cloudflare Turnstile siteverify returned an empty payload.");
                return new TurnstileVerificationResult(false, "empty-response");
            }

            if (!payload.Success)
            {
                var firstError = payload.ErrorCodes?.FirstOrDefault() ?? "verification-failed";
                logger.LogWarning("Cloudflare Turnstile verification rejected: {ErrorCodes}", string.Join(", ", payload.ErrorCodes ?? []));
                return new TurnstileVerificationResult(false, firstError);
            }

            if (!string.IsNullOrWhiteSpace(_options.ExpectedHostname)
                && !string.Equals(payload.Hostname, _options.ExpectedHostname.Trim(), StringComparison.OrdinalIgnoreCase))
            {
                logger.LogWarning(
                    "Cloudflare Turnstile hostname mismatch. Expected={Expected}, Actual={Actual}",
                    _options.ExpectedHostname,
                    payload.Hostname);
                return new TurnstileVerificationResult(false, "hostname-mismatch");
            }

            var isTestingKeyResult = payload.Metadata?.ResultWithTestingKey == true;
            if (isTestingKeyResult && !hostEnvironment.IsDevelopment())
            {
                logger.LogError("Cloudflare Turnstile returned a testing-key result outside Development. Rejecting verification.");
                return new TurnstileVerificationResult(false, "testing-key-not-allowed");
            }

            if (!(isTestingKeyResult && hostEnvironment.IsDevelopment())
                && !string.IsNullOrWhiteSpace(expectedAction)
                && !string.Equals(payload.Action, expectedAction, StringComparison.Ordinal))
            {
                logger.LogWarning(
                    "Cloudflare Turnstile action mismatch. Expected={Expected}, Actual={Actual}",
                    expectedAction,
                    payload.Action);
                return new TurnstileVerificationResult(false, "action-mismatch");
            }

            return new TurnstileVerificationResult(true);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error communicating with Cloudflare Turnstile siteverify.");
            return new TurnstileVerificationResult(false, "verification-unavailable");
        }
    }

    private sealed class TurnstileVerifyResponse
    {
        [JsonPropertyName("success")]
        public bool Success { get; init; }

        [JsonPropertyName("hostname")]
        public string? Hostname { get; init; }

        [JsonPropertyName("action")]
        public string? Action { get; init; }

        [JsonPropertyName("error-codes")]
        public string[]? ErrorCodes { get; init; }

        [JsonPropertyName("metadata")]
        public TurnstileVerifyMetadata? Metadata { get; init; }
    }

    private sealed class TurnstileVerifyMetadata
    {
        [JsonPropertyName("result_with_testing_key")]
        public bool ResultWithTestingKey { get; init; }
    }
}
