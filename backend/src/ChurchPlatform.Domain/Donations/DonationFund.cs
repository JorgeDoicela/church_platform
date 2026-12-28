using System.Globalization;
using System.Text;
using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Donations;

public sealed class DonationFund : AuditableEntity
{
    public Guid MinistryId { get; private set; }
    public string Slug { get; private set; } = string.Empty;
    public string Name { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public string ScriptureReference { get; private set; } = string.Empty;
    public string SuggestedConcept { get; private set; } = string.Empty;
    public bool IsActive { get; private set; } = true;
    public int DisplayOrder { get; private set; }

    private DonationFund() { }

    public static DonationFund Create(
        Guid ministryId,
        string name,
        string? slug,
        string description,
        string scriptureReference,
        string suggestedConcept,
        bool isActive = true,
        int displayOrder = 0)
    {
        if (ministryId == Guid.Empty)
        {
            throw new DomainException("Donations.InvalidMinistry", "El ministerio es obligatorio.");
        }

        var fund = new DonationFund
        {
            MinistryId = ministryId,
            IsActive = isActive
        };

        fund.ApplyDetails(name, slug, description, scriptureReference, suggestedConcept, displayOrder);
        return fund;
    }

    public void Update(
        string name,
        string? slug,
        string description,
        string scriptureReference,
        string suggestedConcept,
        bool isActive,
        int displayOrder)
    {
        ApplyDetails(name, slug, description, scriptureReference, suggestedConcept, displayOrder);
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

    public static string NormalizeSlug(string raw)
    {
        var normalized = (raw ?? string.Empty).Trim().Normalize(NormalizationForm.FormD);
        var builder = new StringBuilder(normalized.Length);
        var previousDash = false;

        foreach (var ch in normalized)
        {
            var category = CharUnicodeInfo.GetUnicodeCategory(ch);
            if (category == UnicodeCategory.NonSpacingMark)
            {
                continue;
            }

            var lower = char.ToLowerInvariant(ch);
            if ((lower >= 'a' && lower <= 'z') || (lower >= '0' && lower <= '9'))
            {
                builder.Append(lower);
                previousDash = false;
            }
            else if (!previousDash && builder.Length > 0)
            {
                builder.Append('-');
                previousDash = true;
            }
        }

        return builder.ToString().Trim('-');
    }

    private void ApplyDetails(
        string name,
        string? slug,
        string description,
        string scriptureReference,
        string suggestedConcept,
        int displayOrder)
    {
        var cleanName = (name ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(cleanName))
        {
            throw new DomainException("Donations.FundNameRequired", "El nombre del fondo es obligatorio.");
        }

        if (cleanName.Length > 140)
        {
            throw new DomainException("Donations.FundNameTooLong", "El nombre del fondo no puede superar los 140 caracteres.");
        }

        var cleanSlug = NormalizeSlug(string.IsNullOrWhiteSpace(slug) ? cleanName : slug);
        if (string.IsNullOrWhiteSpace(cleanSlug))
        {
            throw new DomainException("Donations.InvalidFundSlug", "No se pudo generar un identificador válido para el fondo.");
        }

        if (cleanSlug.Length > 100)
        {
            cleanSlug = cleanSlug[..100].TrimEnd('-');
        }

        var cleanDescription = (description ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(cleanDescription))
        {
            throw new DomainException("Donations.FundDescriptionRequired", "La descripción del fondo es obligatoria.");
        }

        if (cleanDescription.Length > 1000)
        {
            throw new DomainException("Donations.FundDescriptionTooLong", "La descripción del fondo no puede superar los 1000 caracteres.");
        }

        var cleanScripture = (scriptureReference ?? string.Empty).Trim();
        if (cleanScripture.Length > 120)
        {
            throw new DomainException("Donations.ScriptureTooLong", "La cita bíblica no puede superar los 120 caracteres.");
        }

        var cleanConcept = (suggestedConcept ?? string.Empty).Trim();
        if (cleanConcept.Length > 80)
        {
            throw new DomainException("Donations.ConceptTooLong", "El concepto sugerido no puede superar los 80 caracteres.");
        }

        if (displayOrder < 0)
        {
            throw new DomainException("Donations.InvalidDisplayOrder", "El orden de visualización no puede ser negativo.");
        }

        Name = cleanName;
        Slug = cleanSlug;
        Description = cleanDescription;
        ScriptureReference = cleanScripture;
        SuggestedConcept = cleanConcept;
        DisplayOrder = displayOrder;
    }
}
