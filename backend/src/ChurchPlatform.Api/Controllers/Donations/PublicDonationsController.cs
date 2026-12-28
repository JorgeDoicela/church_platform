using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Donations.DTOs;
using ChurchPlatform.Application.Donations.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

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
        var result = await donationService.GetPublicOverviewAsync(cancellationToken);
        return ToActionResult(result);
    }
}
