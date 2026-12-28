using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Donations;

public sealed class DonationFaq : AuditableEntity
{
    public Guid MinistryId { get; private set; }
    public string Question { get; private set; } = string.Empty;
    public string Answer { get; private set; } = string.Empty;
    public bool IsActive { get; private set; } = true;
    public int DisplayOrder { get; private set; }

    private DonationFaq() { }

    public static DonationFaq Create(
        Guid ministryId,
        string question,
        string answer,
        bool isActive = true,
        int displayOrder = 0)
    {
        if (ministryId == Guid.Empty)
        {
            throw new DomainException("Donations.InvalidMinistry", "El ministerio es obligatorio.");
        }

        var faq = new DonationFaq
        {
            MinistryId = ministryId,
            IsActive = isActive
        };

        faq.ApplyDetails(question, answer, displayOrder);
        return faq;
    }

    public void Update(
        string question,
        string answer,
        bool isActive,
        int displayOrder)
    {
        ApplyDetails(question, answer, displayOrder);
        IsActive = isActive;
    }

    public void Activate() => IsActive = true;

    public void Deactivate() => IsActive = false;

    public void SetDisplayOrder(int displayOrder)
    {
        if (displayOrder < 0)
        {
            throw new DomainException("Donations.InvalidDisplayOrder", "El orden de visualización no puede ser negativo.");
        }

        DisplayOrder = displayOrder;
    }

    private void ApplyDetails(string question, string answer, int displayOrder)
    {
        var cleanQuestion = (question ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(cleanQuestion))
        {
            throw new DomainException("Donations.FaqQuestionRequired", "La pregunta es obligatoria.");
        }

        if (cleanQuestion.Length > 240)
        {
            throw new DomainException("Donations.FaqQuestionTooLong", "La pregunta no puede superar los 240 caracteres.");
        }

        var cleanAnswer = (answer ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(cleanAnswer))
        {
            throw new DomainException("Donations.FaqAnswerRequired", "La respuesta es obligatoria.");
        }

        if (cleanAnswer.Length > 2000)
        {
            throw new DomainException("Donations.FaqAnswerTooLong", "La respuesta no puede superar los 2000 caracteres.");
        }

        if (displayOrder < 0)
        {
            throw new DomainException("Donations.InvalidDisplayOrder", "El orden de visualización no puede ser negativo.");
        }

        Question = cleanQuestion;
        Answer = cleanAnswer;
        DisplayOrder = displayOrder;
    }
}
