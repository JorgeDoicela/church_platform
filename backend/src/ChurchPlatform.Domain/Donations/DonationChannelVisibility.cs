namespace ChurchPlatform.Domain.Donations;

public sealed record DonationChannelVisibility(
    bool ShowChannelType = false,
    bool ShowPrimaryBadge = false,
    bool ShowBankName = false,
    bool ShowAccountType = false,
    bool ShowCurrency = false)
{
    public static DonationChannelVisibility Minimal { get; } = new();
}
