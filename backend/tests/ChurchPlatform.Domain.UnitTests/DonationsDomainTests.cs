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
    public void CreateChannel_BankTransferWithoutAccountNumberAndQr_ThrowsDomainException()
    {
        var ex = Assert.Throws<DomainException>(() => DonationChannel.Create(
            ValidMinistryId,
            DonationChannelType.BankTransfer,
            "Banco Pichincha",
            "Banco Pichincha",
            BankAccountType.Savings,
            "   ",
            "IBSS",
            "RUC 1790000000001",
            "USD",
            null,
            null,
            string.Empty));

        Assert.Equal("Donations.AccountOrQrRequired", ex.Code);
    }

    [Fact]
    public void CreateChannel_DigitalWalletWithOnlyQrAndNoPersonalData_Succeeds()
    {
        var channel = DonationChannel.Create(
            ValidMinistryId,
            DonationChannelType.DigitalWallet,
            "Banco Pichincha — Deuna!",
            "Banco Pichincha",
            BankAccountType.DigitalKey,
            string.Empty,
            string.Empty,
            string.Empty,
            "USD",
            "/images/uploads/donations/2026/12/deuna-qr.webp",
            null,
            "Cuenta temporal autorizada por la tesorería de la iglesia.");

        Assert.Equal(string.Empty, channel.AccountNumber);
        Assert.Equal(string.Empty, channel.AccountHolderName);
        Assert.Equal(string.Empty, channel.AccountHolderDocument);
        Assert.Equal("USD", channel.CurrencyCode);
        Assert.Equal("/images/uploads/donations/2026/12/deuna-qr.webp", channel.QrImageUrl);
        Assert.Equal(DonationChannelVisibility.Minimal, channel.PublicVisibility);
    }

    [Fact]
    public void CreateAndUpdateChannel_PersistsPublicVisibilityPreferences()
    {
        var initialVisibility = new DonationChannelVisibility(
            ShowChannelType: true,
            ShowPrimaryBadge: false,
            ShowBankName: true,
            ShowAccountType: true,
            ShowCurrency: false);

        var channel = DonationChannel.Create(
            ValidMinistryId,
            DonationChannelType.BankTransfer,
            "Cuenta Corriente IBSS",
            "Banco Pichincha",
            BankAccountType.Checking,
            "2100123456",
            "Iglesia Bautista Soberano Señor",
            "1790000000001",
            "USD",
            null,
            null,
            string.Empty,
            isPrimary: true,
            publicVisibility: initialVisibility);

        Assert.Equal(initialVisibility, channel.PublicVisibility);

        var updatedVisibility = new DonationChannelVisibility(
            ShowChannelType: false,
            ShowPrimaryBadge: true,
            ShowBankName: false,
            ShowAccountType: true,
            ShowCurrency: true);

        channel.Update(
            DonationChannelType.BankTransfer,
            "Cuenta Corriente IBSS",
            "Banco Pichincha",
            BankAccountType.Checking,
            "2100123456",
            "Iglesia Bautista Soberano Señor",
            "1790000000001",
            "USD",
            null,
            null,
            string.Empty,
            isPrimary: true,
            isActive: true,
            displayOrder: 0,
            publicVisibility: updatedVisibility);

        Assert.Equal(updatedVisibility, channel.PublicVisibility);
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
