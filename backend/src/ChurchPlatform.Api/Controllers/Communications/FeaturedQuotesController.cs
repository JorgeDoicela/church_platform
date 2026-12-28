using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Communications.DTOs;
using ChurchPlatform.Application.Communications.Services;
using ChurchPlatform.Domain.Identity;
using ChurchPlatform.Infrastructure.Auth;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

namespace ChurchPlatform.Api.Controllers.Communications;

[Route("api/ministries/{ministryId:guid}/featured-quotes")]
public sealed class FeaturedQuotesController(
    IFeaturedQuoteService quoteService,
    IOutputCacheStore outputCacheStore) : ApiControllerBase
{
    [HttpGet]
    [HasPermission(Permissions.Communications.ProjectsRead)]
    [ProducesResponseType(typeof(IReadOnlyList<FeaturedQuoteDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> List(Guid ministryId, CancellationToken cancellationToken = default)
    {
        var result = await quoteService.ListByMinistryAsync(ministryId, cancellationToken);
        return ToActionResult(result);
    }

    [HttpGet("{quoteId:guid}")]
    [HasPermission(Permissions.Communications.ProjectsRead)]
    [ProducesResponseType(typeof(FeaturedQuoteDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(
        Guid ministryId,
        Guid quoteId,
        CancellationToken cancellationToken = default)
    {
        var result = await quoteService.GetByIdAsync(ministryId, quoteId, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost]
    [HasPermission(Permissions.Communications.ProjectsManage)]
    [ProducesResponseType(typeof(FeaturedQuoteDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Create(
        Guid ministryId,
        [FromBody] CreateFeaturedQuoteRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await quoteService.CreateAsync(ministryId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicFeaturedQuote, cancellationToken);
            return CreatedAtAction(nameof(GetById), new { ministryId, quoteId = result.Value.Id }, result.Value);
        }

        return HandleFailure(result.Error);
    }

    [HttpPut("{quoteId:guid}")]
    [HasPermission(Permissions.Communications.ProjectsManage)]
    [ProducesResponseType(typeof(FeaturedQuoteDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Update(
        Guid ministryId,
        Guid quoteId,
        [FromBody] UpdateFeaturedQuoteRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await quoteService.UpdateAsync(ministryId, quoteId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicFeaturedQuote, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("{quoteId:guid}/activate")]
    [HasPermission(Permissions.Communications.ProjectsManage)]
    [ProducesResponseType(typeof(FeaturedQuoteDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Activate(
        Guid ministryId,
        Guid quoteId,
        CancellationToken cancellationToken = default)
    {
        var result = await quoteService.ActivateAsync(ministryId, quoteId, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicFeaturedQuote, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpDelete("{quoteId:guid}")]
    [HasPermission(Permissions.Communications.ProjectsManage)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(
        Guid ministryId,
        Guid quoteId,
        CancellationToken cancellationToken = default)
    {
        var result = await quoteService.DeleteAsync(ministryId, quoteId, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicFeaturedQuote, cancellationToken);
        }

        return ToActionResult(result);
    }
}
