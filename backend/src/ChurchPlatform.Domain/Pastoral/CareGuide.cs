using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Pastoral;

public sealed partial class CareGuide : AuditableEntity
{
    public const int MaxSlugLength = 140;
    public const int MaxTitleLength = 180;
    public const int MaxSubtitleLength = 240;
    public const int MaxSummaryLength = 500;
    public const int MaxContentLength = 20000;
    public const int MaxGuidedPrayerLength = 2500;

    private CareGuide() { }

    public Guid MinistryId { get; private set; }
    public string Slug { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;
    public string? Subtitle { get; private set; }
    public CareGuideCategory Category { get; private set; }
    public string Summary { get; private set; } = string.Empty;
    public string ContentMarkdown { get; private set; } = string.Empty;
    public string AnchorScripturesJson { get; private set; } = "[]";
    public string? GuidedPrayer { get; private set; }
    public string RelatedSermonIdsJson { get; private set; } = "[]";
    public bool IsFeatured { get; private set; }
    public bool IsCrisisTopic { get; private set; }
    public CareGuideStatus Status { get; private set; }
    public int DisplayOrder { get; private set; }

    public static CareGuide Create(
        Guid ministryId,
        string? slug,
        string title,
        string? subtitle,
        CareGuideCategory category,
        string summary,
        string contentMarkdown,
        string? anchorScripturesJson,
        string? guidedPrayer,
        string? relatedSermonIdsJson,
        bool isFeatured,
        bool isCrisisTopic,
        CareGuideStatus status,
        int displayOrder)
    {
        if (ministryId == Guid.Empty)
        {
            throw new DomainException("CareGuide.InvalidMinistry", "El identificador del ministerio pastoral es obligatorio.");
        }

        var normalizedTitle = ValidateRequiredText(title, MaxTitleLength, "CareGuide.InvalidTitle", "El título de la guía es obligatorio y no debe superar los 180 caracteres.");
        var normalizedSummary = ValidateRequiredText(summary, MaxSummaryLength, "CareGuide.InvalidSummary", "El resumen de la guía es obligatorio y no debe superar los 500 caracteres.");
        var normalizedContent = ValidateRequiredText(contentMarkdown, MaxContentLength, "CareGuide.InvalidContent", "El contenido de la guía es obligatorio y no debe superar los 20000 caracteres.");
        var normalizedSlug = NormalizeSlug(string.IsNullOrWhiteSpace(slug) ? normalizedTitle : slug);

        if (string.IsNullOrWhiteSpace(normalizedSlug))
        {
            throw new DomainException("CareGuide.InvalidSlug", "No se pudo generar un identificador URL (slug) válido para la guía.");
        }

        return new CareGuide
        {
            MinistryId = ministryId,
            Slug = normalizedSlug,
            Title = normalizedTitle,
            Subtitle = NormalizeOptionalText(subtitle, MaxSubtitleLength, "CareGuide.InvalidSubtitle", "El subtítulo no debe superar los 240 caracteres."),
            Category = category,
            Summary = normalizedSummary,
            ContentMarkdown = normalizedContent,
            AnchorScripturesJson = NormalizeJsonArray(anchorScripturesJson),
            GuidedPrayer = NormalizeOptionalText(guidedPrayer, MaxGuidedPrayerLength, "CareGuide.InvalidPrayer", "La oración guiada no debe superar los 2500 caracteres."),
            RelatedSermonIdsJson = NormalizeJsonArray(relatedSermonIdsJson),
            IsFeatured = isFeatured,
            IsCrisisTopic = isCrisisTopic,
            Status = status,
            DisplayOrder = Math.Max(0, displayOrder)
        };
    }

    public void Update(
        string? slug,
        string title,
        string? subtitle,
        CareGuideCategory category,
        string summary,
        string contentMarkdown,
        string? anchorScripturesJson,
        string? guidedPrayer,
        string? relatedSermonIdsJson,
        bool isFeatured,
        bool isCrisisTopic,
        CareGuideStatus status,
        int displayOrder)
    {
        var normalizedTitle = ValidateRequiredText(title, MaxTitleLength, "CareGuide.InvalidTitle", "El título de la guía es obligatorio y no debe superar los 180 caracteres.");
        var normalizedSummary = ValidateRequiredText(summary, MaxSummaryLength, "CareGuide.InvalidSummary", "El resumen de la guía es obligatorio y no debe superar los 500 caracteres.");
        var normalizedContent = ValidateRequiredText(contentMarkdown, MaxContentLength, "CareGuide.InvalidContent", "El contenido de la guía es obligatorio y no debe superar los 20000 caracteres.");
        var normalizedSlug = NormalizeSlug(string.IsNullOrWhiteSpace(slug) ? normalizedTitle : slug);

        if (string.IsNullOrWhiteSpace(normalizedSlug))
        {
            throw new DomainException("CareGuide.InvalidSlug", "No se pudo generar un identificador URL (slug) válido para la guía.");
        }

        Slug = normalizedSlug;
        Title = normalizedTitle;
        Subtitle = NormalizeOptionalText(subtitle, MaxSubtitleLength, "CareGuide.InvalidSubtitle", "El subtítulo no debe superar los 240 caracteres.");
        Category = category;
        Summary = normalizedSummary;
        ContentMarkdown = normalizedContent;
        AnchorScripturesJson = NormalizeJsonArray(anchorScripturesJson);
        GuidedPrayer = NormalizeOptionalText(guidedPrayer, MaxGuidedPrayerLength, "CareGuide.InvalidPrayer", "La oración guiada no debe superar los 2500 caracteres.");
        RelatedSermonIdsJson = NormalizeJsonArray(relatedSermonIdsJson);
        IsFeatured = isFeatured;
        IsCrisisTopic = isCrisisTopic;
        Status = status;
        DisplayOrder = Math.Max(0, displayOrder);
    }

    public void SetStatus(CareGuideStatus status)
    {
        Status = status;
    }

    public void SetDisplayOrder(int displayOrder)
    {
        DisplayOrder = Math.Max(0, displayOrder);
    }

    public static string NormalizeSlug(string input)
    {
        if (string.IsNullOrWhiteSpace(input))
        {
            return string.Empty;
        }

        var formD = input.Trim().ToLowerInvariant().Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder(formD.Length);
        foreach (var ch in formD)
        {
            var category = CharUnicodeInfo.GetUnicodeCategory(ch);
            if (category != UnicodeCategory.NonSpacingMark)
            {
                sb.Append(ch);
            }
        }

        var cleaned = NonSlugCharsRegex().Replace(sb.ToString().Normalize(NormalizationForm.FormC), "-");
        cleaned = MultiHyphenRegex().Replace(cleaned, "-").Trim('-');

        return cleaned.Length > MaxSlugLength
            ? cleaned[..MaxSlugLength].TrimEnd('-')
            : cleaned;
    }

    private static string ValidateRequiredText(string value, int maxLength, string code, string message)
    {
        var trimmed = value?.Trim() ?? string.Empty;
        if (trimmed.Length == 0 || trimmed.Length > maxLength)
        {
            throw new DomainException(code, message);
        }

        return trimmed;
    }

    private static string? NormalizeOptionalText(string? value, int maxLength, string code, string message)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return null;
        }

        var trimmed = value.Trim();
        if (trimmed.Length > maxLength)
        {
            throw new DomainException(code, message);
        }

        return trimmed;
    }

    private static string NormalizeJsonArray(string? json)
    {
        return string.IsNullOrWhiteSpace(json) ? "[]" : json.Trim();
    }

    [GeneratedRegex("[^a-z0-9-]+", RegexOptions.Compiled)]
    private static partial Regex NonSlugCharsRegex();

    [GeneratedRegex("-{2,}", RegexOptions.Compiled)]
    private static partial Regex MultiHyphenRegex();
}
