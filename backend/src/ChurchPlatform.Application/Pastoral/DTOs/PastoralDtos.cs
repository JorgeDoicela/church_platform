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
    bool IsFeatured,
    bool IsCrisisTopic,
    DateTimeOffset? UpdatedAtUtc);

public sealed record PublicPastoralOverviewDto(
    IReadOnlyList<PublicCareGuideSummaryDto> Guides,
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
