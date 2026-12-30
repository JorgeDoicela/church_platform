using System.Net;
using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Donations.DTOs;
using ChurchPlatform.Application.Donations.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;
using Microsoft.AspNetCore.RateLimiting;

namespace ChurchPlatform.Api.Controllers.Donations;

[AllowAnonymous]
[Route("api/public/donations")]
public sealed class PublicDonationsController(IDonationService donationService) : ApiControllerBase
{
    [HttpGet]
    [OutputCache(PolicyName = OutputCachePolicies.PublicDonations)]
    [ProducesResponseType(typeof(PublicDonationsOverviewDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetOverview(CancellationToken cancellationToken = default)
    {
        Response.Headers["X-Robots-Tag"] = "noindex, nofollow";
        var result = await donationService.GetPublicOverviewAsync(cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost("channels/reveal")]
    [EnableRateLimiting(RateLimitingPolicies.PublicDonationsReveal)]
    [ProducesResponseType(typeof(RevealedDonationChannelsDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> RevealChannels(
        [FromBody] RevealDonationChannelsRequest? request,
        CancellationToken cancellationToken = default)
    {
        ApplySensitiveNoCacheHeaders();

        var remoteIp = ResolveClientIp();
        var result = await donationService.RevealPublicChannelsAsync(
            request?.TurnstileToken,
            remoteIp,
            cancellationToken);

        return ToActionResult(result);
    }

    [HttpGet("channels/{channelId:guid}/qr")]
    [EnableRateLimiting(RateLimitingPolicies.PublicDonationsQr)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetSignedQr(
        Guid channelId,
        [FromQuery] long exp,
        [FromQuery] string sig,
        CancellationToken cancellationToken = default)
    {
        Response.Headers["X-Robots-Tag"] = "noindex, nofollow";
        Response.Headers["Cache-Control"] = "private, max-age=300, must-revalidate";

        var result = await donationService.ResolvePublicQrFilePathAsync(channelId, exp, sig, cancellationToken);
        if (result.IsFailure)
        {
            return HandleFailure(result.Error);
        }

        return PhysicalFile(result.Value, "image/webp", enableRangeProcessing: false);
    }

    private void ApplySensitiveNoCacheHeaders()
    {
        Response.Headers["X-Robots-Tag"] = "noindex, nofollow";
        Response.Headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private";
        Response.Headers["Pragma"] = "no-cache";
        Response.Headers["Expires"] = "0";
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
