using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Application.Donations.DTOs;
using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Donations;

namespace ChurchPlatform.Application.Donations.Services;

public interface IDonationService
{
    Task<Result<PublicDonationsOverviewDto>> GetPublicOverviewAsync(CancellationToken cancellationToken = default);
    Task<Result<RevealedDonationChannelsDto>> RevealPublicChannelsAsync(
        string? turnstileToken,
        string? remoteIp,
        CancellationToken cancellationToken = default);
    Task<Result<string>> ResolvePublicQrFilePathAsync(
        Guid channelId,
        long expiresUnix,
        string signature,
        CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<DonationChannelDto>>> ListChannelsAsync(Guid ministryId, bool? isActive, CancellationToken cancellationToken = default);
    Task<Result<DonationChannelDto>> GetChannelByIdAsync(Guid ministryId, Guid channelId, CancellationToken cancellationToken = default);
    Task<Result<DonationChannelDto>> CreateChannelAsync(Guid ministryId, UpsertDonationChannelRequest request, CancellationToken cancellationToken = default);
    Task<Result<DonationChannelDto>> UpdateChannelAsync(Guid ministryId, Guid channelId, UpsertDonationChannelRequest request, CancellationToken cancellationToken = default);
    Task<Result<DonationChannelDto>> SetChannelActiveAsync(Guid ministryId, Guid channelId, bool isActive, CancellationToken cancellationToken = default);
    Task<Result<IReadOnlyList<DonationChannelDto>>> ReorderChannelsAsync(Guid ministryId, ReorderDonationsRequest request, CancellationToken cancellationToken = default);
    Task<Result> DeleteChannelAsync(Guid ministryId, Guid channelId, CancellationToken cancellationToken = default);
    Task<Result<UploadedQrImageDto>> UploadQrImageAsync(
        Guid ministryId,
        Stream sourceStream,
        string originalFileName,
        string? preferredSlug,
        CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<DonationFundDto>>> ListFundsAsync(Guid ministryId, bool? isActive, CancellationToken cancellationToken = default);
    Task<Result<DonationFundDto>> GetFundByIdAsync(Guid ministryId, Guid fundId, CancellationToken cancellationToken = default);
    Task<Result<DonationFundDto>> CreateFundAsync(Guid ministryId, UpsertDonationFundRequest request, CancellationToken cancellationToken = default);
    Task<Result<DonationFundDto>> UpdateFundAsync(Guid ministryId, Guid fundId, UpsertDonationFundRequest request, CancellationToken cancellationToken = default);
    Task<Result<DonationFundDto>> SetFundActiveAsync(Guid ministryId, Guid fundId, bool isActive, CancellationToken cancellationToken = default);
    Task<Result<IReadOnlyList<DonationFundDto>>> ReorderFundsAsync(Guid ministryId, ReorderDonationsRequest request, CancellationToken cancellationToken = default);
    Task<Result> DeleteFundAsync(Guid ministryId, Guid fundId, CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<DonationFaqDto>>> ListFaqsAsync(Guid ministryId, bool? isActive, CancellationToken cancellationToken = default);
    Task<Result<DonationFaqDto>> GetFaqByIdAsync(Guid ministryId, Guid faqId, CancellationToken cancellationToken = default);
    Task<Result<DonationFaqDto>> CreateFaqAsync(Guid ministryId, UpsertDonationFaqRequest request, CancellationToken cancellationToken = default);
    Task<Result<DonationFaqDto>> UpdateFaqAsync(Guid ministryId, Guid faqId, UpsertDonationFaqRequest request, CancellationToken cancellationToken = default);
    Task<Result<DonationFaqDto>> SetFaqActiveAsync(Guid ministryId, Guid faqId, bool isActive, CancellationToken cancellationToken = default);
    Task<Result<IReadOnlyList<DonationFaqDto>>> ReorderFaqsAsync(Guid ministryId, ReorderDonationsRequest request, CancellationToken cancellationToken = default);
    Task<Result> DeleteFaqAsync(Guid ministryId, Guid faqId, CancellationToken cancellationToken = default);
}

public sealed class DonationService(
    IDonationChannelRepository channelRepository,
    IDonationFundRepository fundRepository,
    IDonationFaqRepository faqRepository,
    IMinistryRepository ministryRepository,
    IPublicImageStorageService imageStorageService,
    ITurnstileVerifier turnstileVerifier,
    IDonationQrTokenService qrTokenService,
    IUnitOfWork unitOfWork) : IDonationService
{
    private const string TurnstileRevealAction = "donations_reveal";

    public async Task<Result<PublicDonationsOverviewDto>> GetPublicOverviewAsync(CancellationToken cancellationToken = default)
    {
        var channels = await channelRepository.ListActivePublicAsync(cancellationToken);
        var funds = await fundRepository.ListActivePublicAsync(cancellationToken);
        var faqs = await faqRepository.ListActivePublicAsync(cancellationToken);

        var hasChannels = channels.Count > 0;
        var requiresVerification = hasChannels && turnstileVerifier.IsEnabled;

        IReadOnlyList<PublicDonationChannelDto> publicChannels = requiresVerification
            ? []
            : channels.Select(c => MapPublicChannel(c, signLocalQr: true)).ToList();

        return Result.Success(new PublicDonationsOverviewDto(
            publicChannels,
            funds.Select(MapPublicFund).ToList(),
            faqs.Select(MapPublicFaq).ToList(),
            hasChannels,
            requiresVerification,
            requiresVerification ? turnstileVerifier.SiteKey : null));
    }

    public async Task<Result<RevealedDonationChannelsDto>> RevealPublicChannelsAsync(
        string? turnstileToken,
        string? remoteIp,
        CancellationToken cancellationToken = default)
    {
        if (turnstileVerifier.IsEnabled)
        {
            var verification = await turnstileVerifier.VerifyAsync(
                turnstileToken ?? string.Empty,
                remoteIp,
                TurnstileRevealAction,
                cancellationToken);

            if (!verification.IsValid)
            {
                return Result.Failure<RevealedDonationChannelsDto>(
                    Error.Validation(
                        "Donations.TurnstileVerificationFailed",
                        "No se pudo completar la verificación anti-bots. Recarga la verificación e intenta nuevamente."));
            }
        }

        var channels = await channelRepository.ListActivePublicAsync(cancellationToken);
        var mapped = channels
            .Select(c => MapPublicChannel(c, signLocalQr: true))
            .ToList();

        return Result.Success(new RevealedDonationChannelsDto(mapped));
    }

    public async Task<Result<string>> ResolvePublicQrFilePathAsync(
        Guid channelId,
        long expiresUnix,
        string signature,
        CancellationToken cancellationToken = default)
    {
        if (!qrTokenService.ValidateToken(channelId, expiresUnix, signature))
        {
            return Result.Failure<string>(
                Error.Forbidden("Donations.InvalidOrExpiredQrToken", "El enlace del código QR ha expirado. Verifica nuevamente para verlo."));
        }

        var channel = await channelRepository.GetByIdAsync(channelId, cancellationToken);
        if (channel is null || !channel.IsActive || string.IsNullOrWhiteSpace(channel.QrImageUrl))
        {
            return Result.Failure<string>(
                Error.NotFound("Donations.QrNotFound", "Código QR no encontrado."));
        }

        var localPath = imageStorageService.TryResolveLocalFilePath(channel.QrImageUrl, "donations");
        if (localPath is null)
        {
            return Result.Failure<string>(
                Error.NotFound("Donations.QrFileNotFound", "El archivo del código QR no está disponible."));
        }

        return Result.Success(localPath);
    }

    public async Task<Result<IReadOnlyList<DonationChannelDto>>> ListChannelsAsync(
        Guid ministryId,
        bool? isActive,
        CancellationToken cancellationToken = default)
    {
        var items = await channelRepository.ListByMinistryAsync(ministryId, isActive, cancellationToken);
        return Result.Success<IReadOnlyList<DonationChannelDto>>(items.Select(MapChannel).ToList());
    }

    public async Task<Result<DonationChannelDto>> GetChannelByIdAsync(
        Guid ministryId,
        Guid channelId,
        CancellationToken cancellationToken = default)
    {
        var channel = await channelRepository.GetByIdAsync(channelId, cancellationToken);
        if (channel is null || channel.MinistryId != ministryId)
        {
            return Result.Failure<DonationChannelDto>(Error.NotFound("Donations.ChannelNotFound", "Canal de donación no encontrado."));
        }

        return Result.Success(MapChannel(channel));
    }

    public async Task<Result<DonationChannelDto>> CreateChannelAsync(
        Guid ministryId,
        UpsertDonationChannelRequest request,
        CancellationToken cancellationToken = default)
    {
        var ministry = await ministryRepository.GetByIdAsync(ministryId, cancellationToken);
        if (ministry is null)
        {
            return Result.Failure<DonationChannelDto>(Error.NotFound("Identity.MinistryNotFound", "Ministerio no encontrado."));
        }

        var displayOrder = request.DisplayOrder ?? await channelRepository.GetNextDisplayOrderAsync(ministryId, cancellationToken);

        var channel = DonationChannel.Create(
            ministryId,
            request.ChannelType,
            request.Title,
            request.BankName,
            request.AccountType,
            request.AccountNumber,
            request.AccountHolderName,
            request.AccountHolderDocument,
            request.CurrencyCode,
            request.QrImageUrl,
            request.ExternalUrl,
            request.Instructions,
            request.IsPrimary,
            request.IsActive,
            displayOrder,
            MapVisibility(request.PublicVisibility));

        if (request.IsPrimary)
        {
            await ClearOtherPrimaryChannelsAsync(ministryId, null, cancellationToken);
        }

        await channelRepository.AddAsync(channel, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result.Success(MapChannel(channel));
    }

    public async Task<Result<DonationChannelDto>> UpdateChannelAsync(
        Guid ministryId,
        Guid channelId,
        UpsertDonationChannelRequest request,
        CancellationToken cancellationToken = default)
    {
        var channel = await channelRepository.GetByIdForUpdateAsync(channelId, cancellationToken);
        if (channel is null || channel.MinistryId != ministryId)
        {
            return Result.Failure<DonationChannelDto>(Error.NotFound("Donations.ChannelNotFound", "Canal de donación no encontrado."));
        }

        channel.Update(
            request.ChannelType,
            request.Title,
            request.BankName,
            request.AccountType,
            request.AccountNumber,
            request.AccountHolderName,
            request.AccountHolderDocument,
            request.CurrencyCode,
            request.QrImageUrl,
            request.ExternalUrl,
            request.Instructions,
            request.IsPrimary,
            request.IsActive,
            request.DisplayOrder ?? channel.DisplayOrder,
            request.PublicVisibility is null ? null : MapVisibility(request.PublicVisibility));

        if (request.IsPrimary)
        {
            await ClearOtherPrimaryChannelsAsync(ministryId, channel.Id, cancellationToken);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success(MapChannel(channel));
    }

    public async Task<Result<DonationChannelDto>> SetChannelActiveAsync(
        Guid ministryId,
        Guid channelId,
        bool isActive,
        CancellationToken cancellationToken = default)
    {
        var channel = await channelRepository.GetByIdForUpdateAsync(channelId, cancellationToken);
        if (channel is null || channel.MinistryId != ministryId)
        {
            return Result.Failure<DonationChannelDto>(Error.NotFound("Donations.ChannelNotFound", "Canal de donación no encontrado."));
        }

        if (isActive)
        {
            channel.Activate();
        }
        else
        {
            channel.Deactivate();
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success(MapChannel(channel));
    }

    public async Task<Result<IReadOnlyList<DonationChannelDto>>> ReorderChannelsAsync(
        Guid ministryId,
        ReorderDonationsRequest request,
        CancellationToken cancellationToken = default)
    {
        if (request.OrderedIds is null || request.OrderedIds.Count == 0)
        {
            return Result.Failure<IReadOnlyList<DonationChannelDto>>(
                Error.Validation("Donations.EmptyOrderList", "Debes enviar al menos un identificador para reordenar."));
        }

        var items = await channelRepository.GetByMinistryForUpdateAsync(ministryId, cancellationToken);
        var byId = items.ToDictionary(x => x.Id);

        var order = 0;
        var seen = new HashSet<Guid>();
        foreach (var id in request.OrderedIds)
        {
            if (seen.Add(id) && byId.TryGetValue(id, out var item))
            {
                item.SetDisplayOrder(order++);
            }
        }

        foreach (var remaining in items.Where(x => !seen.Contains(x.Id)).OrderBy(x => x.DisplayOrder))
        {
            remaining.SetDisplayOrder(order++);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success<IReadOnlyList<DonationChannelDto>>(
            items.OrderBy(x => x.DisplayOrder).Select(MapChannel).ToList());
    }

    public async Task<Result> DeleteChannelAsync(Guid ministryId, Guid channelId, CancellationToken cancellationToken = default)
    {
        var channel = await channelRepository.GetByIdForUpdateAsync(channelId, cancellationToken);
        if (channel is null || channel.MinistryId != ministryId)
        {
            return Result.Failure(Error.NotFound("Donations.ChannelNotFound", "Canal de donación no encontrado."));
        }

        channelRepository.Remove(channel);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result<UploadedQrImageDto>> UploadQrImageAsync(
        Guid ministryId,
        Stream sourceStream,
        string originalFileName,
        string? preferredSlug,
        CancellationToken cancellationToken = default)
    {
        var ministry = await ministryRepository.GetByIdAsync(ministryId, cancellationToken);
        if (ministry is null)
        {
            return Result.Failure<UploadedQrImageDto>(Error.NotFound("Identity.MinistryNotFound", "Ministerio no encontrado."));
        }

        var stored = await imageStorageService.SaveAsWebpAsync(
            sourceStream,
            originalFileName,
            "donations",
            preferredSlug,
            cancellationToken);

        if (stored.IsFailure)
        {
            return Result.Failure<UploadedQrImageDto>(stored.Error);
        }

        return Result.Success(new UploadedQrImageDto(
            stored.Value.RelativeUrl,
            stored.Value.FileName,
            stored.Value.SizeBytes,
            stored.Value.ContentType));
    }

    public async Task<Result<IReadOnlyList<DonationFundDto>>> ListFundsAsync(
        Guid ministryId,
        bool? isActive,
        CancellationToken cancellationToken = default)
    {
        var items = await fundRepository.ListByMinistryAsync(ministryId, isActive, cancellationToken);
        return Result.Success<IReadOnlyList<DonationFundDto>>(items.Select(MapFund).ToList());
    }

    public async Task<Result<DonationFundDto>> GetFundByIdAsync(
        Guid ministryId,
        Guid fundId,
        CancellationToken cancellationToken = default)
    {
        var fund = await fundRepository.GetByIdAsync(fundId, cancellationToken);
        if (fund is null || fund.MinistryId != ministryId)
        {
            return Result.Failure<DonationFundDto>(Error.NotFound("Donations.FundNotFound", "Fondo de ofrenda no encontrado."));
        }

        return Result.Success(MapFund(fund));
    }

    public async Task<Result<DonationFundDto>> CreateFundAsync(
        Guid ministryId,
        UpsertDonationFundRequest request,
        CancellationToken cancellationToken = default)
    {
        var ministry = await ministryRepository.GetByIdAsync(ministryId, cancellationToken);
        if (ministry is null)
        {
            return Result.Failure<DonationFundDto>(Error.NotFound("Identity.MinistryNotFound", "Ministerio no encontrado."));
        }

        var displayOrder = request.DisplayOrder ?? await fundRepository.GetNextDisplayOrderAsync(ministryId, cancellationToken);
        var fund = DonationFund.Create(
            ministryId,
            request.Name,
            request.Slug,
            request.Description,
            request.ScriptureReference,
            request.SuggestedConcept,
            request.IsActive,
            displayOrder);

        if (await fundRepository.SlugExistsAsync(fund.Slug, null, cancellationToken))
        {
            return Result.Failure<DonationFundDto>(
                Error.Conflict("Donations.DuplicateFundSlug", $"Ya existe un fondo con el identificador '{fund.Slug}'."));
        }

        await fundRepository.AddAsync(fund, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success(MapFund(fund));
    }

    public async Task<Result<DonationFundDto>> UpdateFundAsync(
        Guid ministryId,
        Guid fundId,
        UpsertDonationFundRequest request,
        CancellationToken cancellationToken = default)
    {
        var fund = await fundRepository.GetByIdForUpdateAsync(fundId, cancellationToken);
        if (fund is null || fund.MinistryId != ministryId)
        {
            return Result.Failure<DonationFundDto>(Error.NotFound("Donations.FundNotFound", "Fondo de ofrenda no encontrado."));
        }

        fund.Update(
            request.Name,
            request.Slug,
            request.Description,
            request.ScriptureReference,
            request.SuggestedConcept,
            request.IsActive,
            request.DisplayOrder ?? fund.DisplayOrder);

        if (await fundRepository.SlugExistsAsync(fund.Slug, fund.Id, cancellationToken))
        {
            return Result.Failure<DonationFundDto>(
                Error.Conflict("Donations.DuplicateFundSlug", $"Ya existe un fondo con el identificador '{fund.Slug}'."));
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success(MapFund(fund));
    }

    public async Task<Result<DonationFundDto>> SetFundActiveAsync(
        Guid ministryId,
        Guid fundId,
        bool isActive,
        CancellationToken cancellationToken = default)
    {
        var fund = await fundRepository.GetByIdForUpdateAsync(fundId, cancellationToken);
        if (fund is null || fund.MinistryId != ministryId)
        {
            return Result.Failure<DonationFundDto>(Error.NotFound("Donations.FundNotFound", "Fondo de ofrenda no encontrado."));
        }

        if (isActive)
        {
            fund.Activate();
        }
        else
        {
            fund.Deactivate();
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success(MapFund(fund));
    }

    public async Task<Result<IReadOnlyList<DonationFundDto>>> ReorderFundsAsync(
        Guid ministryId,
        ReorderDonationsRequest request,
        CancellationToken cancellationToken = default)
    {
        if (request.OrderedIds is null || request.OrderedIds.Count == 0)
        {
            return Result.Failure<IReadOnlyList<DonationFundDto>>(
                Error.Validation("Donations.EmptyOrderList", "Debes enviar al menos un identificador para reordenar."));
        }

        var items = await fundRepository.GetByMinistryForUpdateAsync(ministryId, cancellationToken);
        var byId = items.ToDictionary(x => x.Id);

        var order = 0;
        var seen = new HashSet<Guid>();
        foreach (var id in request.OrderedIds)
        {
            if (seen.Add(id) && byId.TryGetValue(id, out var item))
            {
                item.SetDisplayOrder(order++);
            }
        }

        foreach (var remaining in items.Where(x => !seen.Contains(x.Id)).OrderBy(x => x.DisplayOrder))
        {
            remaining.SetDisplayOrder(order++);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success<IReadOnlyList<DonationFundDto>>(
            items.OrderBy(x => x.DisplayOrder).Select(MapFund).ToList());
    }

    public async Task<Result> DeleteFundAsync(Guid ministryId, Guid fundId, CancellationToken cancellationToken = default)
    {
        var fund = await fundRepository.GetByIdForUpdateAsync(fundId, cancellationToken);
        if (fund is null || fund.MinistryId != ministryId)
        {
            return Result.Failure(Error.NotFound("Donations.FundNotFound", "Fondo de ofrenda no encontrado."));
        }

        fundRepository.Remove(fund);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result<IReadOnlyList<DonationFaqDto>>> ListFaqsAsync(
        Guid ministryId,
        bool? isActive,
        CancellationToken cancellationToken = default)
    {
        var items = await faqRepository.ListByMinistryAsync(ministryId, isActive, cancellationToken);
        return Result.Success<IReadOnlyList<DonationFaqDto>>(items.Select(MapFaq).ToList());
    }

    public async Task<Result<DonationFaqDto>> GetFaqByIdAsync(
        Guid ministryId,
        Guid faqId,
        CancellationToken cancellationToken = default)
    {
        var faq = await faqRepository.GetByIdAsync(faqId, cancellationToken);
        if (faq is null || faq.MinistryId != ministryId)
        {
            return Result.Failure<DonationFaqDto>(Error.NotFound("Donations.FaqNotFound", "Pregunta frecuente no encontrada."));
        }

        return Result.Success(MapFaq(faq));
    }

    public async Task<Result<DonationFaqDto>> CreateFaqAsync(
        Guid ministryId,
        UpsertDonationFaqRequest request,
        CancellationToken cancellationToken = default)
    {
        var ministry = await ministryRepository.GetByIdAsync(ministryId, cancellationToken);
        if (ministry is null)
        {
            return Result.Failure<DonationFaqDto>(Error.NotFound("Identity.MinistryNotFound", "Ministerio no encontrado."));
        }

        var displayOrder = request.DisplayOrder ?? await faqRepository.GetNextDisplayOrderAsync(ministryId, cancellationToken);
        var faq = DonationFaq.Create(
            ministryId,
            request.Question,
            request.Answer,
            request.IsActive,
            displayOrder);

        await faqRepository.AddAsync(faq, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success(MapFaq(faq));
    }

    public async Task<Result<DonationFaqDto>> UpdateFaqAsync(
        Guid ministryId,
        Guid faqId,
        UpsertDonationFaqRequest request,
        CancellationToken cancellationToken = default)
    {
        var faq = await faqRepository.GetByIdForUpdateAsync(faqId, cancellationToken);
        if (faq is null || faq.MinistryId != ministryId)
        {
            return Result.Failure<DonationFaqDto>(Error.NotFound("Donations.FaqNotFound", "Pregunta frecuente no encontrada."));
        }

        faq.Update(
            request.Question,
            request.Answer,
            request.IsActive,
            request.DisplayOrder ?? faq.DisplayOrder);

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success(MapFaq(faq));
    }

    public async Task<Result<DonationFaqDto>> SetFaqActiveAsync(
        Guid ministryId,
        Guid faqId,
        bool isActive,
        CancellationToken cancellationToken = default)
    {
        var faq = await faqRepository.GetByIdForUpdateAsync(faqId, cancellationToken);
        if (faq is null || faq.MinistryId != ministryId)
        {
            return Result.Failure<DonationFaqDto>(Error.NotFound("Donations.FaqNotFound", "Pregunta frecuente no encontrada."));
        }

        if (isActive)
        {
            faq.Activate();
        }
        else
        {
            faq.Deactivate();
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success(MapFaq(faq));
    }

    public async Task<Result<IReadOnlyList<DonationFaqDto>>> ReorderFaqsAsync(
        Guid ministryId,
        ReorderDonationsRequest request,
        CancellationToken cancellationToken = default)
    {
        if (request.OrderedIds is null || request.OrderedIds.Count == 0)
        {
            return Result.Failure<IReadOnlyList<DonationFaqDto>>(
                Error.Validation("Donations.EmptyOrderList", "Debes enviar al menos un identificador para reordenar."));
        }

        var items = await faqRepository.GetByMinistryForUpdateAsync(ministryId, cancellationToken);
        var byId = items.ToDictionary(x => x.Id);

        var order = 0;
        var seen = new HashSet<Guid>();
        foreach (var id in request.OrderedIds)
        {
            if (seen.Add(id) && byId.TryGetValue(id, out var item))
            {
                item.SetDisplayOrder(order++);
            }
        }

        foreach (var remaining in items.Where(x => !seen.Contains(x.Id)).OrderBy(x => x.DisplayOrder))
        {
            remaining.SetDisplayOrder(order++);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success<IReadOnlyList<DonationFaqDto>>(
            items.OrderBy(x => x.DisplayOrder).Select(MapFaq).ToList());
    }

    public async Task<Result> DeleteFaqAsync(Guid ministryId, Guid faqId, CancellationToken cancellationToken = default)
    {
        var faq = await faqRepository.GetByIdForUpdateAsync(faqId, cancellationToken);
        if (faq is null || faq.MinistryId != ministryId)
        {
            return Result.Failure(Error.NotFound("Donations.FaqNotFound", "Pregunta frecuente no encontrada."));
        }

        faqRepository.Remove(faq);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    private async Task ClearOtherPrimaryChannelsAsync(
        Guid ministryId,
        Guid? keepChannelId,
        CancellationToken cancellationToken)
    {
        var existing = await channelRepository.GetByMinistryForUpdateAsync(ministryId, cancellationToken);
        foreach (var item in existing)
        {
            if (item.IsPrimary && item.Id != keepChannelId)
            {
                item.SetPrimary(false);
            }
        }
    }

    private PublicDonationChannelDto MapPublicChannel(DonationChannel c, bool signLocalQr)
    {
        var qrUrl = c.QrImageUrl;
        if (signLocalQr
            && !string.IsNullOrWhiteSpace(qrUrl)
            && qrUrl.StartsWith('/'))
        {
            qrUrl = qrTokenService.CreateSignedPath(c.Id);
        }

        return new(
            c.Id,
            c.ChannelType,
            c.Title,
            c.BankName,
            c.AccountType,
            c.AccountNumber,
            c.AccountHolderName,
            c.AccountHolderDocument,
            c.CurrencyCode,
            qrUrl,
            c.ExternalUrl,
            c.Instructions,
            c.IsPrimary,
            c.DisplayOrder,
            MapVisibilityDto(c.PublicVisibility));
    }

    private static PublicDonationFundDto MapPublicFund(DonationFund f) => new(
        f.Id,
        f.Slug,
        f.Name,
        f.Description,
        f.ScriptureReference,
        f.SuggestedConcept,
        f.DisplayOrder);

    private static PublicDonationFaqDto MapPublicFaq(DonationFaq q) => new(
        q.Id,
        q.Question,
        q.Answer,
        q.DisplayOrder);

    private DonationChannelDto MapChannel(DonationChannel c)
    {
        var qrPreviewUrl = !string.IsNullOrWhiteSpace(c.QrImageUrl) && c.QrImageUrl.StartsWith('/')
            ? qrTokenService.CreateSignedPath(c.Id, TimeSpan.FromMinutes(30))
            : c.QrImageUrl;

        return new(
            c.Id,
            c.MinistryId,
            c.ChannelType,
            c.Title,
            c.BankName,
            c.AccountType,
            c.AccountNumber,
            c.AccountHolderName,
            c.AccountHolderDocument,
            c.CurrencyCode,
            c.QrImageUrl,
            qrPreviewUrl,
            c.ExternalUrl,
            c.Instructions,
            c.IsPrimary,
            c.IsActive,
            c.DisplayOrder,
            MapVisibilityDto(c.PublicVisibility),
            c.CreatedAtUtc,
            c.UpdatedAtUtc);
    }

    private static DonationChannelVisibility MapVisibility(DonationChannelVisibilityDto? dto) => dto is null
        ? DonationChannelVisibility.Minimal
        : new DonationChannelVisibility(
            dto.ShowChannelType,
            dto.ShowPrimaryBadge,
            dto.ShowBankName,
            dto.ShowAccountType,
            dto.ShowCurrency);

    private static DonationChannelVisibilityDto MapVisibilityDto(DonationChannelVisibility visibility) => new(
        visibility.ShowChannelType,
        visibility.ShowPrimaryBadge,
        visibility.ShowBankName,
        visibility.ShowAccountType,
        visibility.ShowCurrency);

    private static DonationFundDto MapFund(DonationFund f) => new(
        f.Id,
        f.MinistryId,
        f.Slug,
        f.Name,
        f.Description,
        f.ScriptureReference,
        f.SuggestedConcept,
        f.IsActive,
        f.DisplayOrder,
        f.CreatedAtUtc,
        f.UpdatedAtUtc);

    private static DonationFaqDto MapFaq(DonationFaq q) => new(
        q.Id,
        q.MinistryId,
        q.Question,
        q.Answer,
        q.IsActive,
        q.DisplayOrder,
        q.CreatedAtUtc,
        q.UpdatedAtUtc);
}
