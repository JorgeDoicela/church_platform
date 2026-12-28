namespace ChurchPlatform.Application.Common.Interfaces;

public sealed record PublicSermonSearchHitRow(
    Guid Id,
    string Slug,
    string Title,
    string Summary,
    string SpeakerName,
    string SpeakerRole,
    DateOnly PreachedOn,
    string ScriptureReference,
    string BibleBook,
    string? SeriesSlug,
    string? SeriesTitle,
    string? ThumbnailUrl,
    int? DurationSeconds,
    string TagsJson,
    double RelevanceScore);

public sealed record PublicSermonSearchResult(
    IReadOnlyList<PublicSermonSearchHitRow> Items,
    int TotalCount);

public interface IPublicSearchRepository
{
    Task<PublicSermonSearchResult> SearchPublishedSermonsAsync(
        string normalizedQuery,
        string? prefixTsQuery,
        int limit,
        CancellationToken cancellationToken = default);
}
