using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Events;

public sealed class ChurchEvent : AuditableEntity
{
    public const int MaxTitleLength = 160;
    public const int MaxSlugLength = 180;
    public const int MaxDescriptionLength = 1200;
    public const int MaxLocationLength = 200;
    public const int MaxImageUrlLength = 1000;
    public const int MaxImageAltLength = 240;
    public const int MaxImagePositionLength = 40;
    public const string DefaultImagePosition = "center 35%";

    public Guid MinistryId { get; private set; }
    public string Title { get; private set; } = string.Empty;
    public string Slug { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public DateOnly EventDate { get; private set; }
    public TimeOnly StartTime { get; private set; }
    public TimeOnly? EndTime { get; private set; }
    public string Location { get; private set; } = string.Empty;
    public string ImageUrl { get; private set; } = string.Empty;
    public string ImageAlt { get; private set; } = string.Empty;
    public string ImagePosition { get; private set; } = DefaultImagePosition;
    public EventStatus Status { get; private set; } = EventStatus.Draft;
    public bool IsFeatured { get; private set; }
    public int DisplayOrder { get; private set; }

    private ChurchEvent() { }

    public static ChurchEvent Create(
        Guid ministryId,
        string title,
        string slug,
        string description,
        DateOnly eventDate,
        TimeOnly startTime,
        TimeOnly? endTime,
        string location,
        string imageUrl,
        string? imageAlt = null,
        string? imagePosition = null,
        EventStatus status = EventStatus.Draft,
        bool isFeatured = false,
        int displayOrder = 0)
    {
        if (ministryId == Guid.Empty)
        {
            throw new DomainException("Events.InvalidMinistry", "El ministerio es obligatorio.");
        }

        if (!Enum.IsDefined(status))
        {
            throw new DomainException("Events.InvalidStatus", "El estado de la actividad no es válido.");
        }

        var churchEvent = new ChurchEvent
        {
            MinistryId = ministryId,
            Status = status
        };

        churchEvent.ApplyDetails(
            title,
            slug,
            description,
            eventDate,
            startTime,
            endTime,
            location,
            imageUrl,
            imageAlt,
            imagePosition,
            isFeatured,
            displayOrder);

        return churchEvent;
    }

    public void Update(
        string title,
        string slug,
        string description,
        DateOnly eventDate,
        TimeOnly startTime,
        TimeOnly? endTime,
        string location,
        string imageUrl,
        string? imageAlt,
        string? imagePosition,
        EventStatus status,
        bool isFeatured,
        int displayOrder)
    {
        if (!Enum.IsDefined(status))
        {
            throw new DomainException("Events.InvalidStatus", "El estado de la actividad no es válido.");
        }

        ApplyDetails(
            title,
            slug,
            description,
            eventDate,
            startTime,
            endTime,
            location,
            imageUrl,
            imageAlt,
            imagePosition,
            isFeatured,
            displayOrder);

        Status = status;
    }

    public void Publish() => Status = EventStatus.Published;

    public void Unpublish() => Status = EventStatus.Draft;

    public void Cancel() => Status = EventStatus.Cancelled;

    public void SetDisplayOrder(int displayOrder)
    {
        if (displayOrder < 0)
        {
            throw new DomainException("Events.InvalidDisplayOrder", "El orden de visualización no puede ser negativo.");
        }

        DisplayOrder = displayOrder;
    }

    private void ApplyDetails(
        string title,
        string slug,
        string description,
        DateOnly eventDate,
        TimeOnly startTime,
        TimeOnly? endTime,
        string location,
        string imageUrl,
        string? imageAlt,
        string? imagePosition,
        bool isFeatured,
        int displayOrder)
    {
        var cleanTitle = (title ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(cleanTitle))
        {
            throw new DomainException("Events.TitleRequired", "El título de la actividad es obligatorio.");
        }

        if (cleanTitle.Length > MaxTitleLength)
        {
            throw new DomainException("Events.TitleTooLong", $"El título no puede superar los {MaxTitleLength} caracteres.");
        }

        var cleanSlug = (slug ?? string.Empty).Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(cleanSlug))
        {
            throw new DomainException("Events.SlugRequired", "El identificador (slug) de la actividad es obligatorio.");
        }

        if (cleanSlug.Length > MaxSlugLength)
        {
            throw new DomainException("Events.SlugTooLong", $"El slug no puede superar los {MaxSlugLength} caracteres.");
        }

        var cleanDescription = (description ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(cleanDescription))
        {
            throw new DomainException("Events.DescriptionRequired", "La descripción de la actividad es obligatoria.");
        }

        if (cleanDescription.Length > MaxDescriptionLength)
        {
            throw new DomainException("Events.DescriptionTooLong", $"La descripción no puede superar los {MaxDescriptionLength} caracteres.");
        }

        if (eventDate == default)
        {
            throw new DomainException("Events.DateRequired", "La fecha de la actividad es obligatoria.");
        }

        if (endTime.HasValue && endTime.Value <= startTime)
        {
            throw new DomainException(
                "Events.InvalidTimeRange",
                "La hora de finalización debe ser posterior a la hora de inicio.");
        }

        var cleanLocation = (location ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(cleanLocation))
        {
            throw new DomainException("Events.LocationRequired", "La ubicación de la actividad es obligatoria.");
        }

        if (cleanLocation.Length > MaxLocationLength)
        {
            throw new DomainException("Events.LocationTooLong", $"La ubicación no puede superar los {MaxLocationLength} caracteres.");
        }

        var cleanImageUrl = ValidateImageUrl(imageUrl);

        var cleanImageAlt = string.IsNullOrWhiteSpace(imageAlt)
            ? cleanTitle
            : imageAlt.Trim();
        if (cleanImageAlt.Length > MaxImageAltLength)
        {
            throw new DomainException("Events.ImageAltTooLong", $"El texto alternativo de la imagen no puede superar los {MaxImageAltLength} caracteres.");
        }

        var cleanImagePosition = string.IsNullOrWhiteSpace(imagePosition)
            ? DefaultImagePosition
            : imagePosition.Trim();
        if (cleanImagePosition.Length > MaxImagePositionLength)
        {
            throw new DomainException("Events.ImagePositionTooLong", $"La posición de encuadre no puede superar los {MaxImagePositionLength} caracteres.");
        }

        if (displayOrder < 0)
        {
            throw new DomainException("Events.InvalidDisplayOrder", "El orden de visualización no puede ser negativo.");
        }

        Title = cleanTitle;
        Slug = cleanSlug;
        Description = cleanDescription;
        EventDate = eventDate;
        StartTime = startTime;
        EndTime = endTime;
        Location = cleanLocation;
        ImageUrl = cleanImageUrl;
        ImageAlt = cleanImageAlt;
        ImagePosition = cleanImagePosition;
        IsFeatured = isFeatured;
        DisplayOrder = displayOrder;
    }

    private static string ValidateImageUrl(string? imageUrl)
    {
        var cleanUrl = (imageUrl ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(cleanUrl))
        {
            throw new DomainException("Events.ImageUrlRequired", "La imagen de portada de la actividad es obligatoria.");
        }

        if (cleanUrl.Length > MaxImageUrlLength)
        {
            throw new DomainException("Events.ImageUrlTooLong", $"La URL de la imagen no puede superar los {MaxImageUrlLength} caracteres.");
        }

        if (cleanUrl.StartsWith("/", StringComparison.Ordinal) && !cleanUrl.StartsWith("//", StringComparison.Ordinal))
        {
            return cleanUrl;
        }

        if (Uri.TryCreate(cleanUrl, UriKind.Absolute, out var uri)
            && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps))
        {
            return cleanUrl;
        }

        throw new DomainException(
            "Events.InvalidImageUrl",
            "La imagen de portada debe ser una ruta interna válida (/images/...) o una URL http/https.");
    }
}
