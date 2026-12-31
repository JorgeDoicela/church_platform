using System.ComponentModel.DataAnnotations;
using ChurchPlatform.Domain.Pastoral;

namespace ChurchPlatform.Application.Pastoral.DTOs;

public sealed record AnchorScriptureDto(
    [Required, MaxLength(120)] string Reference,
    [Required, MaxLength(1000)] string Text);

public sealed record RelatedSermonSummaryDto(
    Guid Id,
    string Slug,
    string Title,
    string SpeakerName,
    DateOnly PreachedDate,
    string? ScriptureReference);

public sealed record PublicCareGuideSummaryDto(
    Guid Id,
    string Slug,
    string Title,
    string? Subtitle,
    CareGuideCategory Category,
    string Summary,
    bool IsFeatured,
    bool IsCrisisTopic,
    int DisplayOrder);

public sealed record PublicCareGuideDetailDto(
    Guid Id,
    string Slug,
    string Title,
    string? Subtitle,
    CareGuideCategory Category,
    string Summary,
    string ContentMarkdown,
    IReadOnlyList<AnchorScriptureDto> AnchorScriptures,
    string? GuidedPrayer,
    IReadOnlyList<RelatedSermonSummaryDto> RelatedSermons,
    IReadOnlyList<PublicCareVideoDto> RelatedVideos,
    bool IsFeatured,
    bool IsCrisisTopic,
    DateTimeOffset? UpdatedAtUtc);

public sealed record PublicScriptureCardDto(
    Guid Id,
    string Reference,
    string Text,
    string Reflection,
    string Prayer,
    int DisplayOrder);

public sealed record PublicScriptureTopicDto(
    Guid Id,
    string Slug,
    string Label,
    string Intro,
    string? RelatedGuideSlug,
    int DisplayOrder,
    IReadOnlyList<PublicScriptureCardDto> Verses);

public sealed record PublicCareVideoDto(
    Guid Id,
    string Title,
    string? Description,
    CareGuideCategory Category,
    string? RelatedGuideSlug,
    CareVideoPlatform Platform,
    string NormalizedUrl,
    string? EmbedUrl,
    bool SupportsEmbed,
    bool IsVertical,
    string? ThumbnailUrl,
    string? SpeakerName,
    string? DurationLabel,
    bool IsFeatured,
    int DisplayOrder);

public sealed record PublicPastoralOverviewDto(
    IReadOnlyList<PublicCareGuideSummaryDto> Guides,
    IReadOnlyList<PublicScriptureTopicDto> ScriptureTopics,
    IReadOnlyList<PublicCareVideoDto> Videos,
    bool RequiresTurnstile,
    string? TurnstileSiteKey);

public sealed record SubmitCareRequestDto(
    CareRequestType RequestType,
    [MaxLength(140)] string? TopicSlug,
    [MaxLength(120)] string? RequesterName,
    bool IsAnonymous,
    ContactPreference PreferredContactMethod,
    [MaxLength(200)] string? ContactValue,
    [Required, MinLength(10), MaxLength(3000)] string Message,
    CareRequestUrgency UrgencyLevel,
    [MaxLength(2048)] string? TurnstileToken);

public sealed record CareRequestSubmittedDto(
    Guid RequestId,
    string ConfirmationMessage);

public sealed record CareGuideAdminDto(
    Guid Id,
    Guid MinistryId,
    string Slug,
    string Title,
    string? Subtitle,
    CareGuideCategory Category,
    string Summary,
    string ContentMarkdown,
    IReadOnlyList<AnchorScriptureDto> AnchorScriptures,
    string? GuidedPrayer,
    IReadOnlyList<Guid> RelatedSermonIds,
    bool IsFeatured,
    bool IsCrisisTopic,
    CareGuideStatus Status,
    int DisplayOrder,
    DateTimeOffset CreatedAtUtc,
    DateTimeOffset? UpdatedAtUtc);

public sealed record CreateCareGuideRequest(
    [MaxLength(140)] string? Slug,
    [Required, MaxLength(180)] string Title,
    [MaxLength(240)] string? Subtitle,
    CareGuideCategory Category,
    [Required, MaxLength(500)] string Summary,
    [Required, MaxLength(20000)] string ContentMarkdown,
    IReadOnlyList<AnchorScriptureDto>? AnchorScriptures,
    [MaxLength(2500)] string? GuidedPrayer,
    IReadOnlyList<Guid>? RelatedSermonIds,
    bool IsFeatured,
    bool IsCrisisTopic,
    CareGuideStatus Status,
    int? DisplayOrder);

