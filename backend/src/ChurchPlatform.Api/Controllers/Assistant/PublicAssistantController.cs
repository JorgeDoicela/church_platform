using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Assistant.DTOs;
using ChurchPlatform.Application.Assistant.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace ChurchPlatform.Api.Controllers.Assistant;

[Route("api/public/assistant")]
[AllowAnonymous]
public sealed class PublicAssistantController(IAssistantService assistantService) : ApiControllerBase
{
    [HttpPost("chat")]
    [EnableRateLimiting(RateLimitingPolicies.PublicAssistant)]
    public async Task<IActionResult> Chat(
        [FromBody] SendAssistantMessageRequest request,
        CancellationToken cancellationToken)
    {
        var clientIp = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        var userAgent = HttpContext.Request.Headers.UserAgent.ToString();
        var fingerprint = $"{clientIp}|{userAgent}";

        var result = await assistantService.SendMessageAsync(request, fingerprint, cancellationToken);
        return ToActionResult(result);
    }
}
