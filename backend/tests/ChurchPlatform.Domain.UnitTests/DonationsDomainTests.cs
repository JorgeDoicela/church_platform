using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Donations;

namespace ChurchPlatform.Domain.UnitTests;

public sealed class DonationsDomainTests
{
    private static readonly Guid ValidMinistryId = Guid.NewGuid();

    [Fact]
    public void CreateChannel_WithValidBankTransferAndQr_NormalizesFields()
    {
        var channel = DonationChannel.Create(
            ValidMinistryId,
            DonationChannelType.BankTransfer,
            "  Bancolombia Ahorros  ",
            " Bancolombia ",
            BankAccountType.Savings,
            " 123-456789-00 ",
            " Iglesia Bautista Soberano Señor ",
            " NIT 900.123.456-7 ",
            "cop",
            "/uploads/donations/qr-bancolombia.webp",
            null,
            " Indicar diezmo u ofrenda en la referencia ",
            isPrimary: true);

        Assert.Equal("Bancolombia Ahorros", channel.Title);
        Assert.Equal("Bancolombia", channel.BankName);
        Assert.Equal("123-456789-00", channel.AccountNumber);
        Assert.Equal("COP", channel.CurrencyCode);
        Assert.Equal("/uploads/donations/qr-bancolombia.webp", channel.QrImageUrl);
        Assert.True(channel.IsPrimary);
        Assert.True(channel.IsActive);
    }

    [Fact]
    public void CreateChannel_BankTransferWithoutAccountNumber_ThrowsDomainException()
    {
        var ex = Assert.Throws<DomainException>(() => DonationChannel.Create(
            ValidMinistryId,
            DonationChannelType.BankTransfer,
            "Bancolombia",
            "Bancolombia",
            BankAccountType.Savings,
            "   ",
            "IBSS",
            "NIT 900",
            "COP",
            null,
            null,
            string.Empty));

        Assert.Equal("Donations.AccountNumberRequired", ex.Code);
    }

    [Fact]
    public void CreateChannel_WithInvalidCurrency_ThrowsDomainException()
    {
        var ex = Assert.Throws<DomainException>(() => DonationChannel.Create(
            ValidMinistryId,
            DonationChannelType.BankTransfer,
            "Bancolombia",
            "Bancolombia",
            BankAccountType.Savings,
            "12345",
            "IBSS",
            "NIT 900",
            "PESOS",
            null,
            null,
            string.Empty));

        Assert.Equal("Donations.InvalidCurrency", ex.Code);
    }

    [Fact]
    public void CreateChannel_ExternalLinkWithoutUrl_ThrowsDomainException()
    {
        var ex = Assert.Throws<DomainException>(() => DonationChannel.Create(
            ValidMinistryId,
            DonationChannelType.ExternalLink,
            "Pasarela",
            string.Empty,
            BankAccountType.Other,
            string.Empty,
            string.Empty,
            string.Empty,
            "COP",
            null,
            null,
            string.Empty));

        Assert.Equal("Donations.ExternalUrlRequired", ex.Code);
    }

    [Fact]
    public void CreateFund_GeneratesNormalizedSlugFromSpanishName()
    {
        var fund = DonationFund.Create(
            ValidMinistryId,
            "Diezmos y Ofrendas — Acción Social",
            null,
            "Sostenimiento del ministerio local y apoyo diaconal.",
            "2 Corintios 9:7",
            "DIEZMO");

        Assert.Equal("diezmos-y-ofrendas-accion-social", fund.Slug);
        Assert.Equal("DIEZMO", fund.SuggestedConcept);
    }

    [Fact]
    public void CreateFaq_WithEmptyAnswer_ThrowsDomainException()
    {
        var ex = Assert.Throws<DomainException>(() => DonationFaq.Create(
            ValidMinistryId,
            "¿Emiten certificado de donación?",
            "   "));

        Assert.Equal("Donations.FaqAnswerRequired", ex.Code);
    }
}
