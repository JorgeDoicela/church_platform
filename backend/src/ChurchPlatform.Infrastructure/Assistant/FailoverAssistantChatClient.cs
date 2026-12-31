using System.Runtime.CompilerServices;
using ChurchPlatform.Application.Common.Interfaces;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace ChurchPlatform.Infrastructure.Assistant;

public sealed class FailoverAssistantChatClient(
    IEnumerable<IAssistantChatProvider> providers,
    IOptions<AssistantProvidersOptions> options,
    ILogger<FailoverAssistantChatClient> logger) : IAssistantChatClient
{
    private readonly IReadOnlyDictionary<string, IAssistantChatProvider> _providersByName =
        providers.ToDictionary(p => p.ProviderName, StringComparer.OrdinalIgnoreCase);

    private readonly AssistantProvidersOptions _options = options.Value;

    public bool IsConfigured => ResolveConfiguredProviders().Count > 0;

    public async Task<AssistantProviderResponse> CompleteAsync(
        IReadOnlyList<AssistantPromptMessage> messages,
        CancellationToken cancellationToken = default)
    {
        var chain = ResolveConfiguredProviders();
        if (chain.Count == 0)
        {
            return AssistantProviderResponse.Failure(AssistantProviderFailureReason.NotConfigured);
        }

        var lastFailure = AssistantProviderFailureReason.UpstreamUnavailable;

        for (var i = 0; i < chain.Count; i++)
        {
            var provider = chain[i];
            var hasNextProvider = i + 1 < chain.Count;

            var result = await provider.CompleteAsync(messages, cancellationToken);
            if (result.IsSuccess)
            {
                if (i > 0)
                {
                    logger.LogInformation(
                        "Assistant provider failover succeeded using {Provider} (provider {Attempt}/{Total}).",
                        provider.ProviderName,
                        i + 1,
                        chain.Count);
                }

                return result;
            }

            lastFailure = result.FailureReason ?? AssistantProviderFailureReason.UpstreamUnavailable;
            if (!hasNextProvider || !ShouldFailover(lastFailure))
            {
                return AssistantProviderResponse.Failure(lastFailure);
            }

            logger.LogWarning(
                "Assistant provider {FailedProvider} failed with {Reason}; switching to next provider {NextProvider} ({NextAttempt}/{Total}).",
                provider.ProviderName,
                lastFailure,
                chain[i + 1].ProviderName,
                i + 2,
                chain.Count);
        }

        return AssistantProviderResponse.Failure(lastFailure);
    }

    public async IAsyncEnumerable<AssistantStreamChunk> StreamCompleteAsync(
        IReadOnlyList<AssistantPromptMessage> messages,
        [EnumeratorCancellation] CancellationToken cancellationToken = default)
    {
        var chain = ResolveConfiguredProviders();
        if (chain.Count == 0)
        {
            yield return new AssistantStreamChunk(null, FailureReason: AssistantProviderFailureReason.NotConfigured);
            yield break;
        }

        var lastFailure = AssistantProviderFailureReason.UpstreamUnavailable;

        for (var i = 0; i < chain.Count; i++)
        {
            var provider = chain[i];
            var hasNextProvider = i + 1 < chain.Count;
            var emittedAnyDelta = false;
            AssistantProviderFailureReason? providerFailure = null;

            await foreach (var chunk in provider.StreamCompleteAsync(messages, cancellationToken))
            {
                if (chunk.FailureReason is { } reason)
                {
                    providerFailure = reason;
                    break;
                }

                if (!string.IsNullOrEmpty(chunk.DeltaText))
                {
                    emittedAnyDelta = true;
                }

                yield return chunk;
            }

            if (providerFailure is null)
            {
                if (i > 0 && emittedAnyDelta)
                {
                    logger.LogInformation(
                        "Assistant stream failover succeeded using {Provider} (provider {Attempt}/{Total}).",
                        provider.ProviderName,
                        i + 1,
                        chain.Count);
                }

                yield break;
            }

            lastFailure = providerFailure.Value;

            if (emittedAnyDelta || !hasNextProvider || !ShouldFailover(lastFailure))
            {
                yield return new AssistantStreamChunk(null, FailureReason: lastFailure);
                yield break;
            }

            logger.LogWarning(
                "Assistant stream provider {FailedProvider} failed before first token with {Reason}; switching to next provider {NextProvider} ({NextAttempt}/{Total}).",
                provider.ProviderName,
                lastFailure,
                chain[i + 1].ProviderName,
                i + 2,
                chain.Count);
        }

        yield return new AssistantStreamChunk(null, FailureReason: lastFailure);
    }

    private List<IAssistantChatProvider> ResolveConfiguredProviders()
    {
        var orderedNames = _options.ResolveProviderOrder();
        var result = new List<IAssistantChatProvider>(orderedNames.Count);

        foreach (var name in orderedNames)
        {
            if (_providersByName.TryGetValue(name, out var provider) && provider.IsConfigured)
            {
                result.Add(provider);
            }
        }

        return result;
    }

    private static bool ShouldFailover(AssistantProviderFailureReason reason) =>
        reason is AssistantProviderFailureReason.RateLimited
            or AssistantProviderFailureReason.Timeout
            or AssistantProviderFailureReason.UpstreamUnavailable
            or AssistantProviderFailureReason.AuthenticationFailed
            or AssistantProviderFailureReason.NotConfigured;
}
