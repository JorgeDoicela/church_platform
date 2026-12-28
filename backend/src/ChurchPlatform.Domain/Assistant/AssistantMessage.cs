using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Assistant;

public sealed class AssistantMessage : BaseEntity
{
    private AssistantMessage() { }

    internal AssistantMessage(
        Guid conversationId,
        AssistantMessageRole role,
        string content,
        DateTimeOffset createdAtUtc,
        string? model = null,
        int? promptTokens = null,
        int? completionTokens = null,
        int? latencyMs = null)
    {
        ConversationId = conversationId;
        Role = role;
        Content = content;
        CreatedAtUtc = createdAtUtc;
        Model = model;
        PromptTokens = promptTokens;
        CompletionTokens = completionTokens;
        LatencyMs = latencyMs;
    }

    public Guid ConversationId { get; private set; }
    public AssistantMessageRole Role { get; private set; }
    public string Content { get; private set; } = string.Empty;
    public string? Model { get; private set; }
    public int? PromptTokens { get; private set; }
    public int? CompletionTokens { get; private set; }
    public int? LatencyMs { get; private set; }
    public DateTimeOffset CreatedAtUtc { get; private set; }
}
