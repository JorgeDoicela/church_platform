using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Pastoral;

public sealed class CareVideo : AuditableEntity
{
    public const int MaxTitleLength = 180;
    public const int MaxDescriptionLength = 600;
    public const int MaxUrlLength = 1000;
    public const int MaxSpeakerLength = 120;
    public const int MaxDurationLength = 32;
    public const int MaxRelatedGuideSlugLength = 140;

    private CareVideo() { }

    public Guid MinistryId { get; private set; }
    public string Title { get; private set; } = string.Empty;
    public string? Description { get; private set; }
    public CareGuideCategory Category { get; private set; }
    public string? RelatedGuideSlug { get; private set; }
    public CareVideoPlatform Platform { get; private set; }
    public string OriginalUrl { get; private set; } = string.Empty;
    public string NormalizedUrl { get; private set; } = string.Empty;
    public string? EmbedUrl { get; private set; }
    public string? ExternalVideoId { get; private set; }
    public bool SupportsEmbed { get; private set; }
    public bool IsVertical { get; private set; }
    public string? ThumbnailUrl { get; private set; }
    public string? SpeakerName { get; private set; }
    public string? DurationLabel { get; private set; }
    public bool IsFeatured { get; private set; }
    public bool IsActive { get; private set; }
    public int DisplayOrder { get; private set; }

    public static CareVideo Create(
        Guid ministryId,
        string title,
        string? description,
        CareGuideCategory category,
        string? relatedGuideSlug,
        string videoUrl,
        bool? isVerticalOverride,
        string? thumbnailUrl,
        string? speakerName,
        string? durationLabel,
        bool isFeatured,
        bool isActive,
        int displayOrder)
    {
        if (ministryId == Guid.Empty)
        {
            throw new DomainException("CareVideo.InvalidMinistry", "El identificador del ministerio es obligatorio.");
        }

        var normalizedTitle = ValidateRequired(title, MaxTitleLength, "CareVideo.InvalidTitle", "El título del video es obligatorio (máximo 180 caracteres).");
        var parsedUrl = CareVideoUrl.Parse(videoUrl);

        return new CareVideo
        {
            MinistryId = ministryId,
            Title = normalizedTitle,
            Description = NormalizeOptional(description, MaxDescriptionLength, "CareVideo.InvalidDescription", "La descripción no debe superar los 600 caracteres."),
            Category = category,
            RelatedGuideSlug = NormalizeGuideSlug(relatedGuideSlug),
            Platform = parsedUrl.Platform,
            OriginalUrl = videoUrl.Trim(),
            NormalizedUrl = parsedUrl.NormalizedUrl,
            EmbedUrl = parsedUrl.EmbedUrl,
            ExternalVideoId = parsedUrl.ExternalVideoId,
            SupportsEmbed = parsedUrl.SupportsEmbed,
            IsVertical = isVerticalOverride ?? parsedUrl.IsVertical,
            ThumbnailUrl = NormalizeOptional(thumbnailUrl, MaxUrlLength, "CareVideo.InvalidThumbnail", "La URL de portada excede los 1000 caracteres.")
                ?? parsedUrl.SuggestedThumbnailUrl,
            SpeakerName = NormalizeOptional(speakerName, MaxSpeakerLength, "CareVideo.InvalidSpeaker", "El nombre del expositor no debe superar los 120 caracteres."),
            DurationLabel = NormalizeOptional(durationLabel, MaxDurationLength, "CareVideo.InvalidDuration", "La duración no debe superar los 32 caracteres."),
            IsFeatured = isFeatured,
            IsActive = isActive,
            DisplayOrder = Math.Max(0, displayOrder)
        };
    }

    public void Update(
        string title,
        string? description,
        CareGuideCategory category,
        string? relatedGuideSlug,
        string videoUrl,
        bool? isVerticalOverride,
        string? thumbnailUrl,
        string? speakerName,
        string? durationLabel,
        bool isFeatured,
        bool isActive,
        int displayOrder)
    {
        var normalizedTitle = ValidateRequired(title, MaxTitleLength, "CareVideo.InvalidTitle", "El título del video es obligatorio (máximo 180 caracteres).");
        var parsedUrl = CareVideoUrl.Parse(videoUrl);

        Title = normalizedTitle;
        Description = NormalizeOptional(description, MaxDescriptionLength, "CareVideo.InvalidDescription", "La descripción no debe superar los 600 caracteres.");
        Category = category;
        RelatedGuideSlug = NormalizeGuideSlug(relatedGuideSlug);
        Platform = parsedUrl.Platform;
        OriginalUrl = videoUrl.Trim();
        NormalizedUrl = parsedUrl.NormalizedUrl;
        EmbedUrl = parsedUrl.EmbedUrl;
        ExternalVideoId = parsedUrl.ExternalVideoId;
        SupportsEmbed = parsedUrl.SupportsEmbed;
        IsVertical = isVerticalOverride ?? parsedUrl.IsVertical;
        ThumbnailUrl = NormalizeOptional(thumbnailUrl, MaxUrlLength, "CareVideo.InvalidThumbnail", "La URL de portada excede los 1000 caracteres.")
            ?? parsedUrl.SuggestedThumbnailUrl;
        SpeakerName = NormalizeOptional(speakerName, MaxSpeakerLength, "CareVideo.InvalidSpeaker", "El nombre del expositor no debe superar los 120 caracteres.");
        DurationLabel = NormalizeOptional(durationLabel, MaxDurationLength, "CareVideo.InvalidDuration", "La duración no debe superar los 32 caracteres.");
        IsFeatured = isFeatured;
        IsActive = isActive;
        DisplayOrder = Math.Max(0, displayOrder);
    }

    public void SetThumbnailUrl(string? thumbnailUrl)
    {
        ThumbnailUrl = NormalizeOptional(thumbnailUrl, MaxUrlLength, "CareVideo.InvalidThumbnail", "La URL de portada excede los 1000 caracteres.");
    }

    public void SetActive(bool isActive) => IsActive = isActive;

    public void SetDisplayOrder(int displayOrder) => DisplayOrder = Math.Max(0, displayOrder);

    private static string ValidateRequired(string value, int maxLength, string code, string message)
    {
        var trimmed = value?.Trim() ?? string.Empty;
        if (trimmed.Length == 0 || trimmed.Length > maxLength)
        {
            throw new DomainException(code, message);
        }

        return trimmed;
    }

    private static string? NormalizeOptional(string? value, int maxLength, string code, string message)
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

    private static string? NormalizeGuideSlug(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return null;
        }

        var normalized = CareGuide.NormalizeSlug(value);
        if (string.IsNullOrWhiteSpace(normalized))
        {
            return null;
        }

        return normalized.Length > MaxRelatedGuideSlugLength
            ? normalized[..MaxRelatedGuideSlugLength].TrimEnd('-')
            : normalized;
    }
}
