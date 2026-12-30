namespace ChurchPlatform.Application.Ministries.DTOs;

public sealed record MinistryGalleryImageDto(
    string ImageUrl,
    string? ImageAlt = null,
    string? ImagePosition = null);

public sealed record ChurchMinistryDto(
    Guid Id,
    Guid MinistryId,
    string Name,
    string Slug,
    string ScheduleHint,
    string Description,
    string ImageUrl,
    string ImageAlt,
    string ImagePosition,
    IReadOnlyList<MinistryGalleryImageDto> GalleryImages,
    bool IsActive,
    int DisplayOrder,
    DateTimeOffset CreatedAtUtc,
    DateTimeOffset? UpdatedAtUtc);

public sealed record PublicChurchMinistryDto(
    Guid Id,
    string Name,
    string Slug,
    string ScheduleHint,
    string Description,
    string ImageUrl,
    string ImageAlt,
    string ImagePosition,
    IReadOnlyList<MinistryGalleryImageDto> GalleryImages,
    int DisplayOrder);

public sealed record CreateChurchMinistryRequest(
    string Name,
    string ScheduleHint,
    string Description,
    string ImageUrl,
    string? ImageAlt = null,
    string? ImagePosition = null,
    bool IsActive = true,
    int? DisplayOrder = null,
    IReadOnlyList<MinistryGalleryImageDto>? GalleryImages = null);

public sealed record UpdateChurchMinistryRequest(
    string Name,
    string ScheduleHint,
    string Description,
    string ImageUrl,
    string? ImageAlt,
    string? ImagePosition,
    bool IsActive,
    int DisplayOrder,
    IReadOnlyList<MinistryGalleryImageDto>? GalleryImages = null);

public sealed record ReorderChurchMinistriesRequest(
    IReadOnlyList<Guid> OrderedIds);

public sealed record UploadedMinistryImageDto(
    string ImageUrl,
    string FileName,
    long SizeBytes,
    string ContentType);
