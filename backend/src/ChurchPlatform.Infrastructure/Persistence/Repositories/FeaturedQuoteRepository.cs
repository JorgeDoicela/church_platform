using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Communications;
using Microsoft.EntityFrameworkCore;

namespace ChurchPlatform.Infrastructure.Persistence.Repositories;

public sealed class FeaturedQuoteRepository(ApplicationDbContext dbContext) : IFeaturedQuoteRepository
{
    public Task<FeaturedQuote?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
        dbContext.FeaturedQuotes.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public Task<FeaturedQuote?> GetActivePublicAsync(CancellationToken cancellationToken = default) =>
        dbContext.FeaturedQuotes
            .AsNoTracking()
            .Where(x => x.IsActive)
            .OrderByDescending(x => x.UpdatedAtUtc ?? x.CreatedAtUtc)
            .FirstOrDefaultAsync(cancellationToken);

    public async Task<IReadOnlyList<FeaturedQuote>> ListByMinistryAsync(
        Guid ministryId,
        CancellationToken cancellationToken = default) =>
        await dbContext.FeaturedQuotes
            .AsNoTracking()
            .Where(x => x.MinistryId == ministryId)
            .OrderByDescending(x => x.IsActive)
            .ThenByDescending(x => x.UpdatedAtUtc ?? x.CreatedAtUtc)
            .ToListAsync(cancellationToken);

    public async Task DeactivateAllByMinistryAsync(
        Guid ministryId,
        Guid? exceptQuoteId = null,
        CancellationToken cancellationToken = default)
    {
        var actives = await dbContext.FeaturedQuotes
            .Where(x => x.MinistryId == ministryId && x.IsActive && (!exceptQuoteId.HasValue || x.Id != exceptQuoteId.Value))
            .ToListAsync(cancellationToken);

        foreach (var item in actives)
        {
            item.Deactivate();
        }
    }

    public async Task AddAsync(FeaturedQuote quote, CancellationToken cancellationToken = default) =>
        await dbContext.FeaturedQuotes.AddAsync(quote, cancellationToken);

    public void Remove(FeaturedQuote quote) =>
        dbContext.FeaturedQuotes.Remove(quote);
}
