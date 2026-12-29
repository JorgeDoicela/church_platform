using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Search.DTOs;
using ChurchPlatform.Application.Search.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;
using Microsoft.AspNetCore.RateLimiting;

namespace ChurchPlatform.Api.Controllers.Search;

[AllowAnonymous]
[Route("api/public/search")]
public sealed class PublicSearchController(
    IPublicSearchService searchService) : ApiControllerBase
{
    [HttpGet]
    [OutputCache(PolicyName = OutputCachePolicies.PublicSearch)]
    [EnableRateLimiting(RateLimitingPolicies.PublicSearch)]
    [ProducesResponseType(typeof(PublicSearchResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Search(
        [FromQuery(Name = "q")] string? query,
        [FromQuery] string? scope = null,
        [FromQuery] int limit = PublicSearchService.DefaultLimit,
        CancellationToken cancellationToken = default)
    {
        var result = await searchService.SearchAsync(query, scope, limit, cancellationToken);
        return ToActionResult(result);
    }

    [HttpGet("suggestions")]
    [OutputCache(PolicyName = OutputCachePolicies.PublicSearch)]
    [EnableRateLimiting(RateLimitingPolicies.PublicSearch)]
    [ProducesResponseType(typeof(PublicSearchSuggestionsResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSuggestions(CancellationToken cancellationToken = default)
    {
        var result = await searchService.GetSuggestionsAsync(cancellationToken);
        return ToActionResult(result);
    }
}
