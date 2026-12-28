using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Assistant;

public sealed class AssistantConversation : BaseEntity
{
    public const int MaxUserMessageLength = 600;
    public const int MaxAssistantReplyLength = 4000;
    public const int MaxMessagesPerConversation = 40;
    public const int MaxSourceRouteLength = 120;

    private readonly List<AssistantMessage> _messages = [];

    private AssistantConversation() { }

    private AssistantConversation(string visitorSessionHash, string sourceRoute, DateTimeOffset createdAtUtc)
    {
        VisitorSessionHash = visitorSessionHash;
        SourceRoute = sourceRoute;
        CreatedAtUtc = createdAtUtc;
        LastMessageAtUtc = createdAtUtc;
        MessageCount = 0;
    }

    public string VisitorSessionHash { get; private set; } = string.Empty;
    public string SourceRoute { get; private set; } = "/";
    public DateTimeOffset CreatedAtUtc { get; private set; }
    public DateTimeOffset LastMessageAtUtc { get; private set; }
    public int MessageCount { get; private set; }

    public IReadOnlyCollection<AssistantMessage> Messages => _messages.AsReadOnly();

    public static AssistantConversation Create(
        string visitorSessionHash,
        string? sourceRoute,
        DateTimeOffset nowUtc)
    {
        if (string.IsNullOrWhiteSpace(visitorSessionHash) || visitorSessionHash.Trim().Length > 64)
        {
            throw new DomainException(
                "Assistant.InvalidSession",
                "La sesión del visitante no es válida.");
        }

        var normalizedRoute = NormalizeRoute(sourceRoute);
        return new AssistantConversation(visitorSessionHash.Trim(), normalizedRoute, nowUtc);
    }

    public AssistantMessage AddUserMessage(string content, DateTimeOffset nowUtc)
    {
        EnsureCapacity();

        var normalized = NormalizeContent(content, MaxUserMessageLength, "Assistant.InvalidMessage",
            "Escribe una pregunta válida antes de enviar.");

        var message = new AssistantMessage(Id, AssistantMessageRole.User, normalized, nowUtc);
        _messages.Add(message);
        MessageCount = Math.Max(MessageCount + 1, _messages.Count);
        LastMessageAtUtc = nowUtc;
        return message;
    }

    public AssistantMessage AddAssistantReply(
        string content,
        string? model,
        int? promptTokens,
        int? completionTokens,
        int? latencyMs,
        DateTimeOffset nowUtc)
    {
        var normalized = NormalizeContent(content, MaxAssistantReplyLength, "Assistant.InvalidReply",
            "La respuesta del asistente no puede estar vacía.");

        var normalizedModel = string.IsNullOrWhiteSpace(model)
            ? null
            : model.Trim().Length > 80
                ? model.Trim()[..80]
                : model.Trim();

        var safePromptTokens = promptTokens is >= 0 ? promptTokens : null;
        var safeCompletionTokens = completionTokens is >= 0 ? completionTokens : null;
        var safeLatencyMs = latencyMs is >= 0 ? latencyMs : null;

        var message = new AssistantMessage(
            Id,
            AssistantMessageRole.Assistant,
            normalized,
            nowUtc,
            normalizedModel,
            safePromptTokens,
            safeCompletionTokens,
            safeLatencyMs);

        _messages.Add(message);
        MessageCount = Math.Max(MessageCount + 1, _messages.Count);
        LastMessageAtUtc = nowUtc;
        return message;
    }

    public void UpdateSourceRoute(string? sourceRoute)
    {
        if (!string.IsNullOrWhiteSpace(sourceRoute))
        {
            SourceRoute = NormalizeRoute(sourceRoute);
        }
    }

    private void EnsureCapacity()
    {
        if (MessageCount >= MaxMessagesPerConversation)
        {
            throw new DomainException(
                "Assistant.ConversationLimitReached",
                "Esta conversación alcanzó el límite de mensajes. Inicia una nueva conversación para continuar.");
        }
    }

    private static string NormalizeContent(string content, int maxLength, string code, string emptyMessage)
    {
        if (string.IsNullOrWhiteSpace(content))
        {
            throw new DomainException(code, emptyMessage);
        }

        var trimmed = content.Trim();
        if (trimmed.Length > maxLength)
        {
            throw new DomainException(
                code,
                $"El mensaje no puede superar los {maxLength} caracteres.");
        }

        return trimmed;
    }

    private static string NormalizeRoute(string? sourceRoute)
    {
        if (string.IsNullOrWhiteSpace(sourceRoute))
        {
            return "/";
        }

        var trimmed = sourceRoute.Trim();
        if (!trimmed.StartsWith('/'))
        {
            trimmed = "/" + trimmed;
        }

        return trimmed.Length > MaxSourceRouteLength ? trimmed[..MaxSourceRouteLength] : trimmed;
    }
}
