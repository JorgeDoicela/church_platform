using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Donations;

public sealed class DonationChannel : AuditableEntity
{
    public Guid MinistryId { get; private set; }
    public DonationChannelType ChannelType { get; private set; } = DonationChannelType.BankTransfer;
    public string Title { get; private set; } = string.Empty;
    public string BankName { get; private set; } = string.Empty;
    public BankAccountType AccountType { get; private set; } = BankAccountType.Savings;
    public string AccountNumber { get; private set; } = string.Empty;
    public string AccountHolderName { get; private set; } = string.Empty;
    public string AccountHolderDocument { get; private set; } = string.Empty;
    public string CurrencyCode { get; private set; } = "COP";
    public string? QrImageUrl { get; private set; }
    public string? ExternalUrl { get; private set; }
    public string Instructions { get; private set; } = string.Empty;
    public bool IsPrimary { get; private set; }
    public bool IsActive { get; private set; } = true;
    public int DisplayOrder { get; private set; }

    private DonationChannel() { }

    public static DonationChannel Create(
        Guid ministryId,
        DonationChannelType channelType,
        string title,
        string bankName,
        BankAccountType accountType,
        string accountNumber,
        string accountHolderName,
        string accountHolderDocument,
        string currencyCode,
        string? qrImageUrl,
        string? externalUrl,
        string instructions,
        bool isPrimary = false,
        bool isActive = true,
        int displayOrder = 0)
    {
        if (ministryId == Guid.Empty)
        {
            throw new DomainException("Donations.InvalidMinistry", "El ministerio es obligatorio.");
        }

        var channel = new DonationChannel
        {
            MinistryId = ministryId,
            IsActive = isActive
        };

        channel.ApplyDetails(
            channelType,
            title,
            bankName,
            accountType,
            accountNumber,
            accountHolderName,
            accountHolderDocument,
            currencyCode,
            qrImageUrl,
            externalUrl,
            instructions,
            isPrimary,
            displayOrder);

        return channel;
    }

    public void Update(
        DonationChannelType channelType,
        string title,
        string bankName,
        BankAccountType accountType,
        string accountNumber,
        string accountHolderName,
        string accountHolderDocument,
        string currencyCode,
        string? qrImageUrl,
        string? externalUrl,
        string instructions,
        bool isPrimary,
        bool isActive,
        int displayOrder)
    {
        ApplyDetails(
            channelType,
            title,
            bankName,
            accountType,
            accountNumber,
            accountHolderName,
            accountHolderDocument,
            currencyCode,
            qrImageUrl,
            externalUrl,
            instructions,
            isPrimary,
            displayOrder);

        IsActive = isActive;
    }

    public void Activate() => IsActive = true;

    public void Deactivate() => IsActive = false;

    public void SetPrimary(bool isPrimary) => IsPrimary = isPrimary;

    public void SetDisplayOrder(int displayOrder)
    {
        if (displayOrder < 0)
        {
            throw new DomainException("Donations.InvalidDisplayOrder", "El orden de visualización no puede ser negativo.");
        }

        DisplayOrder = displayOrder;
    }

