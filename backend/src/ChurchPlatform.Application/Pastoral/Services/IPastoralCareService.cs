using ChurchPlatform.Application.Pastoral.DTOs;
using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Pastoral;

namespace ChurchPlatform.Application.Pastoral.Services;

public interface IPastoralCareService
{
    Task<Result<PublicPastoralOverviewDto>> GetPublicOverviewAsync(CancellationToken cancellationToken = default);
    Task<Result<PublicCareGuideDetailDto>> GetPublicGuideBySlugAsync(string slug, CancellationToken cancellationToken = default);
    Task<Result<CareRequestSubmittedDto>> SubmitPublicRequestAsync(
        SubmitCareRequestDto request,
        string? remoteIp,
        CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<CareGuideAdminDto>>> ListGuidesAsync(
        Guid ministryId,
        CareGuideCategory? category = null,
        CareGuideStatus? status = null,
        string? search = null,
        CancellationToken cancellationToken = default);

    Task<Result<CareGuideAdminDto>> GetGuideByIdAsync(
        Guid ministryId,
        Guid guideId,
        CancellationToken cancellationToken = default);

    Task<Result<CareGuideAdminDto>> CreateGuideAsync(
        Guid ministryId,
        CreateCareGuideRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<CareGuideAdminDto>> UpdateGuideAsync(
        Guid ministryId,
        Guid guideId,
        UpdateCareGuideRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<CareGuideAdminDto>> SetGuideStatusAsync(
        Guid ministryId,
        Guid guideId,
        CareGuideStatus status,
        CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<CareGuideAdminDto>>> ReorderGuidesAsync(
        Guid ministryId,
        ReorderCareGuidesRequest request,
        CancellationToken cancellationToken = default);

    Task<Result> DeleteGuideAsync(
        Guid ministryId,
        Guid guideId,
        CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<CareRequestAdminDto>>> ListRequestsAsync(
        Guid ministryId,
        CareRequestStatus? status = null,
        CareRequestType? requestType = null,
        CareRequestUrgency? urgency = null,
        string? search = null,
        CancellationToken cancellationToken = default);

    Task<Result<CareRequestAdminDto>> GetRequestByIdAsync(
        Guid ministryId,
        Guid requestId,
        CancellationToken cancellationToken = default);

    Task<Result<CareRequestAdminDto>> UpdateRequestTrackingAsync(
        Guid ministryId,
        Guid requestId,
        UpdateCareRequestTrackingRequest request,
        CancellationToken cancellationToken = default);

    Task<Result> DeleteRequestAsync(
        Guid ministryId,
        Guid requestId,
        CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<ScriptureTopicAdminDto>>> ListScriptureTopicsAsync(
        CancellationToken cancellationToken = default);

    Task<Result<ScriptureTopicAdminDto>> CreateScriptureTopicAsync(
        SaveScriptureTopicRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<ScriptureTopicAdminDto>> UpdateScriptureTopicAsync(
        Guid topicId,
        SaveScriptureTopicRequest request,
        CancellationToken cancellationToken = default);

    Task<Result> DeleteScriptureTopicAsync(
        Guid topicId,
        CancellationToken cancellationToken = default);

    Task<Result<ScriptureCardAdminDto>> CreateScriptureCardAsync(
        Guid topicId,
        SaveScriptureCardRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<ScriptureCardAdminDto>> UpdateScriptureCardAsync(
        Guid topicId,
        Guid cardId,
        SaveScriptureCardRequest request,
        CancellationToken cancellationToken = default);

    Task<Result> DeleteScriptureCardAsync(
        Guid topicId,
        Guid cardId,
        CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<CareVideoAdminDto>>> ListVideosAsync(
        CareGuideCategory? category = null,
        bool? isActive = null,
        string? search = null,
        CancellationToken cancellationToken = default);

    Task<Result<ResolvedCareVideoUrlDto>> ResolveVideoUrlAsync(
        string url,
        CancellationToken cancellationToken = default);

    Task<Result<CareVideoAdminDto>> CreateVideoAsync(
        SaveCareVideoRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<CareVideoAdminDto>> UpdateVideoAsync(
        Guid videoId,
        SaveCareVideoRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<CareVideoAdminDto>> UploadVideoThumbnailAsync(
        Guid videoId,
        Stream fileStream,
        string fileName,
        CancellationToken cancellationToken = default);

    Task<Result> DeleteVideoAsync(
        Guid videoId,
        CancellationToken cancellationToken = default);
}
