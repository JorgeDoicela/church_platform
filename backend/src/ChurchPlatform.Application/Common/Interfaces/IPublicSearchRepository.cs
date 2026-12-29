namespace ChurchPlatform.Application.Common.Interfaces;

public enum PublicSearchScope
{
    All = 0,
    Sermons = 1,
    Series = 2,
    Events = 3,
    Schedules = 4,
    Broadcasts = 5,
    Donations = 6
}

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

public sealed record PublicSeriesSearchHitRow(
    Guid Id,
    string Slug,
    string Title,
    string Description,
    string ScriptureRange,
    string? CoverImageUrl,
    string Status,
    int PublishedSermonCount,
    double RelevanceScore);

public sealed record PublicEventSearchHitRow(
    Guid Id,
    string Slug,
    string Title,
    string Description,
    DateOnly EventDate,
    TimeOnly StartTime,
    TimeOnly? EndTime,
    string Location,
    string ImageUrl,
    bool IsFeatured,
    bool IsUpcoming,
    double RelevanceScore);

public sealed record PublicScheduleSearchHitRow(
    Guid Id,
    string Title,
    string Badge,
    string Description,
    int DayOfWeek,
    TimeOnly StartTime,
    TimeOnly? EndTime,
    string Modality,
    string Location,
    string AudienceNote,
    bool IsLiveStreamed,
    double RelevanceScore);

public sealed record PublicBroadcastSearchHitRow(
    Guid Id,
    string Slug,
    string Title,
    string Description,
    string SpeakerName,
    string SeriesName,
    string ScriptureReference,
    string Status,
    DateTimeOffset ScheduledStartUtc,
    string? ThumbnailUrl,
    double RelevanceScore);

public sealed record PublicDonationSearchHitRow(
    Guid Id,
    string Kind,
    string Title,
    string Snippet,
    string? ScriptureReference,
    string? SuggestedConcept,
    double RelevanceScore);

public sealed record PublicSearchSectionResult<T>(
    IReadOnlyList<T> Items,
    int TotalCount);

public sealed record PublicUnifiedSearchResult(
    PublicSearchSectionResult<PublicSermonSearchHitRow> Sermons,
    PublicSearchSectionResult<PublicSeriesSearchHitRow> Series,
    PublicSearchSectionResult<PublicEventSearchHitRow> Events,
    PublicSearchSectionResult<PublicScheduleSearchHitRow> Schedules,
    PublicSearchSectionResult<PublicBroadcastSearchHitRow> Broadcasts,
    PublicSearchSectionResult<PublicDonationSearchHitRow> Donations);

public sealed record PublicSearchLiveHighlightRow(
    Guid Id,
    string Slug,
    string Title,
    string Status,
    DateTimeOffset ScheduledStartUtc);

public sealed record PublicSearchUpcomingEventRow(
    Guid Id,
    string Slug,
    string Title,
    DateOnly EventDate,
    TimeOnly StartTime,
    string Location);

public sealed record PublicSearchSuggestionsRow(
    PublicSearchLiveHighlightRow? LiveHighlight,
    IReadOnlyList<PublicSearchUpcomingEventRow> UpcomingEvents,
    IReadOnlyList<string> PopularTopics);

public interface IPublicSearchRepository
{
    Task<PublicUnifiedSearchResult> SearchAsync(
        string normalizedQuery,
        string? prefixTsQuery,
        PublicSearchScope scope,
        int limit,
        CancellationToken cancellationToken = default);

    Task<PublicSearchSuggestionsRow> GetSuggestionsAsync(
        CancellationToken cancellationToken = default);
}
