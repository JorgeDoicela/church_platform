using System.Net;
using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Pastoral.DTOs;
using ChurchPlatform.Application.Pastoral.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;
using Microsoft.AspNetCore.RateLimiting;

namespace ChurchPlatform.Api.Controllers.Pastoral;

[AllowAnonymous]
[Route("api/public/pastoral")]
public sealed class PublicPastoralController(IPastoralCareService pastoralCareService) : ApiControllerBase
{
    [HttpGet]
    [OutputCache(PolicyName = OutputCachePolicies.PublicPastoral)]
    [ProducesResponseType(typeof(PublicPastoralOverviewDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetOverview(CancellationToken cancellationToken = default)
    {
        var result = await pastoralCareService.GetPublicOverviewAsync(cancellationToken);
        return ToActionResult(result);
    }

    [HttpGet("guides/{slug}")]
    [OutputCache(PolicyName = OutputCachePolicies.PublicPastoral)]
    [ProducesResponseType(typeof(PublicCareGuideDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetGuideBySlug(string slug, CancellationToken cancellationToken = default)
    {
        var result = await pastoralCareService.GetPublicGuideBySlugAsync(slug, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost("requests")]
    [EnableRateLimiting(RateLimitingPolicies.PublicPastoralRequests)]
    [ProducesResponseType(typeof(CareRequestSubmittedDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> SubmitRequest(
        [FromBody] SubmitCareRequestDto request,
        CancellationToken cancellationToken = default)
    {
        Response.Headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private";

        var remoteIp = ResolveClientIp();
        var result = await pastoralCareService.SubmitPublicRequestAsync(request, remoteIp, cancellationToken);
        if (result.IsSuccess)
        {
            return StatusCode(StatusCodes.Status201Created, result.Value);
        }

        return HandleFailure(result.Error);
    }

    private string? ResolveClientIp()
    {
        var cfIp = Request.Headers["CF-Connecting-IP"].FirstOrDefault();
        if (!string.IsNullOrWhiteSpace(cfIp) && IPAddress.TryParse(cfIp.Trim(), out var parsedCfIp))
        {
            return parsedCfIp.ToString();
        }

        return HttpContext.Connection.RemoteIpAddress?.ToString();
    }
}
