using System.Security.Cryptography;
using System.Text;
using ChurchPlatform.Application.Assistant.DTOs;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Assistant;
using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Application.Assistant.Services;

public interface IAssistantService
{
    Task<Result<AssistantChatResponseDto>> SendMessageAsync(
        SendAssistantMessageRequest request,
        string clientFingerprint,
        CancellationToken cancellationToken = default);
}

public sealed class AssistantService(
    IAssistantConversationRepository conversationRepository,
    IAssistantChatClient chatClient,
    IAssistantContextProvider contextProvider,
    IAnalyticsSaltProvider saltProvider,
    IDateTimeProvider dateTimeProvider,
    IUnitOfWork unitOfWork) : IAssistantService
{
    private const int MaxHistoryMessagesForPrompt = 8;

    public async Task<Result<AssistantChatResponseDto>> SendMessageAsync(
        SendAssistantMessageRequest request,
        string clientFingerprint,
        CancellationToken cancellationToken = default)
    {
        if (!chatClient.IsConfigured)
        {
            return Error.ServiceUnavailable(
                "Assistant.Unavailable",
                "El asistente virtual no está disponible en este momento.");
        }

        if (string.IsNullOrWhiteSpace(request.Message))
        {
            return Error.Validation(
                "Assistant.EmptyMessage",
                "Escribe una pregunta antes de enviar.");
        }

        var trimmedMessage = request.Message.Trim();
        if (trimmedMessage.Length > AssistantConversation.MaxUserMessageLength)
        {
            return Error.Validation(
                "Assistant.MessageTooLong",
                $"Tu pregunta no puede superar los {AssistantConversation.MaxUserMessageLength} caracteres.");
        }

        var nowUtc = dateTimeProvider.UtcNow;
        var sessionHash = ComputeVisitorSessionHash(clientFingerprint);

        AssistantConversation? existingConversation = null;
        if (request.ConversationId is { } conversationId && conversationId != Guid.Empty)
        {
            var candidate = await conversationRepository.GetByIdWithMessagesAsync(conversationId, cancellationToken);
            if (candidate is not null &&
                string.Equals(candidate.VisitorSessionHash, sessionHash, StringComparison.Ordinal))
            {
                existingConversation = candidate;
            }
        }

        if (existingConversation is not null &&
            existingConversation.MessageCount + 2 > AssistantConversation.MaxMessagesPerConversation)
        {
            return Error.Validation(
                "Assistant.ConversationLimitReached",
                "Esta conversación alcanzó el límite de mensajes. Inicia una nueva conversación para continuar.");
        }

        var contextSnapshot = await contextProvider.GetContextAsync(cancellationToken);
        var promptMessages = BuildPromptMessages(contextSnapshot.FormattedContext, existingConversation, trimmedMessage);

        var providerResponse = await chatClient.CompleteAsync(promptMessages, cancellationToken);
        if (!providerResponse.IsSuccess || providerResponse.Completion is null)
        {
            return MapProviderError(providerResponse.FailureReason);
        }

        var completion = providerResponse.Completion;
        var responseTimestamp = dateTimeProvider.UtcNow;

        AssistantConversation conversation;
        if (existingConversation is null)
        {
            conversation = AssistantConversation.Create(sessionHash, request.SourceRoute, nowUtc);
            conversation.AddUserMessage(trimmedMessage, nowUtc);
            conversation.AddAssistantReply(
                completion.Content,
                completion.Model,
                completion.PromptTokens,
                completion.CompletionTokens,
                completion.LatencyMs,
                responseTimestamp);

            await conversationRepository.AddAsync(conversation, cancellationToken);
        }
        else
        {
            conversation = existingConversation;
            conversation.UpdateSourceRoute(request.SourceRoute);
            var userMsg = conversation.AddUserMessage(trimmedMessage, nowUtc);
            var assistantMsg = conversation.AddAssistantReply(
                completion.Content,
                completion.Model,
                completion.PromptTokens,
                completion.CompletionTokens,
                completion.LatencyMs,
                responseTimestamp);

            await conversationRepository.AddMessageAsync(userMsg, cancellationToken);
            await conversationRepository.AddMessageAsync(assistantMsg, cancellationToken);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);

        var remaining = Math.Max(0, (AssistantConversation.MaxMessagesPerConversation - conversation.MessageCount) / 2);

        return new AssistantChatResponseDto(
            conversation.Id,
            completion.Content,
            responseTimestamp,
            remaining);
    }

    private static List<AssistantPromptMessage> BuildPromptMessages(
        string systemPrompt,
        AssistantConversation? existingConversation,
        string currentUserMessage)
    {
        var messages = new List<AssistantPromptMessage>(MaxHistoryMessagesForPrompt + 2)
        {
            new("system", systemPrompt)
        };

        if (existingConversation is not null && existingConversation.Messages.Count > 0)
        {
            var recentHistory = existingConversation.Messages
                .OrderBy(m => m.CreatedAtUtc)
                .TakeLast(MaxHistoryMessagesForPrompt);

            foreach (var item in recentHistory)
            {
                var role = item.Role == AssistantMessageRole.User ? "user" : "assistant";
                messages.Add(new AssistantPromptMessage(role, item.Content));
            }
        }

        messages.Add(new AssistantPromptMessage("user", currentUserMessage));
        return messages;
    }

    private string ComputeVisitorSessionHash(string clientFingerprint)
    {
        var normalized = string.IsNullOrWhiteSpace(clientFingerprint) ? "anonymous" : clientFingerprint.Trim();
        var raw = $"{saltProvider.GetSalt()}|assistant|{normalized}";
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(raw));
        return Convert.ToHexString(bytes).ToLowerInvariant();
    }

    private static Error MapProviderError(AssistantProviderFailureReason? reason) =>
        reason switch
        {
            AssistantProviderFailureReason.RateLimited => Error.ServiceUnavailable(
                "Assistant.Busy",
                "El asistente está recibiendo muchas consultas en este momento. Intenta de nuevo en unos segundos."),
            AssistantProviderFailureReason.Timeout => Error.ServiceUnavailable(
                "Assistant.Timeout",
                "La respuesta tardó más de lo esperado. Por favor, intenta nuevamente."),
            _ => Error.ServiceUnavailable(
                "Assistant.Unavailable",
                "No pudimos conectar con el asistente en este momento. Intenta nuevamente más tarde.")
        };
}
