using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Ministries.DTOs;
using ChurchPlatform.Application.Ministries.Services;
using ChurchPlatform.Domain.Identity;
using ChurchPlatform.Infrastructure.Auth;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

namespace ChurchPlatform.Api.Controllers.Ministries;

[Route("api/ministries/{ministryId:guid}/church-ministries")]
public sealed class ChurchMinistriesController(
    IChurchMinistryService churchMinistryService,
    IOutputCacheStore outputCacheStore) : ApiControllerBase
{
    private const long MaxCoverUploadBytes = 10 * 1024 * 1024;

    [HttpGet]
    [HasPermission(Permissions.Ministries.CatalogRead)]
    [ProducesResponseType(typeof(IReadOnlyList<ChurchMinistryDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> List(
        Guid ministryId,
        [FromQuery] bool? isActive = null,
        [FromQuery] string? search = null,
        CancellationToken cancellationToken = default)
    {
        var result = await churchMinistryService.ListByMinistryAsync(
            ministryId,
            isActive,
            search,
            cancellationToken);
        return ToActionResult(result);
    }

    [HttpGet("{churchMinistryId:guid}")]
    [HasPermission(Permissions.Ministries.CatalogRead)]
    [ProducesResponseType(typeof(ChurchMinistryDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(
        Guid ministryId,
        Guid churchMinistryId,
        CancellationToken cancellationToken = default)
    {
        var result = await churchMinistryService.GetByIdAsync(ministryId, churchMinistryId, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost]
    [HasPermission(Permissions.Ministries.CatalogManage)]
    [ProducesResponseType(typeof(ChurchMinistryDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Create(
        Guid ministryId,
        [FromBody] CreateChurchMinistryRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await churchMinistryService.CreateAsync(ministryId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicMinistries, cancellationToken);
            return CreatedAtAction(
                nameof(GetById),
                new { ministryId, churchMinistryId = result.Value.Id },
                result.Value);
        }

        return HandleFailure(result.Error);
    }

    [HttpPut("{churchMinistryId:guid}")]
    [HasPermission(Permissions.Ministries.CatalogManage)]
    [ProducesResponseType(typeof(ChurchMinistryDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Update(
        Guid ministryId,
        Guid churchMinistryId,
        [FromBody] UpdateChurchMinistryRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await churchMinistryService.UpdateAsync(ministryId, churchMinistryId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicMinistries, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("{churchMinistryId:guid}/activate")]
    [HasPermission(Permissions.Ministries.CatalogManage)]
    [ProducesResponseType(typeof(ChurchMinistryDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Activate(
        Guid ministryId,
        Guid churchMinistryId,
        CancellationToken cancellationToken = default)
    {
        var result = await churchMinistryService.SetActiveAsync(ministryId, churchMinistryId, true, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicMinistries, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("{churchMinistryId:guid}/deactivate")]
    [HasPermission(Permissions.Ministries.CatalogManage)]
    [ProducesResponseType(typeof(ChurchMinistryDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Deactivate(
        Guid ministryId,
        Guid churchMinistryId,
        CancellationToken cancellationToken = default)
    {
        var result = await churchMinistryService.SetActiveAsync(ministryId, churchMinistryId, false, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicMinistries, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPut("reorder")]
    [HasPermission(Permissions.Ministries.CatalogManage)]
    [ProducesResponseType(typeof(IReadOnlyList<ChurchMinistryDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Reorder(
        Guid ministryId,
        [FromBody] ReorderChurchMinistriesRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await churchMinistryService.ReorderAsync(ministryId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicMinistries, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("cover-image")]
    [HasPermission(Permissions.Ministries.CatalogManage)]
    [RequestSizeLimit(MaxCoverUploadBytes)]
    [ProducesResponseType(typeof(UploadedMinistryImageDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UploadCoverImage(
        Guid ministryId,
        IFormFile? file,
        [FromQuery] string? slug = null,
        CancellationToken cancellationToken = default)
    {
        if (file is null || file.Length == 0)
        {
            return HandleFailure(Domain.Common.Error.Validation("Ministries.CoverFileRequired", "Debes seleccionar una imagen de portada válida."));
        }

        if (file.Length > MaxCoverUploadBytes)
        {
            return HandleFailure(Domain.Common.Error.Validation("Ministries.CoverFileTooLarge", "La imagen de portada no puede superar los 10 MB."));
        }

        await using var stream = file.OpenReadStream();
        var result = await churchMinistryService.UploadCoverImageAsync(
            ministryId,
            stream,
            file.FileName,
            slug,
            cancellationToken);

        return ToActionResult(result);
    }

    [HttpDelete("{churchMinistryId:guid}")]
    [HasPermission(Permissions.Ministries.CatalogDelete)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(
        Guid ministryId,
        Guid churchMinistryId,
        CancellationToken cancellationToken = default)
    {
        var result = await churchMinistryService.DeleteAsync(ministryId, churchMinistryId, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicMinistries, cancellationToken);
        }

        return ToActionResult(result);
    }
}
