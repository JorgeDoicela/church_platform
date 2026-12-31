using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Pastoral;

public sealed class CareRequest : AuditableEntity
{
    public const int MaxTopicSlugLength = 140;
    public const int MaxRequesterNameLength = 120;
    public const int MaxContactValueLength = 200;
    public const int MinMessageLength = 10;
    public const int MaxMessageLength = 3000;
    public const int MaxInternalNotesLength = 4000;

    private CareRequest() { }

    public Guid MinistryId { get; private set; }
    public CareRequestType RequestType { get; private set; }
    public string? TopicSlug { get; private set; }
    public string? RequesterName { get; private set; }
    public bool IsAnonymous { get; private set; }
    public ContactPreference PreferredContactMethod { get; private set; }
    public string? ContactValue { get; private set; }
    public string Message { get; private set; } = string.Empty;
    public CareRequestUrgency UrgencyLevel { get; private set; }
    public CareRequestStatus Status { get; private set; }
    public Guid? AssignedUserId { get; private set; }
    public string? InternalNotes { get; private set; }
    public DateTimeOffset? ReviewedAtUtc { get; private set; }

    public static CareRequest Create(
        Guid ministryId,
        CareRequestType requestType,
        string? topicSlug,
        string? requesterName,
        bool isAnonymous,
        ContactPreference preferredContactMethod,
        string? contactValue,
        string message,
        CareRequestUrgency urgencyLevel)
    {
        if (ministryId == Guid.Empty)
        {
            throw new DomainException("CareRequest.InvalidMinistry", "El identificador del ministerio pastoral es obligatorio.");
        }

        var normalizedMessage = message?.Trim() ?? string.Empty;
        if (normalizedMessage.Length < MinMessageLength || normalizedMessage.Length > MaxMessageLength)
        {
            throw new DomainException(
                "CareRequest.InvalidMessage",
                $"Cuéntanos brevemente tu situación o petición (entre {MinMessageLength} y {MaxMessageLength} caracteres).");
        }

        var normalizedName = isAnonymous || string.IsNullOrWhiteSpace(requesterName)
            ? null
            : requesterName.Trim();

        if (normalizedName is not null && normalizedName.Length > MaxRequesterNameLength)
        {
            throw new DomainException(
                "CareRequest.InvalidName",
                $"El nombre no debe superar los {MaxRequesterNameLength} caracteres.");
        }

        var effectiveContactMethod = isAnonymous && preferredContactMethod != ContactPreference.None
            ? ContactPreference.None
            : preferredContactMethod;

        var normalizedContact = effectiveContactMethod == ContactPreference.None || string.IsNullOrWhiteSpace(contactValue)
            ? null
            : contactValue.Trim();

        if (normalizedContact is not null && normalizedContact.Length > MaxContactValueLength)
        {
            throw new DomainException(
                "CareRequest.InvalidContact",
                $"El dato de contacto no debe superar los {MaxContactValueLength} caracteres.");
        }

        if (effectiveContactMethod is ContactPreference.Email or ContactPreference.Phone or ContactPreference.WhatsApp
            && string.IsNullOrWhiteSpace(normalizedContact))
        {
            throw new DomainException(
                "CareRequest.ContactRequired",
                "Por favor indica tu correo o número de contacto para poder comunicarnos contigo.");
        }

        var normalizedTopic = string.IsNullOrWhiteSpace(topicSlug)
            ? null
            : CareGuide.NormalizeSlug(topicSlug);

        if (normalizedTopic is not null && normalizedTopic.Length > MaxTopicSlugLength)
        {
            normalizedTopic = normalizedTopic[..MaxTopicSlugLength];
        }

        var effectiveUrgency = requestType == CareRequestType.UrgentSupport
            ? CareRequestUrgency.High
            : urgencyLevel;

        return new CareRequest
        {
            MinistryId = ministryId,
            RequestType = requestType,
            TopicSlug = normalizedTopic,
            RequesterName = normalizedName,
            IsAnonymous = isAnonymous || normalizedName is null,
            PreferredContactMethod = effectiveContactMethod,
            ContactValue = normalizedContact,
            Message = normalizedMessage,
            UrgencyLevel = effectiveUrgency,
            Status = CareRequestStatus.Pending
        };
    }

    public void UpdateTracking(
        CareRequestStatus newStatus,
        Guid? assignedUserId,
        string? internalNotes,
        DateTimeOffset reviewedAtUtc)
    {
        if (!string.IsNullOrWhiteSpace(internalNotes) && internalNotes.Trim().Length > MaxInternalNotesLength)
        {
            throw new DomainException(
                "CareRequest.InvalidInternalNotes",
                $"Las notas internas no deben superar los {MaxInternalNotesLength} caracteres.");
        }

        Status = newStatus;
        AssignedUserId = assignedUserId;
        InternalNotes = string.IsNullOrWhiteSpace(internalNotes) ? null : internalNotes.Trim();
        ReviewedAtUtc = reviewedAtUtc;
    }
}
