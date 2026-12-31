using ChurchPlatform.Application.Common.Interfaces;
using Microsoft.Extensions.Options;

namespace ChurchPlatform.Infrastructure.Assistant;

public sealed class CloudflareAiChatProvider(
    OpenAiCompatibleChatTransport transport,
    IOptions<CloudflareAiOptions> options) : IAssistantChatProvider
{
    public const string HttpClientName = "CloudflareAiApi";

    private readonly CloudflareAiOptions _options = options.Value;

    public string ProviderName => AssistantProviderNames.Cloudflare;

    public bool IsConfigured =>
        OpenAiCompatibleChatTransport.IsValidSecret(_options.AccountId) &&
        OpenAiCompatibleChatTransport.IsValidSecret(_options.ApiToken);

    public Task<AssistantProviderResponse> CompleteAsync(
        IReadOnlyList<AssistantPromptMessage> messages,
        CancellationToken cancellationToken = default) =>
        transport.CompleteAsync(BuildConfig(), messages, cancellationToken);

    public IAsyncEnumerable<AssistantStreamChunk> StreamCompleteAsync(
        IReadOnlyList<AssistantPromptMessage> messages,
        CancellationToken cancellationToken = default) =>
        transport.StreamCompleteAsync(BuildConfig(), messages, cancellationToken);

    private OpenAiCompatibleProviderConfig BuildConfig() =>
        new(
            ProviderName: ProviderName,
            HttpClientName: HttpClientName,
            EndpointPath: _options.ResolveChatCompletionsPath(),
            BearerToken: _options.ApiToken,
            Models: _options.ResolveModelChain(),
            MaxCompletionTokens: _options.MaxCompletionTokens,
            Temperature: _options.Temperature,
            UseLegacyMaxTokensField: true,
            ReasoningEffort: null);
}
