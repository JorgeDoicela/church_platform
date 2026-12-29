using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Events.DTOs;
using ChurchPlatform.Application.Events.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

namespace ChurchPlatform.Api.Controllers.Events;

[AllowAnonymous]
[Route("api/public/events")]
public sealed class PublicEventsController(IChurchEventService eventService) : ApiControllerBase
{
    [HttpGet]
    [OutputCache(PolicyName = OutputCachePolicies.PublicEvents)]
    [ProducesResponseType(typeof(IReadOnlyList<PublicChurchEventDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> List(
        [FromQuery] int limit = 6,
        CancellationToken cancellationToken = default)
    {
        var result = await eventService.ListPublicUpcomingAsync(limit, cancellationToken);
        return ToActionResult(result);
    }
}