    private void ApplyDetails(
        DonationChannelType channelType,
        string title,
        string bankName,
        BankAccountType accountType,
        string accountNumber,
        string accountHolderName,
        string accountHolderDocument,
        string currencyCode,
        string? qrImageUrl,
        string? externalUrl,
        string instructions,
        bool isPrimary,
        int displayOrder)
    {
        if (!Enum.IsDefined(channelType))
        {
            throw new DomainException("Donations.InvalidChannelType", "El tipo de canal de donación no es válido.");
        }

        if (!Enum.IsDefined(accountType))
        {
            throw new DomainException("Donations.InvalidAccountType", "El tipo de cuenta no es válido.");
        }

        var cleanTitle = (title ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(cleanTitle))
        {
            throw new DomainException("Donations.TitleRequired", "El título del canal es obligatorio.");
        }

        if (cleanTitle.Length > 160)
        {
            throw new DomainException("Donations.TitleTooLong", "El título no puede superar los 160 caracteres.");
        }

        var cleanBankName = (bankName ?? string.Empty).Trim();
        if (cleanBankName.Length > 120)
        {
            throw new DomainException("Donations.BankNameTooLong", "El nombre de la entidad no puede superar los 120 caracteres.");
        }

        var cleanAccountNumber = (accountNumber ?? string.Empty).Trim();
        if (cleanAccountNumber.Length > 80)
        {
            throw new DomainException("Donations.AccountNumberTooLong", "El número de cuenta o llave no puede superar los 80 caracteres.");
        }

        var cleanHolderName = (accountHolderName ?? string.Empty).Trim();
        if (cleanHolderName.Length > 160)
        {
            throw new DomainException("Donations.AccountHolderTooLong", "El nombre del titular no puede superar los 160 caracteres.");
        }

        var cleanHolderDoc = (accountHolderDocument ?? string.Empty).Trim();
        if (cleanHolderDoc.Length > 60)
        {
            throw new DomainException("Donations.DocumentTooLong", "El NIT o documento del titular no puede superar los 60 caracteres.");
        }

        if (channelType is DonationChannelType.BankTransfer or DonationChannelType.DigitalWallet)
        {
            if (string.IsNullOrWhiteSpace(cleanBankName))
            {
                throw new DomainException("Donations.BankNameRequired", "El nombre del banco o entidad es obligatorio.");
            }

            if (string.IsNullOrWhiteSpace(cleanAccountNumber))
            {
                throw new DomainException("Donations.AccountNumberRequired", "El número de cuenta o llave es obligatorio.");
            }

            if (string.IsNullOrWhiteSpace(cleanHolderName))
            {
                throw new DomainException("Donations.AccountHolderRequired", "El nombre del titular es obligatorio.");
            }
        }

        var cleanCurrency = string.IsNullOrWhiteSpace(currencyCode)
            ? "COP"
            : currencyCode.Trim().ToUpperInvariant();

        if (cleanCurrency.Length != 3 || !cleanCurrency.All(char.IsAsciiLetterUpper))
        {
            throw new DomainException("Donations.InvalidCurrency", "La moneda debe ser un código ISO de 3 letras (por ejemplo, COP o USD).");
        }

        string? cleanQrUrl = null;
        if (!string.IsNullOrWhiteSpace(qrImageUrl))
        {
            var trimmedQr = qrImageUrl.Trim();
            if (trimmedQr.Length > 1000)
            {
                throw new DomainException("Donations.QrImageUrlTooLong", "La URL de la imagen QR no puede superar los 1000 caracteres.");
            }

            var isRelative = trimmedQr.StartsWith('/');
            var isValidHttp = Uri.TryCreate(trimmedQr, UriKind.Absolute, out var qrUri)
                && (qrUri.Scheme == Uri.UriSchemeHttp || qrUri.Scheme == Uri.UriSchemeHttps);

            if (!isRelative && !isValidHttp)
            {
                throw new DomainException("Donations.InvalidQrImageUrl", "La imagen QR debe ser una ruta relativa válida o una URL http/https.");
            }

            cleanQrUrl = trimmedQr;
        }

        string? cleanExternalUrl = null;
        if (!string.IsNullOrWhiteSpace(externalUrl))
        {
            var trimmedExternal = externalUrl.Trim();
            if (trimmedExternal.Length > 1000)
            {
                throw new DomainException("Donations.ExternalUrlTooLong", "El enlace externo no puede superar los 1000 caracteres.");
            }

            if (!Uri.TryCreate(trimmedExternal, UriKind.Absolute, out var extUri)
                || (extUri.Scheme != Uri.UriSchemeHttp && extUri.Scheme != Uri.UriSchemeHttps))
            {
                throw new DomainException("Donations.InvalidExternalUrl", "El enlace externo debe ser una URL http o https válida.");
            }

            cleanExternalUrl = trimmedExternal;
        }

        if (channelType == DonationChannelType.ExternalLink && string.IsNullOrWhiteSpace(cleanExternalUrl))
        {
            throw new DomainException("Donations.ExternalUrlRequired", "El enlace externo es obligatorio para canales de tipo enlace.");
        }

        var cleanInstructions = (instructions ?? string.Empty).Trim();
        if (cleanInstructions.Length > 1000)
        {
            throw new DomainException("Donations.InstructionsTooLong", "Las instrucciones no pueden superar los 1000 caracteres.");
        }

        if (displayOrder < 0)
        {
            throw new DomainException("Donations.InvalidDisplayOrder", "El orden de visualización no puede ser negativo.");
        }

        ChannelType = channelType;
        Title = cleanTitle;
        BankName = cleanBankName;
        AccountType = accountType;
        AccountNumber = cleanAccountNumber;
        AccountHolderName = cleanHolderName;
        AccountHolderDocument = cleanHolderDoc;
        CurrencyCode = cleanCurrency;
        QrImageUrl = cleanQrUrl;
        ExternalUrl = cleanExternalUrl;
        Instructions = cleanInstructions;
        IsPrimary = isPrimary;
        DisplayOrder = displayOrder;
    }
}
