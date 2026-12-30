using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Ministries;

public sealed class ChurchMinistry : AuditableEntity
{
    public const int MaxNameLength = 120;
    public const int MaxSlugLength = 140;
    public const int MaxScheduleHintLength = 140;
    public const int MaxDescriptionLength = 600;
    public const int MaxImageUrlLength = 1000;
    public const int MaxImageAltLength = 240;
    public const int MaxImagePositionLength = 40;
    public const string DefaultImagePosition = "center center";

    public Guid MinistryId { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string Slug { get; private set; } = string.Empty;
    public string ScheduleHint { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public string ImageUrl { get; private set; } = string.Empty;
    public string ImageAlt { get; private set; } = string.Empty;
    public string ImagePosition { get; private set; } = DefaultImagePosition;
    public bool IsActive { get; private set; } = true;
    public int DisplayOrder { get; private set; }

    private ChurchMinistry() { }

    public static ChurchMinistry Create(
        Guid ministryId,
        string name,
        string slug,
        string scheduleHint,
        string description,
        string imageUrl,
        string? imageAlt = null,
        string? imagePosition = null,
        bool isActive = true,
        int displayOrder = 0)
    {
        if (ministryId == Guid.Empty)
        {
            throw new DomainException("Ministries.InvalidMinistry", "El ministerio propietario es obligatorio.");
        }

        var entity = new ChurchMinistry
        {
            MinistryId = ministryId,
            IsActive = isActive
        };

        entity.ApplyDetails(
            name,
            slug,
            scheduleHint,
            description,
            imageUrl,
            imageAlt,
            imagePosition,
            displayOrder);

        return entity;
    }

    public void Update(
        string name,
        string slug,
        string scheduleHint,
        string description,
        string imageUrl,
        string? imageAlt,
        string? imagePosition,
        bool isActive,
        int displayOrder)
    {
        ApplyDetails(
            name,
            slug,
            scheduleHint,
            description,
            imageUrl,
            imageAlt,
            imagePosition,
            displayOrder);

        IsActive = isActive;
    }

    public void Activate() => IsActive = true;

    public void Deactivate() => IsActive = false;

    public void SetDisplayOrder(int displayOrder)
    {
        if (displayOrder < 0)
        {
            throw new DomainException("Ministries.InvalidDisplayOrder", "El orden de visualización no puede ser negativo.");
        }

        DisplayOrder = displayOrder;
    }

    private void ApplyDetails(
        string name,
        string slug,
        string scheduleHint,
        string description,
        string imageUrl,
        string? imageAlt,
        string? imagePosition,
        int displayOrder)
    {
        var cleanName = (name ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(cleanName))
        {
            throw new DomainException("Ministries.NameRequired", "El nombre del ministerio o espacio es obligatorio.");
        }

        if (cleanName.Length > MaxNameLength)
        {
            throw new DomainException("Ministries.NameTooLong", $"El nombre no puede superar los {MaxNameLength} caracteres.");
        }

        var cleanSlug = (slug ?? string.Empty).Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(cleanSlug))
        {
            throw new DomainException("Ministries.SlugRequired", "El identificador (slug) del ministerio es obligatorio.");
        }

        if (cleanSlug.Length > MaxSlugLength)
        {
            throw new DomainException("Ministries.SlugTooLong", $"El slug no puede superar los {MaxSlugLength} caracteres.");
        }

        var cleanScheduleHint = (scheduleHint ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(cleanScheduleHint))
        {
            throw new DomainException("Ministries.ScheduleHintRequired", "El horario o referencia de reunión es obligatorio.");
        }

        if (cleanScheduleHint.Length > MaxScheduleHintLength)
        {
            throw new DomainException("Ministries.ScheduleHintTooLong", $"El horario de referencia no puede superar los {MaxScheduleHintLength} caracteres.");
        }

        var cleanDescription = (description ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(cleanDescription))
        {
            throw new DomainException("Ministries.DescriptionRequired", "La descripción del ministerio es obligatoria.");
        }

        if (cleanDescription.Length > MaxDescriptionLength)
        {
            throw new DomainException("Ministries.DescriptionTooLong", $"La descripción no puede superar los {MaxDescriptionLength} caracteres.");
        }

        var cleanImageUrl = ValidateImageUrl(imageUrl);

        var cleanImageAlt = string.IsNullOrWhiteSpace(imageAlt)
            ? cleanName
            : imageAlt.Trim();
        if (cleanImageAlt.Length > MaxImageAltLength)
        {
            throw new DomainException("Ministries.ImageAltTooLong", $"El texto alternativo de la imagen no puede superar los {MaxImageAltLength} caracteres.");
        }

        var cleanImagePosition = string.IsNullOrWhiteSpace(imagePosition)
            ? DefaultImagePosition
            : imagePosition.Trim();
        if (cleanImagePosition.Length > MaxImagePositionLength)
        {
            throw new DomainException("Ministries.ImagePositionTooLong", $"La posición de encuadre no puede superar los {MaxImagePositionLength} caracteres.");
        }

        if (displayOrder < 0)
        {
            throw new DomainException("Ministries.InvalidDisplayOrder", "El orden de visualización no puede ser negativo.");
        }

        Name = cleanName;
        Slug = cleanSlug;
        ScheduleHint = cleanScheduleHint;
        Description = cleanDescription;
        ImageUrl = cleanImageUrl;
        ImageAlt = cleanImageAlt;
        ImagePosition = cleanImagePosition;
        DisplayOrder = displayOrder;
    }

    private static string ValidateImageUrl(string? imageUrl)
    {
        var cleanUrl = (imageUrl ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(cleanUrl))
        {
            throw new DomainException("Ministries.ImageUrlRequired", "La imagen del ministerio es obligatoria.");
        }

        if (cleanUrl.Length > MaxImageUrlLength)
        {
            throw new DomainException("Ministries.ImageUrlTooLong", $"La URL de la imagen no puede superar los {MaxImageUrlLength} caracteres.");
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
            "Ministries.InvalidImageUrl",
            "La imagen debe ser una ruta interna válida (/images/...) o una URL http/https.");
    }
}
