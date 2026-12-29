using ChurchPlatform.Domain.Events;

namespace ChurchPlatform.Application.Common.Interfaces;

public interface IChurchEventRepository
{
    Task<ChurchEvent?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<bool> SlugExistsAsync(string slug, Guid? excludeId = null, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<ChurchEvent>> ListByMinistryAsync(
        Guid ministryId,
        EventStatus? status,
        bool? upcomingOnly,
        DateOnly? referenceDate,
        string? search,
        CancellationToken cancellationToken = default);
    Task<IReadOnlyList<ChurchEvent>> ListUpcomingPublicAsync(
        DateOnly fromDate,
        int limit,
        CancellationToken cancellationToken = default);
    Task<int> GetMaxDisplayOrderAsync(Guid ministryId, CancellationToken cancellationToken = default);
    Task AddAsync(ChurchEvent churchEvent, CancellationToken cancellationToken = default);
    void Remove(ChurchEvent churchEvent);
}
