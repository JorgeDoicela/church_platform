namespace ChurchPlatform.Application.Search.DTOs;

public sealed record PublicSermonSearchHitDto(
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
    IReadOnlyList<string> Tags,
    double RelevanceScore);

public sealed record PublicSeriesSearchHitDto(
    Guid Id,
    string Slug,
    string Title,
    string Description,
    string ScriptureRange,
    string? CoverImageUrl,
    string Status,
    int PublishedSermonCount,
    double RelevanceScore);

public sealed record PublicEventSearchHitDto(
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

public sealed record PublicScheduleSearchHitDto(
    Guid Id,
    string Title,
    string Badge,
    string Description,
    int DayOfWeek,
    string DayName,
    TimeOnly StartTime,
    TimeOnly? EndTime,
    string Modality,
    string Location,
    string AudienceNote,
    bool IsLiveStreamed,
    double RelevanceScore);

public sealed record PublicBroadcastSearchHitDto(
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

public sealed record PublicDonationSearchHitDto(
    Guid Id,
    string Kind,
    string Title,
    string Snippet,
    string? ScriptureReference,
    string? SuggestedConcept,
    string Fragment,
    double RelevanceScore);

public sealed record PublicSearchResponse(
    string Query,
    string Scope,
    int TotalResults,
    int TotalSermons,
    IReadOnlyList<PublicSermonSearchHitDto> Sermons,
    int TotalSeries,
    IReadOnlyList<PublicSeriesSearchHitDto> Series,
    int TotalEvents,
    IReadOnlyList<PublicEventSearchHitDto> Events,
    int TotalSchedules,
    IReadOnlyList<PublicScheduleSearchHitDto> Schedules,
    int TotalBroadcasts,
    IReadOnlyList<PublicBroadcastSearchHitDto> Broadcasts,
    int TotalDonations,
    IReadOnlyList<PublicDonationSearchHitDto> Donations);

public sealed record PublicSearchLiveHighlightDto(
    Guid Id,
    string Slug,
    string Title,
    string Status,
    DateTimeOffset ScheduledStartUtc);

public sealed record PublicSearchUpcomingEventDto(
    Guid Id,
    string Slug,
    string Title,
    DateOnly EventDate,
    TimeOnly StartTime,
    string Location);

public sealed record PublicSearchSuggestionsResponse(
    PublicSearchLiveHighlightDto? LiveHighlight,
    IReadOnlyList<PublicSearchUpcomingEventDto> UpcomingEvents,
    IReadOnlyList<string> PopularTopics);
