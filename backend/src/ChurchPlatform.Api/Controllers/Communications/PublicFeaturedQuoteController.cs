using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Communications.DTOs;
using ChurchPlatform.Application.Communications.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

namespace ChurchPlatform.Api.Controllers.Communications;

[AllowAnonymous]
[Route("api/public/featured-quote")]
public sealed class PublicFeaturedQuoteController(IFeaturedQuoteService quoteService) : ApiControllerBase
{
    [HttpGet]
    [OutputCache(PolicyName = OutputCachePolicies.PublicFeaturedQuote)]
    [ProducesResponseType(typeof(PublicFeaturedQuoteDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> GetActive(CancellationToken cancellationToken = default)
    {
        var result = await quoteService.GetActivePublicAsync(cancellationToken);
        if (!result.IsSuccess)
        {
            return HandleFailure(result.Error);
        }

        return result.Value is null ? NoContent() : Ok(result.Value);
    }
}
