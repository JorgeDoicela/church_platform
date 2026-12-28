using ChurchPlatform.Domain.Assistant;
using ChurchPlatform.Domain.Common;
using Xunit;

namespace ChurchPlatform.Domain.UnitTests;

public sealed class AssistantDomainTests
{
    private static readonly DateTimeOffset FixedNow = new(2026, 12, 28, 17, 30, 0, TimeSpan.Zero);

    [Fact]
    public void Create_NormalizesSourceRouteAndInitializesState()
    {
        var conversation = AssistantConversation.Create("abc123sessionhash", "visitanos", FixedNow);

        Assert.Equal("abc123sessionhash", conversation.VisitorSessionHash);
        Assert.Equal("/visitanos", conversation.SourceRoute);
        Assert.Equal(FixedNow, conversation.CreatedAtUtc);
        Assert.Equal(FixedNow, conversation.LastMessageAtUtc);
        Assert.Equal(0, conversation.MessageCount);
        Assert.Empty(conversation.Messages);
    }

    [Fact]
    public void Create_WithEmptySessionHash_ThrowsDomainException()
    {
        var ex = Assert.Throws<DomainException>(() =>
            AssistantConversation.Create("   ", "/", FixedNow));

        Assert.Equal("Assistant.InvalidSession", ex.Code);
    }

    [Fact]
    public void AddUserAndAssistantMessages_TracksMetadataAndMessageCount()
    {
        var conversation = AssistantConversation.Create("hash-1", "/", FixedNow);
        var replyTime = FixedNow.AddSeconds(2);

        var userMsg = conversation.AddUserMessage("  ¿A qué hora es el culto?  ", FixedNow);
        var botMsg = conversation.AddAssistantReply(
            "Tenemos reuniones los domingos.",
            "llama-3.1-8b-instant",
            promptTokens: 320,
            completionTokens: 42,
            latencyMs: 410,
            nowUtc: replyTime);

        Assert.Equal(AssistantMessageRole.User, userMsg.Role);
        Assert.Equal("¿A qué hora es el culto?", userMsg.Content);
        Assert.Equal(AssistantMessageRole.Assistant, botMsg.Role);
        Assert.Equal("llama-3.1-8b-instant", botMsg.Model);
        Assert.Equal(320, botMsg.PromptTokens);
        Assert.Equal(42, botMsg.CompletionTokens);
        Assert.Equal(410, botMsg.LatencyMs);
        Assert.Equal(2, conversation.MessageCount);
        Assert.Equal(replyTime, conversation.LastMessageAtUtc);
    }

    [Fact]
    public void AddUserMessage_ExceedingMaxLength_ThrowsDomainException()
    {
        var conversation = AssistantConversation.Create("hash-2", "/envivo", FixedNow);
        var tooLong = new string('a', AssistantConversation.MaxUserMessageLength + 1);

        var ex = Assert.Throws<DomainException>(() =>
            conversation.AddUserMessage(tooLong, FixedNow));

        Assert.Equal("Assistant.InvalidMessage", ex.Code);
    }

    [Fact]
    public void AddUserMessage_WhenConversationLimitReached_ThrowsDomainException()
    {
        var conversation = AssistantConversation.Create("hash-3", "/sermones", FixedNow);

        for (var i = 0; i < AssistantConversation.MaxMessagesPerConversation / 2; i++)
        {
            conversation.AddUserMessage($"Pregunta {i}", FixedNow.AddSeconds(i * 2));
            conversation.AddAssistantReply($"Respuesta {i}", "llama-3.1-8b-instant", 10, 10, 50, FixedNow.AddSeconds(i * 2 + 1));
        }

        var ex = Assert.Throws<DomainException>(() =>
            conversation.AddUserMessage("Una más", FixedNow.AddMinutes(5)));

        Assert.Equal("Assistant.ConversationLimitReached", ex.Code);
    }
}
