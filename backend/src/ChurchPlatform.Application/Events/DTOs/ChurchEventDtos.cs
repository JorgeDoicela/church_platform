using ChurchPlatform.Domain.Events;

namespace ChurchPlatform.Application.Events.DTOs;

public sealed record ChurchEventDto(
    Guid Id,
    Guid MinistryId,
    string Title,
    string Slug,
    string Description,
    string EventDate,
    string StartTime,
    string? EndTime,
    string Location,
    string ImageUrl,
    string ImageAlt,
    string ImagePosition,
    EventStatus Status,
    bool IsFeatured,
    int DisplayOrder,
    DateTimeOffset CreatedAtUtc,
    DateTimeOffset? UpdatedAtUtc);

public sealed record PublicChurchEventDto(
    Guid Id,
    string Title,
    string Slug,
    string Description,
    string EventDate,
    string StartTime,
    string? EndTime,
    string Location,
    string ImageUrl,
    string ImageAlt,
    string ImagePosition,
    bool IsFeatured,
    int DisplayOrder);

public sealed record CreateChurchEventRequest(
    string Title,
    string Description,
    string EventDate,
    string StartTime,
    string? EndTime,
    string Location,
    string ImageUrl,
    string? ImageAlt = null,
    string? ImagePosition = null,
    EventStatus Status = EventStatus.Published,
    bool IsFeatured = false,
    int? DisplayOrder = null);

public sealed record UpdateChurchEventRequest(
    string Title,
    string Description,
    string EventDate,
    string StartTime,
    string? EndTime,
    string Location,
    string ImageUrl,
    string? ImageAlt,
    string? ImagePosition,
    EventStatus Status,
    bool IsFeatured,
    int DisplayOrder);

public sealed record ReorderChurchEventsRequest(
    IReadOnlyList<Guid> OrderedIds);

public sealed record UploadedEventImageDto(
    string ImageUrl,
    string FileName,
    long SizeBytes,
    string ContentType);
