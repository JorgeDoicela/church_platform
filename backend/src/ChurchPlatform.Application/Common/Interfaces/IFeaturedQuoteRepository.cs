using ChurchPlatform.Domain.Communications;

namespace ChurchPlatform.Application.Common.Interfaces;

public interface IFeaturedQuoteRepository
{
    Task<FeaturedQuote?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<FeaturedQuote?> GetActivePublicAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<FeaturedQuote>> ListByMinistryAsync(Guid ministryId, CancellationToken cancellationToken = default);
    Task DeactivateAllByMinistryAsync(Guid ministryId, Guid? exceptQuoteId = null, CancellationToken cancellationToken = default);
    Task AddAsync(FeaturedQuote quote, CancellationToken cancellationToken = default);
    void Remove(FeaturedQuote quote);
}
