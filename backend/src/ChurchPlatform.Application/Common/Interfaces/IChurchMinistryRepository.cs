using ChurchPlatform.Domain.Ministries;

namespace ChurchPlatform.Application.Common.Interfaces;

public interface IChurchMinistryRepository
{
    Task<ChurchMinistry?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<bool> SlugExistsAsync(string slug, Guid? excludeId = null, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<ChurchMinistry>> ListByMinistryAsync(
        Guid ministryId,
        bool? isActive,
        string? search,
        CancellationToken cancellationToken = default);
    Task<IReadOnlyList<ChurchMinistry>> ListPublicActiveAsync(CancellationToken cancellationToken = default);
    Task<int> GetMaxDisplayOrderAsync(Guid ministryId, CancellationToken cancellationToken = default);
    Task AddAsync(ChurchMinistry churchMinistry, CancellationToken cancellationToken = default);
    void Remove(ChurchMinistry churchMinistry);
}
