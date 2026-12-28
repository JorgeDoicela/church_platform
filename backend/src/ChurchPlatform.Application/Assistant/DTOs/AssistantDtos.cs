namespace ChurchPlatform.Application.Assistant.DTOs;

public sealed record SendAssistantMessageRequest(
    string Message,
    Guid? ConversationId,
    string? SourceRoute);

public sealed record AssistantChatResponseDto(
    Guid ConversationId,
    string Reply,
    DateTimeOffset RespondedAtUtc,
    int RemainingMessages);
