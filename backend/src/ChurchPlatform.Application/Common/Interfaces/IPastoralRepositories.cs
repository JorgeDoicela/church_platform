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

public interface IScriptureTopicRepository
{
    Task<IReadOnlyList<ScriptureTopic>> ListActivePublicWithCardsAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<ScriptureTopic>> ListAllAdminWithCardsAsync(CancellationToken cancellationToken = default);
    Task<ScriptureTopic?> GetByIdWithCardsAsync(Guid topicId, CancellationToken cancellationToken = default);
    Task<ScriptureCard?> GetCardByIdAsync(Guid cardId, CancellationToken cancellationToken = default);
    Task<bool> ExistsSlugAsync(string slug, Guid? excludeId = null, CancellationToken cancellationToken = default);
    Task<int> GetNextTopicDisplayOrderAsync(CancellationToken cancellationToken = default);
    Task<int> GetNextCardDisplayOrderAsync(Guid topicId, CancellationToken cancellationToken = default);
    Task AddTopicAsync(ScriptureTopic topic, CancellationToken cancellationToken = default);
    Task AddCardAsync(ScriptureCard card, CancellationToken cancellationToken = default);
    void RemoveTopic(ScriptureTopic topic);
    void RemoveCard(ScriptureCard card);
}

public interface ICareVideoRepository
{
    Task<IReadOnlyList<CareVideo>> ListActivePublicAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<CareVideo>> ListActiveByGuideAsync(string guideSlug, CareGuideCategory category, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<CareVideo>> ListAllAdminAsync(
        CareGuideCategory? category = null,
        bool? isActive = null,
        string? search = null,
        CancellationToken cancellationToken = default);
    Task<CareVideo?> GetByIdAsync(Guid videoId, CancellationToken cancellationToken = default);
    Task<int> GetNextDisplayOrderAsync(CancellationToken cancellationToken = default);
    Task AddAsync(CareVideo video, CancellationToken cancellationToken = default);
    void Remove(CareVideo video);
}

public sealed record ResolvedCareVideoMetadata(
    CareVideoPlatform Platform,
    string NormalizedUrl,
    string? EmbedUrl,
    string? ExternalVideoId,
    string? SuggestedTitle,
    string? SuggestedAuthor,
    string? SuggestedThumbnailUrl,
    bool SupportsEmbed,
    bool IsVertical);

public interface ICareVideoMetadataProvider
{
    Task<ResolvedCareVideoMetadata> ResolveAsync(string rawUrl, CancellationToken cancellationToken = default);
}
