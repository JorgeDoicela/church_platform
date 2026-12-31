using ChurchPlatform.Application.Common.Interfaces;

namespace ChurchPlatform.Infrastructure.Assistant;

public interface IAssistantChatProvider
{
    string ProviderName { get; }

    bool IsConfigured { get; }

    Task<AssistantProviderResponse> CompleteAsync(
        IReadOnlyList<AssistantPromptMessage> messages,
        CancellationToken cancellationToken = default);

    IAsyncEnumerable<AssistantStreamChunk> StreamCompleteAsync(
        IReadOnlyList<AssistantPromptMessage> messages,
        CancellationToken cancellationToken = default);
}
