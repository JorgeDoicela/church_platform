using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Events.DTOs;
using ChurchPlatform.Application.Events.Services;
using ChurchPlatform.Domain.Events;
using ChurchPlatform.Domain.Identity;
using ChurchPlatform.Infrastructure.Auth;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

namespace ChurchPlatform.Api.Controllers.Events;

[Route("api/ministries/{ministryId:guid}/events")]
public sealed class EventsController(
    IChurchEventService eventService,
    IOutputCacheStore outputCacheStore) : ApiControllerBase
{
    private const long MaxCoverUploadBytes = 10 * 1024 * 1024;

    [HttpGet]
    [HasPermission(Permissions.Events.CatalogRead)]
    [ProducesResponseType(typeof(IReadOnlyList<ChurchEventDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> List(
        Guid ministryId,
        [FromQuery] EventStatus? status = null,
        [FromQuery] bool? upcomingOnly = null,
        [FromQuery] string? search = null,
        CancellationToken cancellationToken = default)
    {
        var result = await eventService.ListByMinistryAsync(
            ministryId,
            status,
            upcomingOnly,
            search,
            cancellationToken);
        return ToActionResult(result);
    }

    [HttpGet("{eventId:guid}")]
    [HasPermission(Permissions.Events.CatalogRead)]
    [ProducesResponseType(typeof(ChurchEventDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(
        Guid ministryId,
        Guid eventId,
        CancellationToken cancellationToken = default)
    {
        var result = await eventService.GetByIdAsync(ministryId, eventId, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost]
    [HasPermission(Permissions.Events.CatalogManage)]
    [ProducesResponseType(typeof(ChurchEventDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Create(
        Guid ministryId,
        [FromBody] CreateChurchEventRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await eventService.CreateAsync(ministryId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicEvents, cancellationToken);
            return CreatedAtAction(nameof(GetById), new { ministryId, eventId = result.Value.Id }, result.Value);
        }

        return HandleFailure(result.Error);
    }

    [HttpPut("{eventId:guid}")]
    [HasPermission(Permissions.Events.CatalogManage)]
    [ProducesResponseType(typeof(ChurchEventDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Update(
        Guid ministryId,
        Guid eventId,
        [FromBody] UpdateChurchEventRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await eventService.UpdateAsync(ministryId, eventId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicEvents, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("{eventId:guid}/publish")]
    [HasPermission(Permissions.Events.CatalogManage)]
    [ProducesResponseType(typeof(ChurchEventDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Publish(
        Guid ministryId,
        Guid eventId,
        CancellationToken cancellationToken = default)
    {
        var result = await eventService.SetStatusAsync(ministryId, eventId, EventStatus.Published, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicEvents, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("{eventId:guid}/unpublish")]
    [HasPermission(Permissions.Events.CatalogManage)]
    [ProducesResponseType(typeof(ChurchEventDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Unpublish(
        Guid ministryId,
        Guid eventId,
        CancellationToken cancellationToken = default)
    {
        var result = await eventService.SetStatusAsync(ministryId, eventId, EventStatus.Draft, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicEvents, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("{eventId:guid}/cancel")]
    [HasPermission(Permissions.Events.CatalogManage)]
    [ProducesResponseType(typeof(ChurchEventDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Cancel(
        Guid ministryId,
        Guid eventId,
        CancellationToken cancellationToken = default)
    {
        var result = await eventService.SetStatusAsync(ministryId, eventId, EventStatus.Cancelled, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicEvents, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPut("reorder")]
    [HasPermission(Permissions.Events.CatalogManage)]
    [ProducesResponseType(typeof(IReadOnlyList<ChurchEventDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Reorder(
        Guid ministryId,
        [FromBody] ReorderChurchEventsRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await eventService.ReorderAsync(ministryId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicEvents, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("cover-image")]
    [HasPermission(Permissions.Events.CatalogManage)]
    [RequestSizeLimit(MaxCoverUploadBytes)]
    [ProducesResponseType(typeof(UploadedEventImageDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UploadCoverImage(
        Guid ministryId,
        IFormFile? file,
        [FromQuery] string? slug = null,
        CancellationToken cancellationToken = default)
    {
        if (file is null || file.Length == 0)
        {
            return HandleFailure(Domain.Common.Error.Validation("Events.CoverFileRequired", "Debes seleccionar una imagen de portada válida."));
        }

        if (file.Length > MaxCoverUploadBytes)
        {
            return HandleFailure(Domain.Common.Error.Validation("Events.CoverFileTooLarge", "La imagen de portada no puede superar los 10 MB."));
        }

        await using var stream = file.OpenReadStream();
        var result = await eventService.UploadCoverImageAsync(
            ministryId,
            stream,
            file.FileName,
            slug,
            cancellationToken);

        return ToActionResult(result);
    }

    [HttpDelete("{eventId:guid}")]
    [HasPermission(Permissions.Events.CatalogDelete)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(
        Guid ministryId,
        Guid eventId,
        CancellationToken cancellationToken = default)
    {
        var result = await eventService.DeleteAsync(ministryId, eventId, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicEvents, cancellationToken);
        }

        return ToActionResult(result);
    }
}
