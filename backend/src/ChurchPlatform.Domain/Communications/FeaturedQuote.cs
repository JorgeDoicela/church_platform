using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Communications;

public sealed class FeaturedQuote : AuditableEntity
{
    public const int MaxHeadingLength = 80;
    public const int MaxQuoteTextLength = 500;
    public const int MaxAttributionLength = 120;

    public Guid MinistryId { get; private set; }
    public string Heading { get; private set; } = string.Empty;
    public string QuoteText { get; private set; } = string.Empty;
    public string Attribution { get; private set; } = string.Empty;
    public bool IsActive { get; private set; }

    private FeaturedQuote() { }

    public static FeaturedQuote Create(
        Guid ministryId,
        string heading,
        string quoteText,
        string attribution,
        bool isActive = false)
    {
        if (ministryId == Guid.Empty)
        {
            throw new DomainException("FeaturedQuotes.InvalidMinistry", "El ministerio es obligatorio.");
        }

        var quote = new FeaturedQuote
        {
            MinistryId = ministryId,
            IsActive = isActive
        };

        quote.ApplyDetails(heading, quoteText, attribution);
        return quote;
    }

    public void Update(string heading, string quoteText, string attribution, bool isActive)
    {
        ApplyDetails(heading, quoteText, attribution);
        IsActive = isActive;
    }

    public void Activate() => IsActive = true;

    public void Deactivate() => IsActive = false;

    private void ApplyDetails(string heading, string quoteText, string attribution)
    {
        var cleanHeading = (heading ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(cleanHeading))
        {
            throw new DomainException("FeaturedQuotes.HeadingRequired", "El titular breve de la frase es obligatorio.");
        }

        if (cleanHeading.Length > MaxHeadingLength)
        {
            throw new DomainException(
                "FeaturedQuotes.HeadingTooLong",
                $"El titular no puede superar los {MaxHeadingLength} caracteres.");
        }

        var cleanQuoteText = (quoteText ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(cleanQuoteText))
        {
            throw new DomainException("FeaturedQuotes.QuoteTextRequired", "El texto de la frase es obligatorio.");
        }

        if (cleanQuoteText.Length > MaxQuoteTextLength)
        {
            throw new DomainException(
                "FeaturedQuotes.QuoteTextTooLong",
                $"La frase no puede superar los {MaxQuoteTextLength} caracteres.");
        }

        var cleanAttribution = (attribution ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(cleanAttribution))
        {
            throw new DomainException("FeaturedQuotes.AttributionRequired", "La atribución o referencia es obligatoria.");
        }

        if (cleanAttribution.Length > MaxAttributionLength)
        {
            throw new DomainException(
                "FeaturedQuotes.AttributionTooLong",
                $"La atribución no puede superar los {MaxAttributionLength} caracteres.");
        }

        Heading = cleanHeading;
        QuoteText = cleanQuoteText;
        Attribution = cleanAttribution;
    }
}
