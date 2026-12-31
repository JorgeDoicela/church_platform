using System.Text.Json;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Application.Pastoral.DTOs;
using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Pastoral;
using Microsoft.Extensions.Logging;

namespace ChurchPlatform.Application.Pastoral.Services;

public sealed class PastoralCareService(
    ICareGuideRepository guideRepository,
    ICareRequestRepository requestRepository,
    IScriptureTopicRepository scriptureTopicRepository,
    ICareVideoRepository videoRepository,
    ICareVideoMetadataProvider videoMetadataProvider,
    IPublicImageStorageService imageStorageService,
    IMinistryRepository ministryRepository,
    ISermonRepository sermonRepository,
    ITurnstileVerifier turnstileVerifier,
    IEmailSender emailSender,
    IDateTimeProvider dateTimeProvider,
    IUnitOfWork unitOfWork,
    ILogger<PastoralCareService> logger) : IPastoralCareService
{
    public const string PastoralMinistryCode = "pastoral";
    public const string TurnstileActionName = "pastoral_care_request";

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true
    };

    public async Task<Result<PublicPastoralOverviewDto>> GetPublicOverviewAsync(
        CancellationToken cancellationToken = default)
    {
        var guides = await guideRepository.ListPublishedPublicAsync(cancellationToken);
        var topics = await scriptureTopicRepository.ListActivePublicWithCardsAsync(cancellationToken);
        var videos = await videoRepository.ListActivePublicAsync(cancellationToken);

        return Result.Success(
            new PublicPastoralOverviewDto(
                guides.Select(MapPublicSummary).ToArray(),
                topics.Where(t => t.Cards.Count > 0).Select(MapPublicTopic).ToArray(),
                videos.Select(MapPublicVideo).ToArray(),
                turnstileVerifier.IsEnabled,
                turnstileVerifier.SiteKey));
    }

    public async Task<Result<PublicCareGuideDetailDto>> GetPublicGuideBySlugAsync(
        string slug,
        CancellationToken cancellationToken = default)
    {
        var normalizedSlug = CareGuide.NormalizeSlug(slug);
        if (string.IsNullOrWhiteSpace(normalizedSlug))
        {
            return Result.Failure<PublicCareGuideDetailDto>(
                Error.NotFound("CareGuide.NotFound", "La guía de ayuda solicitada no existe."));
        }

        var guide = await guideRepository.GetPublishedBySlugAsync(normalizedSlug, cancellationToken);
        if (guide is null)
        {
            return Result.Failure<PublicCareGuideDetailDto>(
                Error.NotFound("CareGuide.NotFound", "La guía de ayuda solicitada no fue encontrada."));
        }

        var relatedIds = DeserializeGuidList(guide.RelatedSermonIdsJson);
        IReadOnlyList<RelatedSermonSummaryDto> relatedSermons = [];
        if (relatedIds.Count > 0)
        {
            var sermons = await sermonRepository.ListPublishedByIdsAsync(relatedIds, cancellationToken);
            var lookup = sermons.ToDictionary(s => s.Id);
            relatedSermons = relatedIds
                .Where(lookup.ContainsKey)
                .Select(id =>
                {
                    var s = lookup[id];
                    return new RelatedSermonSummaryDto(
                        s.Id,
                        s.Slug,
                        s.Title,
                        s.SpeakerName,
                        s.PreachedOn,
                        s.ScriptureReference);
                })
                .ToArray();
        }

        var relatedVideos = await videoRepository.ListActiveByGuideAsync(guide.Slug, guide.Category, cancellationToken);

        return Result.Success(
            new PublicCareGuideDetailDto(
                guide.Id,
                guide.Slug,
                guide.Title,
                guide.Subtitle,
                guide.Category,
                guide.Summary,
                guide.ContentMarkdown,
                DeserializeScriptures(guide.AnchorScripturesJson),
                guide.GuidedPrayer,
                relatedSermons,
                relatedVideos.Select(MapPublicVideo).ToArray(),
                guide.IsFeatured,
                guide.IsCrisisTopic,
                guide.UpdatedAtUtc));
    }

    public async Task<Result<CareRequestSubmittedDto>> SubmitPublicRequestAsync(
        SubmitCareRequestDto request,
        string? remoteIp,
        CancellationToken cancellationToken = default)
    {
        if (turnstileVerifier.IsEnabled)
        {
            var verification = await turnstileVerifier.VerifyAsync(
                request.TurnstileToken ?? string.Empty,
                remoteIp,
                TurnstileActionName,
                cancellationToken);

            if (!verification.IsValid)
            {
                return Result.Failure<CareRequestSubmittedDto>(
                    Error.Validation(
                        "Pastoral.TurnstileInvalid",
                        "No pudimos verificar la validación de seguridad. Por favor inténtalo de nuevo."));
            }
        }

        var ministry = await ministryRepository.GetByCodeAsync(PastoralMinistryCode, cancellationToken);
        if (ministry is null)
        {
            logger.LogError("Pastoral ministry '{Code}' is not seeded in identity.ministries.", PastoralMinistryCode);
            return Result.Failure<CareRequestSubmittedDto>(
                Error.Conflict("Pastoral.MinistryNotConfigured", "El servicio de cuidado pastoral no está disponible temporalmente."));
        }

        CareRequest entity;
        try
        {
            entity = CareRequest.Create(
                ministry.Id,
                request.RequestType,
                request.TopicSlug,
                request.RequesterName,
                request.IsAnonymous,
                request.PreferredContactMethod,
                request.ContactValue,
                request.Message,
                request.UrgencyLevel);
        }
        catch (DomainException ex)
        {
            return Result.Failure<CareRequestSubmittedDto>(Error.Validation(ex.Code, ex.Message));
        }

        await requestRepository.AddAsync(entity, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        await TrySendDiscreetNotificationAsync(entity, cancellationToken);

        var confirmation = entity.RequestType switch
        {
            CareRequestType.SalvationDecision =>
                "Nos alegra profundamente tu decisión. Nuestro equipo pastoral revisará tu mensaje con total confidencialidad para acompañarte en tus primeros pasos en Cristo.",
            CareRequestType.UrgentSupport =>
                "Recibimos tu solicitud con prioridad pastoral. No estás solo; nuestro equipo pastoral revisará tu mensaje con confidencialidad. Si estás en una emergencia médica inmediata, llama al ECU 911 o al 171 opción 6.",
            CareRequestType.PastoralCounseling =>
                "Recibimos tu solicitud de acompañamiento pastoral. La trataremos con absoluta confidencialidad y nos pondremos en contacto según tu preferencia.",
            _ =>
                "Recibimos tu petición de oración. Estaremos orando por ti con respeto y confidencialidad."
        };

        return Result.Success(
            new CareRequestSubmittedDto(entity.Id, confirmation));
    }

    public async Task<Result<IReadOnlyList<CareGuideAdminDto>>> ListGuidesAsync(
        Guid ministryId,
        CareGuideCategory? category = null,
        CareGuideStatus? status = null,
        string? search = null,
        CancellationToken cancellationToken = default)
    {
        var canonicalMinistryId = await ResolveCanonicalPastoralMinistryIdAsync(ministryId, cancellationToken);
        var guides = await guideRepository.ListByMinistryAsync(canonicalMinistryId, category, status, search, cancellationToken);
        return Result.Success<IReadOnlyList<CareGuideAdminDto>>(
            guides.Select(MapAdminGuide).ToArray());
    }

    public async Task<Result<CareGuideAdminDto>> GetGuideByIdAsync(
        Guid ministryId,
        Guid guideId,
        CancellationToken cancellationToken = default)
    {
        var canonicalMinistryId = await ResolveCanonicalPastoralMinistryIdAsync(ministryId, cancellationToken);
        var guide = await guideRepository.GetByIdAsync(guideId, cancellationToken);
        if (guide is null || guide.MinistryId != canonicalMinistryId)
        {
            return Result.Failure<CareGuideAdminDto>(
                Error.NotFound("CareGuide.NotFound", "La guía de ayuda no fue encontrada."));
        }

        return Result.Success(MapAdminGuide(guide));
    }

    public async Task<Result<CareGuideAdminDto>> CreateGuideAsync(
        Guid ministryId,
        CreateCareGuideRequest request,
        CancellationToken cancellationToken = default)
    {
        var canonicalMinistryId = await ResolveCanonicalPastoralMinistryIdAsync(ministryId, cancellationToken);
        var slugCandidate = CareGuide.NormalizeSlug(string.IsNullOrWhiteSpace(request.Slug) ? request.Title : request.Slug);
        if (string.IsNullOrWhiteSpace(slugCandidate))
        {
            return Result.Failure<CareGuideAdminDto>(
                Error.Validation("CareGuide.InvalidSlug", "El slug generado no es válido."));
        }

        if (await guideRepository.ExistsSlugAsync(slugCandidate, null, cancellationToken))
        {
            return Result.Failure<CareGuideAdminDto>(
                Error.Conflict("CareGuide.DuplicateSlug", $"Ya existe una guía con el identificador URL '{slugCandidate}'."));
        }

        var displayOrder = request.DisplayOrder ?? await guideRepository.GetNextDisplayOrderAsync(canonicalMinistryId, cancellationToken);
        var scripturesJson = SerializeScriptures(request.AnchorScriptures);
        var sermonIdsJson = SerializeGuidList(request.RelatedSermonIds);

        CareGuide guide;
        try
        {
            guide = CareGuide.Create(
                canonicalMinistryId,
                slugCandidate,
                request.Title,
                request.Subtitle,
                request.Category,
                request.Summary,
                request.ContentMarkdown,
                scripturesJson,
                request.GuidedPrayer,
                sermonIdsJson,
                request.IsFeatured,
                request.IsCrisisTopic,
                request.Status,
                displayOrder);
        }
        catch (DomainException ex)
        {
            return Result.Failure<CareGuideAdminDto>(Error.Validation(ex.Code, ex.Message));
        }

        await guideRepository.AddAsync(guide, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result.Success(MapAdminGuide(guide));
    }

    public async Task<Result<CareGuideAdminDto>> UpdateGuideAsync(
        Guid ministryId,
        Guid guideId,
        UpdateCareGuideRequest request,
        CancellationToken cancellationToken = default)
    {
        var canonicalMinistryId = await ResolveCanonicalPastoralMinistryIdAsync(ministryId, cancellationToken);
        var guide = await guideRepository.GetByIdAsync(guideId, cancellationToken);
        if (guide is null || guide.MinistryId != canonicalMinistryId)
        {
            return Result.Failure<CareGuideAdminDto>(
                Error.NotFound("CareGuide.NotFound", "La guía de ayuda no fue encontrada."));
        }

        var slugCandidate = CareGuide.NormalizeSlug(string.IsNullOrWhiteSpace(request.Slug) ? request.Title : request.Slug);
        if (string.IsNullOrWhiteSpace(slugCandidate))
        {
            return Result.Failure<CareGuideAdminDto>(
                Error.Validation("CareGuide.InvalidSlug", "El slug generado no es válido."));
        }

        if (await guideRepository.ExistsSlugAsync(slugCandidate, guide.Id, cancellationToken))
        {
            return Result.Failure<CareGuideAdminDto>(
                Error.Conflict("CareGuide.DuplicateSlug", $"Ya existe otra guía con el identificador URL '{slugCandidate}'."));
        }

        try
        {
            guide.Update(
                slugCandidate,
                request.Title,
                request.Subtitle,
                request.Category,
                request.Summary,
                request.ContentMarkdown,
                SerializeScriptures(request.AnchorScriptures),
                request.GuidedPrayer,
                SerializeGuidList(request.RelatedSermonIds),
                request.IsFeatured,
                request.IsCrisisTopic,
                request.Status,
                request.DisplayOrder);
        }
        catch (DomainException ex)
        {
            return Result.Failure<CareGuideAdminDto>(Error.Validation(ex.Code, ex.Message));
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success(MapAdminGuide(guide));
    }

    public async Task<Result<CareGuideAdminDto>> SetGuideStatusAsync(
        Guid ministryId,
        Guid guideId,
        CareGuideStatus status,
        CancellationToken cancellationToken = default)
    {
        var canonicalMinistryId = await ResolveCanonicalPastoralMinistryIdAsync(ministryId, cancellationToken);
        var guide = await guideRepository.GetByIdAsync(guideId, cancellationToken);
        if (guide is null || guide.MinistryId != canonicalMinistryId)
        {
            return Result.Failure<CareGuideAdminDto>(
                Error.NotFound("CareGuide.NotFound", "La guía de ayuda no fue encontrada."));
        }

        guide.SetStatus(status);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success(MapAdminGuide(guide));
    }

    public async Task<Result<IReadOnlyList<CareGuideAdminDto>>> ReorderGuidesAsync(
        Guid ministryId,
        ReorderCareGuidesRequest request,
        CancellationToken cancellationToken = default)
    {
        var canonicalMinistryId = await ResolveCanonicalPastoralMinistryIdAsync(ministryId, cancellationToken);
        var guides = await guideRepository.ListByMinistryAsync(canonicalMinistryId, null, null, null, cancellationToken);
        var byId = guides.ToDictionary(g => g.Id);

        var order = 0;
        foreach (var id in request.OrderedIds.Distinct())
        {
            if (byId.TryGetValue(id, out var guide))
            {
                guide.SetDisplayOrder(order++);
            }
        }

        foreach (var remaining in guides.Where(g => !request.OrderedIds.Contains(g.Id)).OrderBy(g => g.DisplayOrder))
        {
            remaining.SetDisplayOrder(order++);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success<IReadOnlyList<CareGuideAdminDto>>(
            guides.OrderBy(g => g.DisplayOrder).Select(MapAdminGuide).ToArray());
    }

    public async Task<Result> DeleteGuideAsync(
        Guid ministryId,
        Guid guideId,
        CancellationToken cancellationToken = default)
    {
        var canonicalMinistryId = await ResolveCanonicalPastoralMinistryIdAsync(ministryId, cancellationToken);
        var guide = await guideRepository.GetByIdAsync(guideId, cancellationToken);
        if (guide is null || guide.MinistryId != canonicalMinistryId)
        {
            return Result.Failure(Error.NotFound("CareGuide.NotFound", "La guía de ayuda no fue encontrada."));
        }

        guideRepository.Remove(guide);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result<IReadOnlyList<CareRequestAdminDto>>> ListRequestsAsync(
        Guid ministryId,
        CareRequestStatus? status = null,
        CareRequestType? requestType = null,
        CareRequestUrgency? urgency = null,
        string? search = null,
        CancellationToken cancellationToken = default)
    {
        var requests = await requestRepository.ListByMinistryAsync(ministryId, status, requestType, urgency, search, cancellationToken);
        return Result.Success<IReadOnlyList<CareRequestAdminDto>>(
            requests.Select(MapAdminRequest).ToArray());
    }

    public async Task<Result<CareRequestAdminDto>> GetRequestByIdAsync(
        Guid ministryId,
        Guid requestId,
        CancellationToken cancellationToken = default)
    {
        var entity = await requestRepository.GetByIdAsync(requestId, cancellationToken);
        if (entity is null || entity.MinistryId != ministryId)
        {
            return Result.Failure<CareRequestAdminDto>(
                Error.NotFound("CareRequest.NotFound", "La solicitud de cuidado pastoral no fue encontrada."));
        }

        return Result.Success(MapAdminRequest(entity));
    }

    public async Task<Result<CareRequestAdminDto>> UpdateRequestTrackingAsync(
        Guid ministryId,
        Guid requestId,
        UpdateCareRequestTrackingRequest request,
        CancellationToken cancellationToken = default)
    {
        var entity = await requestRepository.GetByIdAsync(requestId, cancellationToken);
        if (entity is null || entity.MinistryId != ministryId)
        {
            return Result.Failure<CareRequestAdminDto>(
                Error.NotFound("CareRequest.NotFound", "La solicitud de cuidado pastoral no fue encontrada."));
        }

        try
        {
            entity.UpdateTracking(
                request.Status,
                request.AssignedUserId,
                request.InternalNotes,
                dateTimeProvider.UtcNow);
        }
        catch (DomainException ex)
        {
            return Result.Failure<CareRequestAdminDto>(Error.Validation(ex.Code, ex.Message));
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success(MapAdminRequest(entity));
    }

    public async Task<Result> DeleteRequestAsync(
        Guid ministryId,
        Guid requestId,
        CancellationToken cancellationToken = default)
    {
        var entity = await requestRepository.GetByIdAsync(requestId, cancellationToken);
        if (entity is null || entity.MinistryId != ministryId)
        {
            return Result.Failure(Error.NotFound("CareRequest.NotFound", "La solicitud de cuidado pastoral no fue encontrada."));
        }

        requestRepository.Remove(entity);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result<IReadOnlyList<ScriptureTopicAdminDto>>> ListScriptureTopicsAsync(
        CancellationToken cancellationToken = default)
    {
        var topics = await scriptureTopicRepository.ListAllAdminWithCardsAsync(cancellationToken);
        return Result.Success<IReadOnlyList<ScriptureTopicAdminDto>>(
            topics.Select(MapAdminTopic).ToArray());
    }

    public async Task<Result<ScriptureTopicAdminDto>> CreateScriptureTopicAsync(
        SaveScriptureTopicRequest request,
        CancellationToken cancellationToken = default)
    {
        var ministry = await ministryRepository.GetByCodeAsync(PastoralMinistryCode, cancellationToken);
        if (ministry is null)
        {
            return Result.Failure<ScriptureTopicAdminDto>(
                Error.Conflict("Pastoral.MinistryNotConfigured", "El ministerio pastoral no está configurado."));
        }

        var slugCandidate = CareGuide.NormalizeSlug(string.IsNullOrWhiteSpace(request.Slug) ? request.Label : request.Slug);
        if (await scriptureTopicRepository.ExistsSlugAsync(slugCandidate, null, cancellationToken))
        {
            return Result.Failure<ScriptureTopicAdminDto>(
                Error.Conflict("ScriptureTopic.DuplicateSlug", $"Ya existe un tema de versículos con el identificador '{slugCandidate}'."));
        }

        var displayOrder = request.DisplayOrder ?? await scriptureTopicRepository.GetNextTopicDisplayOrderAsync(cancellationToken);
        ScriptureTopic topic;
        try
        {
            topic = ScriptureTopic.Create(
                ministry.Id,
                slugCandidate,
                request.Label,
                request.Intro,
                request.RelatedGuideSlug,
                request.IsActive,
                displayOrder);
        }
        catch (DomainException ex)
        {
            return Result.Failure<ScriptureTopicAdminDto>(Error.Validation(ex.Code, ex.Message));
        }

        await scriptureTopicRepository.AddTopicAsync(topic, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success(MapAdminTopic(topic));
    }

    public async Task<Result<ScriptureTopicAdminDto>> UpdateScriptureTopicAsync(
        Guid topicId,
        SaveScriptureTopicRequest request,
        CancellationToken cancellationToken = default)
    {
        var topic = await scriptureTopicRepository.GetByIdWithCardsAsync(topicId, cancellationToken);
        if (topic is null)
        {
            return Result.Failure<ScriptureTopicAdminDto>(
                Error.NotFound("ScriptureTopic.NotFound", "El tema de versículos no fue encontrado."));
        }

        var slugCandidate = CareGuide.NormalizeSlug(string.IsNullOrWhiteSpace(request.Slug) ? request.Label : request.Slug);
        if (await scriptureTopicRepository.ExistsSlugAsync(slugCandidate, topic.Id, cancellationToken))
        {
            return Result.Failure<ScriptureTopicAdminDto>(
                Error.Conflict("ScriptureTopic.DuplicateSlug", $"Ya existe otro tema con el identificador '{slugCandidate}'."));
        }

        try
        {
            topic.Update(
                slugCandidate,
                request.Label,
                request.Intro,
                request.RelatedGuideSlug,
                request.IsActive,
                request.DisplayOrder ?? topic.DisplayOrder);
        }
        catch (DomainException ex)
        {
            return Result.Failure<ScriptureTopicAdminDto>(Error.Validation(ex.Code, ex.Message));
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success(MapAdminTopic(topic));
    }

    public async Task<Result> DeleteScriptureTopicAsync(
        Guid topicId,
        CancellationToken cancellationToken = default)
    {
        var topic = await scriptureTopicRepository.GetByIdWithCardsAsync(topicId, cancellationToken);
        if (topic is null)
        {
            return Result.Failure(Error.NotFound("ScriptureTopic.NotFound", "El tema de versículos no fue encontrado."));
        }

        scriptureTopicRepository.RemoveTopic(topic);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result<ScriptureCardAdminDto>> CreateScriptureCardAsync(
        Guid topicId,
        SaveScriptureCardRequest request,
        CancellationToken cancellationToken = default)
    {
        var topic = await scriptureTopicRepository.GetByIdWithCardsAsync(topicId, cancellationToken);
        if (topic is null)
        {
            return Result.Failure<ScriptureCardAdminDto>(
                Error.NotFound("ScriptureTopic.NotFound", "El tema de versículos no fue encontrado."));
        }

        var displayOrder = request.DisplayOrder ?? await scriptureTopicRepository.GetNextCardDisplayOrderAsync(topicId, cancellationToken);
        ScriptureCard card;
        try
        {
            card = ScriptureCard.Create(
                topicId,
                request.Reference,
                request.VerseText,
                request.Reflection,
                request.Prayer,
                request.IsActive,
                displayOrder);
        }
        catch (DomainException ex)
        {
            return Result.Failure<ScriptureCardAdminDto>(Error.Validation(ex.Code, ex.Message));
        }

        await scriptureTopicRepository.AddCardAsync(card, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success(MapAdminCard(card));
    }

    public async Task<Result<ScriptureCardAdminDto>> UpdateScriptureCardAsync(
        Guid topicId,
        Guid cardId,
        SaveScriptureCardRequest request,
        CancellationToken cancellationToken = default)
    {
        var card = await scriptureTopicRepository.GetCardByIdAsync(cardId, cancellationToken);
        if (card is null || card.TopicId != topicId)
        {
            return Result.Failure<ScriptureCardAdminDto>(
                Error.NotFound("ScriptureCard.NotFound", "La tarjeta de versículo no fue encontrada."));
        }

        try
        {
            card.Update(
                request.Reference,
                request.VerseText,
                request.Reflection,
                request.Prayer,
                request.IsActive,
                request.DisplayOrder ?? card.DisplayOrder);
        }
        catch (DomainException ex)
        {
            return Result.Failure<ScriptureCardAdminDto>(Error.Validation(ex.Code, ex.Message));
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success(MapAdminCard(card));
    }

    public async Task<Result> DeleteScriptureCardAsync(
        Guid topicId,
        Guid cardId,
        CancellationToken cancellationToken = default)
    {
        var card = await scriptureTopicRepository.GetCardByIdAsync(cardId, cancellationToken);
        if (card is null || card.TopicId != topicId)
        {
            return Result.Failure(Error.NotFound("ScriptureCard.NotFound", "La tarjeta de versículo no fue encontrada."));
        }

        scriptureTopicRepository.RemoveCard(card);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result<IReadOnlyList<CareVideoAdminDto>>> ListVideosAsync(
        CareGuideCategory? category = null,
        bool? isActive = null,
        string? search = null,
        CancellationToken cancellationToken = default)
    {
        var videos = await videoRepository.ListAllAdminAsync(category, isActive, search, cancellationToken);
        return Result.Success<IReadOnlyList<CareVideoAdminDto>>(
            videos.Select(MapAdminVideo).ToArray());
    }

    public async Task<Result<ResolvedCareVideoUrlDto>> ResolveVideoUrlAsync(
        string url,
        CancellationToken cancellationToken = default)
    {
        try
        {
            var resolved = await videoMetadataProvider.ResolveAsync(url, cancellationToken);
            return Result.Success(
                new ResolvedCareVideoUrlDto(
                    resolved.Platform,
                    resolved.NormalizedUrl,
                    resolved.EmbedUrl,
                    resolved.ExternalVideoId,
                    resolved.SuggestedTitle,
                    resolved.SuggestedAuthor,
                    resolved.SuggestedThumbnailUrl,
                    resolved.SupportsEmbed,
                    resolved.IsVertical));
        }
        catch (DomainException ex)
        {
            return Result.Failure<ResolvedCareVideoUrlDto>(Error.Validation(ex.Code, ex.Message));
        }
    }

    public async Task<Result<CareVideoAdminDto>> CreateVideoAsync(
        SaveCareVideoRequest request,
        CancellationToken cancellationToken = default)
    {
        var ministry = await ministryRepository.GetByCodeAsync(PastoralMinistryCode, cancellationToken);
        if (ministry is null)
        {
            return Result.Failure<CareVideoAdminDto>(
                Error.Conflict("Pastoral.MinistryNotConfigured", "El ministerio pastoral no está configurado."));
        }

        var displayOrder = request.DisplayOrder ?? await videoRepository.GetNextDisplayOrderAsync(cancellationToken);
        CareVideo video;
        try
        {
            video = CareVideo.Create(
                ministry.Id,
                request.Title,
                request.Description,
                request.Category,
                request.RelatedGuideSlug,
                request.VideoUrl,
                request.IsVerticalOverride,
                request.ThumbnailUrl,
                request.SpeakerName,
                request.DurationLabel,
                request.IsFeatured,
                request.IsActive,
                displayOrder);
        }
        catch (DomainException ex)
        {
            return Result.Failure<CareVideoAdminDto>(Error.Validation(ex.Code, ex.Message));
        }

        await videoRepository.AddAsync(video, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success(MapAdminVideo(video));
    }

    public async Task<Result<CareVideoAdminDto>> UpdateVideoAsync(
        Guid videoId,
        SaveCareVideoRequest request,
        CancellationToken cancellationToken = default)
    {
        var video = await videoRepository.GetByIdAsync(videoId, cancellationToken);
        if (video is null)
        {
            return Result.Failure<CareVideoAdminDto>(
                Error.NotFound("CareVideo.NotFound", "El video devocional no fue encontrado."));
        }

        try
        {
            video.Update(
                request.Title,
                request.Description,
                request.Category,
                request.RelatedGuideSlug,
                request.VideoUrl,
                request.IsVerticalOverride,
                request.ThumbnailUrl,
                request.SpeakerName,
                request.DurationLabel,
                request.IsFeatured,
                request.IsActive,
                request.DisplayOrder ?? video.DisplayOrder);
        }
        catch (DomainException ex)
        {
            return Result.Failure<CareVideoAdminDto>(Error.Validation(ex.Code, ex.Message));
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success(MapAdminVideo(video));
    }

    public async Task<Result<CareVideoAdminDto>> UploadVideoThumbnailAsync(
        Guid videoId,
        Stream fileStream,
        string fileName,
        CancellationToken cancellationToken = default)
    {
        var video = await videoRepository.GetByIdAsync(videoId, cancellationToken);
        if (video is null)
        {
            return Result.Failure<CareVideoAdminDto>(
                Error.NotFound("CareVideo.NotFound", "El video devocional no fue encontrado."));
        }

        var slugHint = CareGuide.NormalizeSlug(video.Title);
        var stored = await imageStorageService.SaveAsWebpAsync(
            fileStream,
            fileName,
            "pastoral",
            string.IsNullOrWhiteSpace(slugHint) ? video.Id.ToString("N") : slugHint,
            cancellationToken);

        if (stored.IsFailure)
        {
            return Result.Failure<CareVideoAdminDto>(stored.Error);
        }

        video.SetThumbnailUrl(stored.Value.RelativeUrl);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success(MapAdminVideo(video));
    }

    public async Task<Result> DeleteVideoAsync(
        Guid videoId,
        CancellationToken cancellationToken = default)
    {
        var video = await videoRepository.GetByIdAsync(videoId, cancellationToken);
        if (video is null)
        {
            return Result.Failure(Error.NotFound("CareVideo.NotFound", "El video devocional no fue encontrado."));
        }

        videoRepository.Remove(video);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    private async Task<Guid> ResolveCanonicalPastoralMinistryIdAsync(Guid fallbackMinistryId, CancellationToken cancellationToken)
    {
        var pastoral = await ministryRepository.GetByCodeAsync(PastoralMinistryCode, cancellationToken);
        return pastoral?.Id ?? fallbackMinistryId;
    }

    private async Task TrySendDiscreetNotificationAsync(CareRequest entity, CancellationToken cancellationToken)
    {
        try
        {
            var typeLabel = entity.RequestType switch
            {
                CareRequestType.SalvationDecision => "Decisión de fe / Cómo ser salvo",
                CareRequestType.PastoralCounseling => "Solicitud de consejería pastoral",
                CareRequestType.UrgentSupport => "Apoyo urgente en momento difícil",
                _ => "Petición de oración"
            };

            var urgencyLabel = entity.UrgencyLevel == CareRequestUrgency.High ? "Prioritaria" : "Normal";

            await emailSender.SendPastoralCareNotificationAsync(
                new PastoralCareNotificationEmailMessage(
                    typeLabel,
                    urgencyLabel,
                    entity.TopicSlug,
                    entity.IsAnonymous,
                    entity.CreatedAtUtc),
                cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(
                ex,
                "Pastoral care request {RequestId} was saved but the discreet email notification failed.",
                entity.Id);
        }
    }

    private static PublicCareGuideSummaryDto MapPublicSummary(CareGuide guide) =>
        new(
            guide.Id,
            guide.Slug,
            guide.Title,
            guide.Subtitle,
            guide.Category,
            guide.Summary,
            guide.IsFeatured,
            guide.IsCrisisTopic,
            guide.DisplayOrder);

    private static PublicScriptureTopicDto MapPublicTopic(ScriptureTopic topic) =>
        new(
            topic.Id,
            topic.Slug,
            topic.Label,
            topic.Intro,
            topic.RelatedGuideSlug,
            topic.DisplayOrder,
            topic.Cards
                .Where(c => c.IsActive)
                .OrderBy(c => c.DisplayOrder)
                .Select(c => new PublicScriptureCardDto(c.Id, c.Reference, c.VerseText, c.Reflection, c.Prayer, c.DisplayOrder))
                .ToArray());

    private static PublicCareVideoDto MapPublicVideo(CareVideo video) =>
        new(
            video.Id,
            video.Title,
            video.Description,
            video.Category,
            video.RelatedGuideSlug,
            video.Platform,
            video.NormalizedUrl,
            video.EmbedUrl,
            video.SupportsEmbed,
            video.IsVertical,
            video.ThumbnailUrl,
            video.SpeakerName,
            video.DurationLabel,
            video.IsFeatured,
            video.DisplayOrder);

    private static ScriptureTopicAdminDto MapAdminTopic(ScriptureTopic topic) =>
        new(
            topic.Id,
            topic.MinistryId,
            topic.Slug,
            topic.Label,
            topic.Intro,
            topic.RelatedGuideSlug,
            topic.IsActive,
            topic.DisplayOrder,
            topic.Cards.OrderBy(c => c.DisplayOrder).Select(MapAdminCard).ToArray(),
            topic.CreatedAtUtc,
            topic.UpdatedAtUtc);

    private static ScriptureCardAdminDto MapAdminCard(ScriptureCard card) =>
        new(
            card.Id,
            card.TopicId,
            card.Reference,
            card.VerseText,
            card.Reflection,
            card.Prayer,
            card.IsActive,
            card.DisplayOrder,
            card.CreatedAtUtc,
            card.UpdatedAtUtc);

    private static CareVideoAdminDto MapAdminVideo(CareVideo video) =>
        new(
            video.Id,
            video.MinistryId,
            video.Title,
            video.Description,
            video.Category,
            video.RelatedGuideSlug,
            video.Platform,
            video.OriginalUrl,
            video.NormalizedUrl,
            video.EmbedUrl,
            video.ExternalVideoId,
            video.SupportsEmbed,
            video.IsVertical,
            video.ThumbnailUrl,
            video.SpeakerName,
            video.DurationLabel,
            video.IsFeatured,
            video.IsActive,
            video.DisplayOrder,
            video.CreatedAtUtc,
            video.UpdatedAtUtc);

    private static CareGuideAdminDto MapAdminGuide(CareGuide guide) =>
        new(
            guide.Id,
            guide.MinistryId,
            guide.Slug,
            guide.Title,
            guide.Subtitle,
            guide.Category,
            guide.Summary,
            guide.ContentMarkdown,
            DeserializeScriptures(guide.AnchorScripturesJson),
            guide.GuidedPrayer,
            DeserializeGuidList(guide.RelatedSermonIdsJson),
            guide.IsFeatured,
            guide.IsCrisisTopic,
            guide.Status,
            guide.DisplayOrder,
            guide.CreatedAtUtc,
            guide.UpdatedAtUtc);

    private static CareRequestAdminDto MapAdminRequest(CareRequest entity) =>
        new(
            entity.Id,
            entity.MinistryId,
            entity.RequestType,
            entity.TopicSlug,
            entity.RequesterName,
            entity.IsAnonymous,
            entity.PreferredContactMethod,
            entity.ContactValue,
            entity.Message,
            entity.UrgencyLevel,
            entity.Status,
            entity.AssignedUserId,
            entity.InternalNotes,
            entity.ReviewedAtUtc,
            entity.CreatedAtUtc,
            entity.UpdatedAtUtc);

    private static string SerializeScriptures(IReadOnlyList<AnchorScriptureDto>? scriptures)
    {
        if (scriptures is null || scriptures.Count == 0)
        {
            return "[]";
        }

        var cleaned = scriptures
            .Where(s => !string.IsNullOrWhiteSpace(s.Reference) && !string.IsNullOrWhiteSpace(s.Text))
            .Select(s => new AnchorScriptureDto(s.Reference.Trim(), s.Text.Trim()))
            .Take(8)
            .ToArray();

        return JsonSerializer.Serialize(cleaned, JsonOptions);
    }

    private static IReadOnlyList<AnchorScriptureDto> DeserializeScriptures(string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
        {
            return [];
        }

        try
        {
            return JsonSerializer.Deserialize<List<AnchorScriptureDto>>(json, JsonOptions) ?? [];
        }
        catch (JsonException)
        {
            return [];
        }
    }

    private static string SerializeGuidList(IReadOnlyList<Guid>? ids)
    {
        if (ids is null || ids.Count == 0)
        {
            return "[]";
        }

        var cleaned = ids.Where(id => id != Guid.Empty).Distinct().Take(6).ToArray();
        return JsonSerializer.Serialize(cleaned, JsonOptions);
    }

    private static IReadOnlyList<Guid> DeserializeGuidList(string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
        {
            return [];
        }

        try
        {
            return JsonSerializer.Deserialize<List<Guid>>(json, JsonOptions) ?? [];
        }
        catch (JsonException)
        {
            return [];
        }
    }
}
