using ChurchPlatform.Application.Common.Interfaces;
using Microsoft.Extensions.Options;

namespace ChurchPlatform.Infrastructure.Assistant;

public sealed class DeepSeekChatProvider(
    OpenAiCompatibleChatTransport transport,
    IOptions<DeepSeekOptions> options) : IAssistantChatProvider
{
    public const string HttpClientName = "DeepSeekApi";

    private readonly DeepSeekOptions _options = options.Value;

    public string ProviderName => AssistantProviderNames.DeepSeek;

    public bool IsConfigured => OpenAiCompatibleChatTransport.IsValidSecret(_options.ApiKey);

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
            EndpointPath: "chat/completions",
            BearerToken: _options.ApiKey,
            Models: _options.ResolveModelChain(),
            MaxCompletionTokens: _options.MaxCompletionTokens,
            Temperature: _options.Temperature,
            UseLegacyMaxTokensField: true,
            ReasoningEffort: null);
}
