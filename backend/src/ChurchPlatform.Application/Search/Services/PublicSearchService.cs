using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Application.Search.DTOs;
using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Application.Search.Services;

public interface IPublicSearchService
{
    Task<Result<PublicSearchResponse>> SearchAsync(
        string? query,
        string? scope = null,
        int limit = PublicSearchService.DefaultLimit,
        CancellationToken cancellationToken = default);

    Task<Result<PublicSearchSuggestionsResponse>> GetSuggestionsAsync(
        CancellationToken cancellationToken = default);
}

public sealed partial class PublicSearchService(
    IPublicSearchRepository searchRepository) : IPublicSearchService
{
    public const int MinQueryLength = 2;
    public const int MaxQueryLength = 120;
    public const int DefaultLimit = 6;
    public const int MaxLimit = 20;

    private static readonly string[] DayNamesEs =
    [
        "Domingo",
        "Lunes",
        "Martes",
        "Miércoles",
        "Jueves",
        "Viernes",
        "Sábado"
    ];

    public async Task<Result<PublicSearchResponse>> SearchAsync(
        string? query,
        string? scope = null,
        int limit = DefaultLimit,
        CancellationToken cancellationToken = default)
    {
        var sanitized = CollapseWhitespace(query);
        if (sanitized.Length > MaxQueryLength)
        {
            return Error.Validation(
                "Search.QueryTooLong",
                $"La consulta de búsqueda no puede superar los {MaxQueryLength} caracteres.");
        }

        if (!TryParseScope(scope, out var parsedScope, out var canonicalScope))
        {
            return Error.Validation(
                "Search.InvalidScope",
                "El filtro de búsqueda no es válido. Usa: all, sermons, series, events, schedules, broadcasts o donations.");
        }

        if (sanitized.Length < MinQueryLength)
        {
            return new PublicSearchResponse(
                Query: sanitized,
                Scope: canonicalScope,
                TotalResults: 0,
                TotalSermons: 0,
                Sermons: Array.Empty<PublicSermonSearchHitDto>(),
                TotalSeries: 0,
                Series: Array.Empty<PublicSeriesSearchHitDto>(),
                TotalEvents: 0,
                Events: Array.Empty<PublicEventSearchHitDto>(),
                TotalSchedules: 0,
                Schedules: Array.Empty<PublicScheduleSearchHitDto>(),
                TotalBroadcasts: 0,
                Broadcasts: Array.Empty<PublicBroadcastSearchHitDto>(),
                TotalDonations: 0,
                Donations: Array.Empty<PublicDonationSearchHitDto>());
        }

        var clampedLimit = Math.Clamp(limit, 1, MaxLimit);
        var prefixTsQuery = BuildSafePrefixTsQuery(sanitized);

        var result = await searchRepository.SearchAsync(
            sanitized,
            prefixTsQuery,
            parsedScope,
            clampedLimit,
            cancellationToken);

        var sermons = result.Sermons.Items
            .Select(row => new PublicSermonSearchHitDto(
                row.Id,
                row.Slug,
                row.Title,
                row.Summary,
                row.SpeakerName,
                row.SpeakerRole,
                row.PreachedOn,
                row.ScriptureReference,
                row.BibleBook,
                row.SeriesSlug,
                row.SeriesTitle,
                row.ThumbnailUrl,
                row.DurationSeconds,
                ParseTags(row.TagsJson),
                Math.Round(row.RelevanceScore, 4)))
            .ToList();

        var series = result.Series.Items
            .Select(row => new PublicSeriesSearchHitDto(
                row.Id,
                row.Slug,
                row.Title,
                row.Description,
                row.ScriptureRange,
                row.CoverImageUrl,
                row.Status,
                row.PublishedSermonCount,
                Math.Round(row.RelevanceScore, 4)))
            .ToList();

        var events = result.Events.Items
            .Select(row => new PublicEventSearchHitDto(
                row.Id,
                row.Slug,
                row.Title,
                row.Description,
                row.EventDate,
                row.StartTime,
                row.EndTime,
                row.Location,
                row.ImageUrl,
                row.IsFeatured,
                row.IsUpcoming,
                Math.Round(row.RelevanceScore, 4)))
            .ToList();

        var schedules = result.Schedules.Items
            .Select(row => new PublicScheduleSearchHitDto(
                row.Id,
                row.Title,
                row.Badge,
                row.Description,
                row.DayOfWeek,
                ResolveDayName(row.DayOfWeek),
                row.StartTime,
                row.EndTime,
                row.Modality,
                row.Location,
                row.AudienceNote,
                row.IsLiveStreamed,
                Math.Round(row.RelevanceScore, 4)))
            .ToList();

        var broadcasts = result.Broadcasts.Items
            .Select(row => new PublicBroadcastSearchHitDto(
                row.Id,
                row.Slug,
                row.Title,
                row.Description,
                row.SpeakerName,
                row.SeriesName,
                row.ScriptureReference,
                row.Status,
                row.ScheduledStartUtc,
                row.ThumbnailUrl,
                Math.Round(row.RelevanceScore, 4)))
            .ToList();

        var donations = result.Donations.Items
            .Select(row => new PublicDonationSearchHitDto(
                row.Id,
                row.Kind,
                row.Title,
                row.Snippet,
                row.ScriptureReference,
                row.SuggestedConcept,
                row.Kind == "faq" ? "preguntas-frecuentes" : "destinos-ofrenda",
                Math.Round(row.RelevanceScore, 4)))
            .ToList();

        var totalResults =
            result.Sermons.TotalCount +
            result.Series.TotalCount +
            result.Events.TotalCount +
            result.Schedules.TotalCount +
            result.Broadcasts.TotalCount +
            result.Donations.TotalCount;

        return new PublicSearchResponse(
            Query: sanitized,
            Scope: canonicalScope,
            TotalResults: totalResults,
            TotalSermons: result.Sermons.TotalCount,
            Sermons: sermons,
            TotalSeries: result.Series.TotalCount,
            Series: series,
            TotalEvents: result.Events.TotalCount,
            Events: events,
            TotalSchedules: result.Schedules.TotalCount,
            Schedules: schedules,
            TotalBroadcasts: result.Broadcasts.TotalCount,
            Broadcasts: broadcasts,
            TotalDonations: result.Donations.TotalCount,
            Donations: donations);
    }

    public async Task<Result<PublicSearchSuggestionsResponse>> GetSuggestionsAsync(
        CancellationToken cancellationToken = default)
    {
        var row = await searchRepository.GetSuggestionsAsync(cancellationToken);

        var live = row.LiveHighlight is null
            ? null
            : new PublicSearchLiveHighlightDto(
                row.LiveHighlight.Id,
                row.LiveHighlight.Slug,
                row.LiveHighlight.Title,
                row.LiveHighlight.Status,
                row.LiveHighlight.ScheduledStartUtc);

        var upcomingEvents = row.UpcomingEvents
            .Select(e => new PublicSearchUpcomingEventDto(
                e.Id,
                e.Slug,
                e.Title,
                e.EventDate,
                e.StartTime,
                e.Location))
            .ToList();

        return new PublicSearchSuggestionsResponse(
            LiveHighlight: live,
            UpcomingEvents: upcomingEvents,
            PopularTopics: row.PopularTopics);
    }

    internal static bool TryParseScope(string? rawScope, out PublicSearchScope scope, out string canonical)
    {
        if (string.IsNullOrWhiteSpace(rawScope))
        {
            scope = PublicSearchScope.All;
            canonical = "all";
            return true;
        }

        switch (rawScope.Trim().ToLowerInvariant())
        {
            case "all":
                scope = PublicSearchScope.All;
                canonical = "all";
                return true;
            case "sermons":
                scope = PublicSearchScope.Sermons;
                canonical = "sermons";
                return true;
            case "series":
                scope = PublicSearchScope.Series;
                canonical = "series";
                return true;
            case "events":
                scope = PublicSearchScope.Events;
                canonical = "events";
                return true;
            case "schedules":
                scope = PublicSearchScope.Schedules;
                canonical = "schedules";
                return true;
            case "broadcasts":
                scope = PublicSearchScope.Broadcasts;
                canonical = "broadcasts";
                return true;
            case "donations":
                scope = PublicSearchScope.Donations;
                canonical = "donations";
                return true;
            default:
                scope = PublicSearchScope.All;
                canonical = "all";
                return false;
        }
    }

    internal static string? BuildSafePrefixTsQuery(string rawQuery)
    {
        var folded = RemoveDiacritics(rawQuery).ToLowerInvariant();
        var matches = TokenRegex().Matches(folded);
        if (matches.Count == 0)
        {
            return null;
        }

        var tokens = new List<string>(Math.Min(matches.Count, 8));
        foreach (Match match in matches)
        {
            var token = match.Value;
            if (token.Length == 0)
            {
                continue;
            }

            tokens.Add(token.Length >= 2 ? $"{token}:*" : token);
            if (tokens.Count >= 8)
            {
                break;
            }
        }

        return tokens.Count > 0 ? string.Join(" & ", tokens) : null;
    }

    private static string ResolveDayName(int dayOfWeek)
        => dayOfWeek >= 0 && dayOfWeek < DayNamesEs.Length ? DayNamesEs[dayOfWeek] : string.Empty;

    private static string CollapseWhitespace(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return string.Empty;
        }

        return WhitespaceRegex().Replace(value.Trim(), " ");
    }

    private static string RemoveDiacritics(string value)
    {
        var normalized = value.Normalize(NormalizationForm.FormD);
        var builder = new StringBuilder(normalized.Length);

        foreach (var ch in normalized)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(ch) != UnicodeCategory.NonSpacingMark)
            {
                builder.Append(ch);
            }
        }

        return builder.ToString().Normalize(NormalizationForm.FormC);
    }

    private static IReadOnlyList<string> ParseTags(string tagsJson)
    {
        if (string.IsNullOrWhiteSpace(tagsJson))
        {
            return Array.Empty<string>();
        }

        try
        {
            return JsonSerializer.Deserialize<List<string>>(tagsJson) ?? [];
        }
        catch (JsonException)
        {
            return Array.Empty<string>();
        }
    }

    [GeneratedRegex(@"\s+", RegexOptions.Compiled)]
    private static partial Regex WhitespaceRegex();

    [GeneratedRegex(@"[\p{L}\p{Nd}]+", RegexOptions.Compiled)]
    private static partial Regex TokenRegex();
}
