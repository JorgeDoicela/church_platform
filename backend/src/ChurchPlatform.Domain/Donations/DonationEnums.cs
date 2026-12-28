namespace ChurchPlatform.Domain.Donations;

public enum DonationChannelType
{
    BankTransfer = 0,
    DigitalWallet = 1,
    ExternalLink = 2,
    InPerson = 3
}

public enum BankAccountType
{
    Savings = 0,
    Checking = 1,
    DigitalKey = 2,
    Other = 3
}
