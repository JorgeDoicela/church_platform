namespace ChurchPlatform.Application.Communications.DTOs;

public sealed record PublicFeaturedQuoteDto(
    Guid Id,
    string Heading,
    string QuoteText,
    string Attribution,
    DateTimeOffset UpdatedAtUtc);

public sealed record FeaturedQuoteDto(
    Guid Id,
    Guid MinistryId,
    string Heading,
    string QuoteText,
    string Attribution,
    bool IsActive,
    DateTimeOffset CreatedAtUtc,
    DateTimeOffset? UpdatedAtUtc);

public sealed record CreateFeaturedQuoteRequest(
    string Heading,
    string QuoteText,
    string Attribution,
    bool IsActive = true);

public sealed record UpdateFeaturedQuoteRequest(
    string Heading,
    string QuoteText,
    string Attribution,
    bool IsActive);
