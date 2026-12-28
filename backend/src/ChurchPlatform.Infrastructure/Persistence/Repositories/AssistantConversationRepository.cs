using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Assistant;
using Microsoft.EntityFrameworkCore;

namespace ChurchPlatform.Infrastructure.Persistence.Repositories;

public sealed class AssistantConversationRepository(ApplicationDbContext dbContext) : IAssistantConversationRepository
{
    public async Task<AssistantConversation?> GetByIdWithMessagesAsync(
        Guid conversationId,
        CancellationToken cancellationToken = default)
    {
        return await dbContext.AssistantConversations
            .Include(x => x.Messages.OrderBy(m => m.CreatedAtUtc))
            .FirstOrDefaultAsync(x => x.Id == conversationId, cancellationToken);
    }

    public async Task AddAsync(AssistantConversation conversation, CancellationToken cancellationToken = default)
    {
        await dbContext.AssistantConversations.AddAsync(conversation, cancellationToken);
    }

    public async Task AddMessageAsync(AssistantMessage message, CancellationToken cancellationToken = default)
    {
        await dbContext.AssistantMessages.AddAsync(message, cancellationToken);
    }
}
