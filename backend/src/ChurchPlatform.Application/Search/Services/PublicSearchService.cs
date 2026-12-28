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
        int limit = 8,
        CancellationToken cancellationToken = default);
}

public sealed partial class PublicSearchService(
    IPublicSearchRepository searchRepository) : IPublicSearchService
{
    public const int MinQueryLength = 2;
    public const int MaxQueryLength = 120;
    public const int DefaultLimit = 8;
    public const int MaxLimit = 20;

    public async Task<Result<PublicSearchResponse>> SearchAsync(
        string? query,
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

        if (sanitized.Length < MinQueryLength)
        {
            return new PublicSearchResponse(
                Query: sanitized,
                TotalSermons: 0,
                Sermons: Array.Empty<PublicSermonSearchHitDto>());
        }

        var clampedLimit = Math.Clamp(limit, 1, MaxLimit);
        var prefixTsQuery = BuildSafePrefixTsQuery(sanitized);

        var result = await searchRepository.SearchPublishedSermonsAsync(
            sanitized,
            prefixTsQuery,
            clampedLimit,
            cancellationToken);

        var sermons = result.Items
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

        return new PublicSearchResponse(
            Query: sanitized,
            TotalSermons: result.TotalCount,
            Sermons: sermons);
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
