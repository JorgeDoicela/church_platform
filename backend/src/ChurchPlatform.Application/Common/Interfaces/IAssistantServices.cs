using ChurchPlatform.Domain.Assistant;

namespace ChurchPlatform.Application.Common.Interfaces;

public interface IAssistantConversationRepository
{
    Task<AssistantConversation?> GetByIdWithMessagesAsync(
        Guid conversationId,
        CancellationToken cancellationToken = default);

    Task AddAsync(AssistantConversation conversation, CancellationToken cancellationToken = default);

    Task AddMessageAsync(AssistantMessage message, CancellationToken cancellationToken = default);
}

public sealed record AssistantPromptMessage(
    string Role,
    string Content);

public sealed record AssistantCompletionResult(
    string Content,
    string Model,
    int? PromptTokens,
    int? CompletionTokens,
    int LatencyMs);

public enum AssistantProviderFailureReason
{
    NotConfigured = 0,
    RateLimited = 1,
    UpstreamUnavailable = 2,
    Timeout = 3
}

public sealed record AssistantProviderResponse(
    bool IsSuccess,
    AssistantCompletionResult? Completion,
    AssistantProviderFailureReason? FailureReason)
{
    public static AssistantProviderResponse Success(AssistantCompletionResult completion) =>
        new(true, completion, null);

    public static AssistantProviderResponse Failure(AssistantProviderFailureReason reason) =>
        new(false, null, reason);
}

public interface IAssistantChatClient
{
    bool IsConfigured { get; }

    Task<AssistantProviderResponse> CompleteAsync(
        IReadOnlyList<AssistantPromptMessage> messages,
        CancellationToken cancellationToken = default);
}

public sealed record AssistantChurchContextSnapshot(
    string FormattedContext,
    DateTimeOffset GeneratedAtUtc);

public interface IAssistantContextProvider
{
    Task<AssistantChurchContextSnapshot> GetContextAsync(CancellationToken cancellationToken = default);
}
