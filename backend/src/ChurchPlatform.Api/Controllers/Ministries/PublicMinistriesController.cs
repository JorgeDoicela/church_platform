using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Ministries.DTOs;
using ChurchPlatform.Application.Ministries.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

namespace ChurchPlatform.Api.Controllers.Ministries;

[AllowAnonymous]
[Route("api/public/ministries")]
public sealed class PublicMinistriesController(IChurchMinistryService churchMinistryService) : ApiControllerBase
{
    [HttpGet]
    [OutputCache(PolicyName = OutputCachePolicies.PublicMinistries)]
    [ProducesResponseType(typeof(IReadOnlyList<PublicChurchMinistryDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> List(CancellationToken cancellationToken = default)
    {
        var result = await churchMinistryService.ListPublicActiveAsync(cancellationToken);
        return ToActionResult(result);
    }
}
