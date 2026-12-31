using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Pastoral.DTOs;
using ChurchPlatform.Application.Pastoral.Services;
using ChurchPlatform.Domain.Identity;
using ChurchPlatform.Domain.Pastoral;
using ChurchPlatform.Infrastructure.Auth;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

namespace ChurchPlatform.Api.Controllers.Pastoral;

[Route("api/ministries/{ministryId:guid}/pastoral")]
public sealed class PastoralCareController(
    IPastoralCareService pastoralCareService,
    IOutputCacheStore outputCacheStore) : ApiControllerBase
{
    [HttpGet("guides")]
    [HasPermission(Permissions.Pastoral.GuidesRead)]
    [ProducesResponseType(typeof(IReadOnlyList<CareGuideAdminDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> ListGuides(
        Guid ministryId,
        [FromQuery] CareGuideCategory? category = null,
        [FromQuery] CareGuideStatus? status = null,
        [FromQuery] string? search = null,
        CancellationToken cancellationToken = default)
    {
        var result = await pastoralCareService.ListGuidesAsync(ministryId, category, status, search, cancellationToken);
        return ToActionResult(result);
    }

    [HttpGet("guides/{guideId:guid}")]
    [HasPermission(Permissions.Pastoral.GuidesRead)]
    [ProducesResponseType(typeof(CareGuideAdminDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetGuideById(
        Guid ministryId,
        Guid guideId,
        CancellationToken cancellationToken = default)
    {
        var result = await pastoralCareService.GetGuideByIdAsync(ministryId, guideId, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost("guides")]
    [HasPermission(Permissions.Pastoral.GuidesManage)]
    [ProducesResponseType(typeof(CareGuideAdminDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> CreateGuide(
        Guid ministryId,
        [FromBody] CreateCareGuideRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await pastoralCareService.CreateGuideAsync(ministryId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicPastoral, cancellationToken);
            return CreatedAtAction(
                nameof(GetGuideById),
                new { ministryId, guideId = result.Value.Id },
                result.Value);
        }

        return HandleFailure(result.Error);
    }

    [HttpPut("guides/{guideId:guid}")]
    [HasPermission(Permissions.Pastoral.GuidesManage)]
    [ProducesResponseType(typeof(CareGuideAdminDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> UpdateGuide(
        Guid ministryId,
        Guid guideId,
        [FromBody] UpdateCareGuideRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await pastoralCareService.UpdateGuideAsync(ministryId, guideId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicPastoral, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPatch("guides/{guideId:guid}/status")]
    [HasPermission(Permissions.Pastoral.GuidesManage)]
    [ProducesResponseType(typeof(CareGuideAdminDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateGuideStatus(
        Guid ministryId,
        Guid guideId,
        [FromBody] UpdateCareGuideStatusRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await pastoralCareService.SetGuideStatusAsync(ministryId, guideId, request.Status, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicPastoral, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPut("guides/reorder")]
    [HasPermission(Permissions.Pastoral.GuidesManage)]
    [ProducesResponseType(typeof(IReadOnlyList<CareGuideAdminDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> ReorderGuides(
        Guid ministryId,
        [FromBody] ReorderCareGuidesRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await pastoralCareService.ReorderGuidesAsync(ministryId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicPastoral, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpDelete("guides/{guideId:guid}")]
    [HasPermission(Permissions.Pastoral.GuidesDelete)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteGuide(
        Guid ministryId,
        Guid guideId,
        CancellationToken cancellationToken = default)
    {
        var result = await pastoralCareService.DeleteGuideAsync(ministryId, guideId, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicPastoral, cancellationToken);
            return NoContent();
        }

        return HandleFailure(result.Error);
    }

    [HttpGet("requests")]
    [HasPermission(Permissions.Pastoral.RequestsRead)]
    [ProducesResponseType(typeof(IReadOnlyList<CareRequestAdminDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> ListRequests(
        Guid ministryId,
        [FromQuery] CareRequestStatus? status = null,
        [FromQuery] CareRequestType? requestType = null,
        [FromQuery] CareRequestUrgency? urgency = null,
        [FromQuery] string? search = null,
        CancellationToken cancellationToken = default)
    {
        Response.Headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private";
        var result = await pastoralCareService.ListRequestsAsync(
            ministryId,
            status,
            requestType,
            urgency,
            search,
            cancellationToken);
        return ToActionResult(result);
    }

    [HttpGet("requests/{requestId:guid}")]
    [HasPermission(Permissions.Pastoral.RequestsRead)]
    [ProducesResponseType(typeof(CareRequestAdminDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetRequestById(
        Guid ministryId,
        Guid requestId,
        CancellationToken cancellationToken = default)
    {
        Response.Headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private";
        var result = await pastoralCareService.GetRequestByIdAsync(ministryId, requestId, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPatch("requests/{requestId:guid}")]
    [HasPermission(Permissions.Pastoral.RequestsManage)]
    [ProducesResponseType(typeof(CareRequestAdminDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateRequestTracking(
        Guid ministryId,
        Guid requestId,
        [FromBody] UpdateCareRequestTrackingRequest request,
        CancellationToken cancellationToken = default)
    {
        Response.Headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private";
        var result = await pastoralCareService.UpdateRequestTrackingAsync(ministryId, requestId, request, cancellationToken);
        return ToActionResult(result);
    }

    [HttpDelete("requests/{requestId:guid}")]
    [HasPermission(Permissions.Pastoral.RequestsDelete)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteRequest(
        Guid ministryId,
        Guid requestId,
        CancellationToken cancellationToken = default)
    {
        var result = await pastoralCareService.DeleteRequestAsync(ministryId, requestId, cancellationToken);
        if (result.IsSuccess)
        {
            return NoContent();
        }

        return HandleFailure(result.Error);
    }

    [HttpGet("scripture-topics")]
    [HasPermission(Permissions.Pastoral.GuidesRead)]
    [ProducesResponseType(typeof(IReadOnlyList<ScriptureTopicAdminDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> ListScriptureTopics(
        Guid ministryId,
        CancellationToken cancellationToken = default)
    {
        var result = await pastoralCareService.ListScriptureTopicsAsync(cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost("scripture-topics")]
    [HasPermission(Permissions.Pastoral.GuidesManage)]
    [ProducesResponseType(typeof(ScriptureTopicAdminDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> CreateScriptureTopic(
        Guid ministryId,
        [FromBody] SaveScriptureTopicRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await pastoralCareService.CreateScriptureTopicAsync(request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicPastoral, cancellationToken);
            return StatusCode(StatusCodes.Status201Created, result.Value);
        }

        return HandleFailure(result.Error);
    }

    [HttpPut("scripture-topics/{topicId:guid}")]
    [HasPermission(Permissions.Pastoral.GuidesManage)]
    [ProducesResponseType(typeof(ScriptureTopicAdminDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateScriptureTopic(
        Guid ministryId,
        Guid topicId,
        [FromBody] SaveScriptureTopicRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await pastoralCareService.UpdateScriptureTopicAsync(topicId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicPastoral, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpDelete("scripture-topics/{topicId:guid}")]
    [HasPermission(Permissions.Pastoral.GuidesDelete)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteScriptureTopic(
        Guid ministryId,
        Guid topicId,
        CancellationToken cancellationToken = default)
    {
        var result = await pastoralCareService.DeleteScriptureTopicAsync(topicId, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicPastoral, cancellationToken);
            return NoContent();
        }

        return HandleFailure(result.Error);
    }

    [HttpPost("scripture-topics/{topicId:guid}/cards")]
    [HasPermission(Permissions.Pastoral.GuidesManage)]
    [ProducesResponseType(typeof(ScriptureCardAdminDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CreateScriptureCard(
        Guid ministryId,
        Guid topicId,
        [FromBody] SaveScriptureCardRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await pastoralCareService.CreateScriptureCardAsync(topicId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicPastoral, cancellationToken);
            return StatusCode(StatusCodes.Status201Created, result.Value);
        }

        return HandleFailure(result.Error);
    }

    [HttpPut("scripture-topics/{topicId:guid}/cards/{cardId:guid}")]
    [HasPermission(Permissions.Pastoral.GuidesManage)]
    [ProducesResponseType(typeof(ScriptureCardAdminDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateScriptureCard(
        Guid ministryId,
        Guid topicId,
        Guid cardId,
        [FromBody] SaveScriptureCardRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await pastoralCareService.UpdateScriptureCardAsync(topicId, cardId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicPastoral, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpDelete("scripture-topics/{topicId:guid}/cards/{cardId:guid}")]
    [HasPermission(Permissions.Pastoral.GuidesDelete)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteScriptureCard(
        Guid ministryId,
        Guid topicId,
        Guid cardId,
        CancellationToken cancellationToken = default)
    {
        var result = await pastoralCareService.DeleteScriptureCardAsync(topicId, cardId, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicPastoral, cancellationToken);
            return NoContent();
        }

        return HandleFailure(result.Error);
    }

    [HttpGet("videos")]
    [HasPermission(Permissions.Pastoral.GuidesRead)]
    [ProducesResponseType(typeof(IReadOnlyList<CareVideoAdminDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> ListVideos(
        Guid ministryId,
        [FromQuery] CareGuideCategory? category = null,
        [FromQuery] bool? isActive = null,
        [FromQuery] string? search = null,
        CancellationToken cancellationToken = default)
    {
        var result = await pastoralCareService.ListVideosAsync(category, isActive, search, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost("videos/resolve-url")]
    [HasPermission(Permissions.Pastoral.GuidesManage)]
    [ProducesResponseType(typeof(ResolvedCareVideoUrlDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ResolveVideoUrl(
        Guid ministryId,
        [FromBody] ResolveCareVideoUrlRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await pastoralCareService.ResolveVideoUrlAsync(request.Url, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost("videos")]
    [HasPermission(Permissions.Pastoral.GuidesManage)]
    [ProducesResponseType(typeof(CareVideoAdminDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> CreateVideo(
        Guid ministryId,
        [FromBody] SaveCareVideoRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await pastoralCareService.CreateVideoAsync(request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicPastoral, cancellationToken);
            return StatusCode(StatusCodes.Status201Created, result.Value);
        }

        return HandleFailure(result.Error);
    }

    [HttpPut("videos/{videoId:guid}")]
    [HasPermission(Permissions.Pastoral.GuidesManage)]
    [ProducesResponseType(typeof(CareVideoAdminDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateVideo(
        Guid ministryId,
        Guid videoId,
        [FromBody] SaveCareVideoRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await pastoralCareService.UpdateVideoAsync(videoId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicPastoral, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("videos/{videoId:guid}/thumbnail")]
    [HasPermission(Permissions.Pastoral.GuidesManage)]
    [RequestSizeLimit(10 * 1024 * 1024)]
    [ProducesResponseType(typeof(CareVideoAdminDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UploadVideoThumbnail(
        Guid ministryId,
        Guid videoId,
        IFormFile file,
        CancellationToken cancellationToken = default)
    {
        if (file is null || file.Length == 0)
        {
            return BadRequest(new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "CareVideo.EmptyFile",
                Detail = "Debes seleccionar una imagen válida (PNG, JPG o WebP)."
            });
        }

        await using var stream = file.OpenReadStream();
        var result = await pastoralCareService.UploadVideoThumbnailAsync(videoId, stream, file.FileName, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicPastoral, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpDelete("videos/{videoId:guid}")]
    [HasPermission(Permissions.Pastoral.GuidesDelete)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteVideo(
        Guid ministryId,
        Guid videoId,
        CancellationToken cancellationToken = default)
    {
        var result = await pastoralCareService.DeleteVideoAsync(videoId, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicPastoral, cancellationToken);
            return NoContent();
        }

        return HandleFailure(result.Error);
    }
}
