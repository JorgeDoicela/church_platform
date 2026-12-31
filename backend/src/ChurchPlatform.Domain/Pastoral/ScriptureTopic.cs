using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Pastoral;

public sealed class ScriptureTopic : AuditableEntity
{
    public const int MaxSlugLength = 100;
    public const int MaxLabelLength = 100;
    public const int MaxIntroLength = 400;
    public const int MaxRelatedGuideSlugLength = 140;

    private readonly List<ScriptureCard> _cards = [];

    private ScriptureTopic() { }

    public Guid MinistryId { get; private set; }
    public string Slug { get; private set; } = string.Empty;
    public string Label { get; private set; } = string.Empty;
    public string Intro { get; private set; } = string.Empty;
    public string? RelatedGuideSlug { get; private set; }
    public bool IsActive { get; private set; }
    public int DisplayOrder { get; private set; }

    public IReadOnlyCollection<ScriptureCard> Cards => _cards.AsReadOnly();

    public static ScriptureTopic Create(
        Guid ministryId,
        string? slug,
        string label,
        string intro,
        string? relatedGuideSlug,
        bool isActive,
        int displayOrder)
    {
        if (ministryId == Guid.Empty)
        {
            throw new DomainException("ScriptureTopic.InvalidMinistry", "El identificador del ministerio pastoral es obligatorio.");
        }

        var normalizedLabel = ValidateRequired(label, MaxLabelLength, "ScriptureTopic.InvalidLabel", "El nombre del tema es obligatorio y no debe superar los 100 caracteres.");
        var normalizedIntro = ValidateRequired(intro, MaxIntroLength, "ScriptureTopic.InvalidIntro", "La descripción breve del tema es obligatoria y no debe superar los 400 caracteres.");
        var normalizedSlug = CareGuide.NormalizeSlug(string.IsNullOrWhiteSpace(slug) ? normalizedLabel : slug);

        if (string.IsNullOrWhiteSpace(normalizedSlug))
        {
            throw new DomainException("ScriptureTopic.InvalidSlug", "No se pudo generar un slug válido para el tema.");
        }

        if (normalizedSlug.Length > MaxSlugLength)
        {
            normalizedSlug = normalizedSlug[..MaxSlugLength].TrimEnd('-');
        }

        return new ScriptureTopic
        {
            MinistryId = ministryId,
            Slug = normalizedSlug,
            Label = normalizedLabel,
            Intro = normalizedIntro,
            RelatedGuideSlug = NormalizeGuideSlug(relatedGuideSlug),
            IsActive = isActive,
            DisplayOrder = Math.Max(0, displayOrder)
        };
    }

    public void Update(
        string? slug,
        string label,
        string intro,
        string? relatedGuideSlug,
        bool isActive,
        int displayOrder)
    {
        var normalizedLabel = ValidateRequired(label, MaxLabelLength, "ScriptureTopic.InvalidLabel", "El nombre del tema es obligatorio y no debe superar los 100 caracteres.");
        var normalizedIntro = ValidateRequired(intro, MaxIntroLength, "ScriptureTopic.InvalidIntro", "La descripción breve del tema es obligatoria y no debe superar los 400 caracteres.");
        var normalizedSlug = CareGuide.NormalizeSlug(string.IsNullOrWhiteSpace(slug) ? normalizedLabel : slug);

        if (string.IsNullOrWhiteSpace(normalizedSlug))
        {
            throw new DomainException("ScriptureTopic.InvalidSlug", "No se pudo generar un slug válido para el tema.");
        }

        if (normalizedSlug.Length > MaxSlugLength)
        {
            normalizedSlug = normalizedSlug[..MaxSlugLength].TrimEnd('-');
        }

        Slug = normalizedSlug;
        Label = normalizedLabel;
        Intro = normalizedIntro;
        RelatedGuideSlug = NormalizeGuideSlug(relatedGuideSlug);
        IsActive = isActive;
        DisplayOrder = Math.Max(0, displayOrder);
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

public sealed class ScriptureCard : AuditableEntity
{
    public const int MaxReferenceLength = 120;
    public const int MaxVerseTextLength = 1200;
    public const int MaxReflectionLength = 600;
    public const int MaxPrayerLength = 600;

    private ScriptureCard() { }

    public Guid TopicId { get; private set; }
    public ScriptureTopic Topic { get; private set; } = null!;
    public string Reference { get; private set; } = string.Empty;
    public string VerseText { get; private set; } = string.Empty;
    public string Reflection { get; private set; } = string.Empty;
    public string Prayer { get; private set; } = string.Empty;
    public bool IsActive { get; private set; }
    public int DisplayOrder { get; private set; }

    public static ScriptureCard Create(
        Guid topicId,
        string reference,
        string verseText,
        string reflection,
        string prayer,
        bool isActive,
        int displayOrder)
    {
        if (topicId == Guid.Empty)
        {
            throw new DomainException("ScriptureCard.InvalidTopic", "El tema al que pertenece la tarjeta es obligatorio.");
        }

        return new ScriptureCard
        {
            TopicId = topicId,
            Reference = ValidateRequired(reference, MaxReferenceLength, "ScriptureCard.InvalidReference", "La cita bíblica es obligatoria (máximo 120 caracteres)."),
            VerseText = ValidateRequired(verseText, MaxVerseTextLength, "ScriptureCard.InvalidVerseText", "El texto del versículo es obligatorio (máximo 1200 caracteres)."),
            Reflection = ValidateRequired(reflection, MaxReflectionLength, "ScriptureCard.InvalidReflection", "La reflexión 'Para hoy' es obligatoria (máximo 600 caracteres)."),
            Prayer = ValidateRequired(prayer, MaxPrayerLength, "ScriptureCard.InvalidPrayer", "La oración breve es obligatoria (máximo 600 caracteres)."),
            IsActive = isActive,
            DisplayOrder = Math.Max(0, displayOrder)
        };
    }

    public void Update(
        string reference,
        string verseText,
        string reflection,
        string prayer,
        bool isActive,
        int displayOrder)
    {
        Reference = ValidateRequired(reference, MaxReferenceLength, "ScriptureCard.InvalidReference", "La cita bíblica es obligatoria (máximo 120 caracteres).");
        VerseText = ValidateRequired(verseText, MaxVerseTextLength, "ScriptureCard.InvalidVerseText", "El texto del versículo es obligatorio (máximo 1200 caracteres).");
        Reflection = ValidateRequired(reflection, MaxReflectionLength, "ScriptureCard.InvalidReflection", "La reflexión 'Para hoy' es obligatoria (máximo 600 caracteres).");
        Prayer = ValidateRequired(prayer, MaxPrayerLength, "ScriptureCard.InvalidPrayer", "La oración breve es obligatoria (máximo 600 caracteres).");
        IsActive = isActive;
        DisplayOrder = Math.Max(0, displayOrder);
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
}
