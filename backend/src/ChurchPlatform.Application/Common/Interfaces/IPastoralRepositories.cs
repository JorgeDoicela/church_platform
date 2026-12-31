using ChurchPlatform.Domain.Pastoral;

namespace ChurchPlatform.Application.Common.Interfaces;

public interface ICareGuideRepository
{
    Task<IReadOnlyList<CareGuide>> ListPublishedPublicAsync(CancellationToken cancellationToken = default);
    Task<CareGuide?> GetPublishedBySlugAsync(string slug, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<CareGuide>> ListByMinistryAsync(
        Guid ministryId,
        CareGuideCategory? category = null,
        CareGuideStatus? status = null,
        string? search = null,
        CancellationToken cancellationToken = default);
    Task<CareGuide?> GetByIdAsync(Guid guideId, CancellationToken cancellationToken = default);
    Task<bool> ExistsSlugAsync(string slug, Guid? excludeId = null, CancellationToken cancellationToken = default);
    Task<int> GetNextDisplayOrderAsync(Guid ministryId, CancellationToken cancellationToken = default);
    Task AddAsync(CareGuide guide, CancellationToken cancellationToken = default);
    void Remove(CareGuide guide);
}

public interface ICareRequestRepository
{
    Task<IReadOnlyList<CareRequest>> ListByMinistryAsync(
        Guid ministryId,
        CareRequestStatus? status = null,
        CareRequestType? requestType = null,
        CareRequestUrgency? urgency = null,
        string? search = null,
        CancellationToken cancellationToken = default);
    Task<CareRequest?> GetByIdAsync(Guid requestId, CancellationToken cancellationToken = default);
    Task AddAsync(CareRequest request, CancellationToken cancellationToken = default);
    void Remove(CareRequest request);
}