public sealed record UpdateCareGuideRequest(
    [MaxLength(140)] string? Slug,
    [Required, MaxLength(180)] string Title,
    [MaxLength(240)] string? Subtitle,
    CareGuideCategory Category,
    [Required, MaxLength(500)] string Summary,
    [Required, MaxLength(20000)] string ContentMarkdown,
    IReadOnlyList<AnchorScriptureDto>? AnchorScriptures,
    [MaxLength(2500)] string? GuidedPrayer,
    IReadOnlyList<Guid>? RelatedSermonIds,
    bool IsFeatured,
    bool IsCrisisTopic,
    CareGuideStatus Status,
    int DisplayOrder);

public sealed record UpdateCareGuideStatusRequest(
    CareGuideStatus Status);

public sealed record ReorderCareGuidesRequest(
    [Required, MinLength(1)] IReadOnlyList<Guid> OrderedIds);

public sealed record CareRequestAdminDto(
    Guid Id,
    Guid MinistryId,
    CareRequestType RequestType,
    string? TopicSlug,
    string? RequesterName,
    bool IsAnonymous,
    ContactPreference PreferredContactMethod,
    string? ContactValue,
    string Message,
    CareRequestUrgency UrgencyLevel,
    CareRequestStatus Status,
    Guid? AssignedUserId,
    string? InternalNotes,
    DateTimeOffset? ReviewedAtUtc,
    DateTimeOffset CreatedAtUtc,
    DateTimeOffset? UpdatedAtUtc);

public sealed record UpdateCareRequestTrackingRequest(
    CareRequestStatus Status,
    Guid? AssignedUserId,
    [MaxLength(4000)] string? InternalNotes);

public sealed record ScriptureCardAdminDto(
    Guid Id,
    Guid TopicId,
    string Reference,
    string VerseText,
    string Reflection,
    string Prayer,
    bool IsActive,
    int DisplayOrder,
    DateTimeOffset CreatedAtUtc,
    DateTimeOffset? UpdatedAtUtc);

public sealed record ScriptureTopicAdminDto(
    Guid Id,
    Guid MinistryId,
    string Slug,
    string Label,
    string Intro,
    string? RelatedGuideSlug,
    bool IsActive,
    int DisplayOrder,
    IReadOnlyList<ScriptureCardAdminDto> Cards,
    DateTimeOffset CreatedAtUtc,
    DateTimeOffset? UpdatedAtUtc);

public sealed record SaveScriptureTopicRequest(
    [MaxLength(100)] string? Slug,
    [Required, MaxLength(100)] string Label,
    [Required, MaxLength(400)] string Intro,
    [MaxLength(140)] string? RelatedGuideSlug,
    bool IsActive,
    int? DisplayOrder);

public sealed record SaveScriptureCardRequest(
    [Required, MaxLength(120)] string Reference,
    [Required, MaxLength(1200)] string VerseText,
    [Required, MaxLength(600)] string Reflection,
    [Required, MaxLength(600)] string Prayer,
    bool IsActive,
    int? DisplayOrder);

public sealed record CareVideoAdminDto(
    Guid Id,
    Guid MinistryId,
    string Title,
    string? Description,
    CareGuideCategory Category,
    string? RelatedGuideSlug,
    CareVideoPlatform Platform,
    string OriginalUrl,
    string NormalizedUrl,
    string? EmbedUrl,
    string? ExternalVideoId,
    bool SupportsEmbed,
    bool IsVertical,
    string? ThumbnailUrl,
    string? SpeakerName,
    string? DurationLabel,
    bool IsFeatured,
    bool IsActive,
    int DisplayOrder,
    DateTimeOffset CreatedAtUtc,
    DateTimeOffset? UpdatedAtUtc);

public sealed record ResolveCareVideoUrlRequest(
    [Required, MaxLength(1000)] string Url);

public sealed record ResolvedCareVideoUrlDto(
    CareVideoPlatform Platform,
    string NormalizedUrl,
    string? EmbedUrl,
    string? ExternalVideoId,
    string? SuggestedTitle,
    string? SuggestedAuthor,
    string? SuggestedThumbnailUrl,
    bool SupportsEmbed,
    bool IsVertical);

public sealed record SaveCareVideoRequest(
    [Required, MaxLength(180)] string Title,
    [MaxLength(600)] string? Description,
    CareGuideCategory Category,
    [MaxLength(140)] string? RelatedGuideSlug,
    [Required, MaxLength(1000)] string VideoUrl,
    bool? IsVerticalOverride,
    [MaxLength(1000)] string? ThumbnailUrl,
    [MaxLength(120)] string? SpeakerName,
    [MaxLength(32)] string? DurationLabel,
    bool IsFeatured,
    bool IsActive,
    int? DisplayOrder);
