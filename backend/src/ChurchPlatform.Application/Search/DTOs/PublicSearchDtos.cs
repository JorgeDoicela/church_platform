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

public sealed record PublicSearchResponse(
    string Query,
    int TotalSermons,
    IReadOnlyList<PublicSermonSearchHitDto> Sermons);
