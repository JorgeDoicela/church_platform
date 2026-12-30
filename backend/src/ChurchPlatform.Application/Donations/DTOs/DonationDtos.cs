using System.ComponentModel.DataAnnotations;
using ChurchPlatform.Domain.Donations;

namespace ChurchPlatform.Application.Donations.DTOs;

public sealed record PublicDonationChannelDto(
    Guid Id,
    DonationChannelType ChannelType,
    string Title,
    string BankName,
    BankAccountType AccountType,
    string AccountNumber,
    string AccountHolderName,
    string AccountHolderDocument,
    string CurrencyCode,
    string? QrImageUrl,
    string? ExternalUrl,
    string Instructions,
    bool IsPrimary,
    int DisplayOrder);

public sealed record PublicDonationFundDto(
    Guid Id,
    string Slug,
    string Name,
    string Description,
    string ScriptureReference,
    string SuggestedConcept,
    int DisplayOrder);

public sealed record PublicDonationFaqDto(
    Guid Id,
    string Question,
    string Answer,
    int DisplayOrder);

public sealed record PublicDonationsOverviewDto(
    IReadOnlyList<PublicDonationChannelDto> Channels,
    IReadOnlyList<PublicDonationFundDto> Funds,
    IReadOnlyList<PublicDonationFaqDto> Faqs,
    bool HasChannels,
    bool RequiresVerification,
    string? TurnstileSiteKey);

public sealed record RevealDonationChannelsRequest(
    [property: MaxLength(2048)] string? TurnstileToken);

public sealed record RevealedDonationChannelsDto(
    IReadOnlyList<PublicDonationChannelDto> Channels);

public sealed record DonationChannelDto(
    Guid Id,
    Guid MinistryId,
    DonationChannelType ChannelType,
    string Title,
    string BankName,
    BankAccountType AccountType,
    string AccountNumber,
    string AccountHolderName,
    string AccountHolderDocument,
    string CurrencyCode,
    string? QrImageUrl,
    string? QrPreviewUrl,
    string? ExternalUrl,
    string Instructions,
    bool IsPrimary,
    bool IsActive,
    int DisplayOrder,
    DateTimeOffset CreatedAtUtc,
    DateTimeOffset? UpdatedAtUtc);

public sealed record DonationFundDto(
    Guid Id,
    Guid MinistryId,
    string Slug,
    string Name,
    string Description,
    string ScriptureReference,
    string SuggestedConcept,
    bool IsActive,
    int DisplayOrder,
    DateTimeOffset CreatedAtUtc,
    DateTimeOffset? UpdatedAtUtc);

public sealed record DonationFaqDto(
    Guid Id,
    Guid MinistryId,
    string Question,
    string Answer,
    bool IsActive,
    int DisplayOrder,
    DateTimeOffset CreatedAtUtc,
    DateTimeOffset? UpdatedAtUtc);

public sealed record UpsertDonationChannelRequest(
    DonationChannelType ChannelType,
    [property: Required, MaxLength(160)] string Title,
    [property: MaxLength(120)] string BankName,
    BankAccountType AccountType,
    [property: MaxLength(80)] string AccountNumber,
    [property: MaxLength(160)] string AccountHolderName,
    [property: MaxLength(60)] string AccountHolderDocument,
    [property: MaxLength(3)] string CurrencyCode,
    [property: MaxLength(1000)] string? QrImageUrl,
    [property: MaxLength(1000)] string? ExternalUrl,
    [property: MaxLength(1000)] string Instructions,
    bool IsPrimary = false,
    bool IsActive = true,
    int? DisplayOrder = null);

public sealed record UpsertDonationFundRequest(
    [property: Required, MaxLength(140)] string Name,
    [property: MaxLength(100)] string? Slug,
    [property: Required, MaxLength(1000)] string Description,
    [property: MaxLength(120)] string ScriptureReference,
    [property: MaxLength(80)] string SuggestedConcept,
    bool IsActive = true,
    int? DisplayOrder = null);

public sealed record UpsertDonationFaqRequest(
    [property: Required, MaxLength(240)] string Question,
    [property: Required, MaxLength(2000)] string Answer,
    bool IsActive = true,
    int? DisplayOrder = null);

public sealed record ReorderDonationsRequest(
    [property: Required] IReadOnlyList<Guid> OrderedIds);

public sealed record UploadedQrImageDto(
    string Url,
    string FileName,
    long SizeBytes,
    string ContentType);
