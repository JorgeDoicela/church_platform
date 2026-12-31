using ChurchPlatform.Application.Common.Interfaces;
using Microsoft.Extensions.Options;

namespace ChurchPlatform.Infrastructure.Assistant;

public sealed class GeminiChatProvider(
    OpenAiCompatibleChatTransport transport,
    IOptions<GeminiOptions> options) : IAssistantChatProvider
{
    public const string HttpClientName = "GeminiApi";

    private readonly GeminiOptions _options = options.Value;

    public string ProviderName => AssistantProviderNames.Gemini;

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
            UseLegacyMaxTokensField: false,
            ReasoningEffort: _options.ReasoningEffort);
}
