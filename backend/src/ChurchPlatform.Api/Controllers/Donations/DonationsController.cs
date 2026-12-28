using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Donations.DTOs;
using ChurchPlatform.Application.Donations.Services;
using ChurchPlatform.Domain.Identity;
using ChurchPlatform.Infrastructure.Auth;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

namespace ChurchPlatform.Api.Controllers.Donations;

[Route("api/ministries/{ministryId:guid}/donations")]
public sealed class DonationsController(
    IDonationService donationService,
    IOutputCacheStore outputCacheStore) : ApiControllerBase
{
    private const long MaxQrUploadBytes = 5 * 1024 * 1024;

    // --- Channels ---

    [HttpGet("channels")]
    [HasPermission(Permissions.Donations.CatalogRead)]
    [ProducesResponseType(typeof(IReadOnlyList<DonationChannelDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> ListChannels(
        Guid ministryId,
        [FromQuery] bool? isActive = null,
        CancellationToken cancellationToken = default)
    {
        var result = await donationService.ListChannelsAsync(ministryId, isActive, cancellationToken);
        return ToActionResult(result);
    }

    [HttpGet("channels/{channelId:guid}")]
    [HasPermission(Permissions.Donations.CatalogRead)]
    [ProducesResponseType(typeof(DonationChannelDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetChannelById(
        Guid ministryId,
        Guid channelId,
        CancellationToken cancellationToken = default)
    {
        var result = await donationService.GetChannelByIdAsync(ministryId, channelId, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost("channels")]
    [HasPermission(Permissions.Donations.CatalogManage)]
    [ProducesResponseType(typeof(DonationChannelDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> CreateChannel(
        Guid ministryId,
        [FromBody] UpsertDonationChannelRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await donationService.CreateChannelAsync(ministryId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicDonations, cancellationToken);
            return CreatedAtAction(nameof(GetChannelById), new { ministryId, channelId = result.Value.Id }, result.Value);
        }

        return HandleFailure(result.Error);
    }

    [HttpPut("channels/{channelId:guid}")]
    [HasPermission(Permissions.Donations.CatalogManage)]
    [ProducesResponseType(typeof(DonationChannelDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> UpdateChannel(
        Guid ministryId,
        Guid channelId,
        [FromBody] UpsertDonationChannelRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await donationService.UpdateChannelAsync(ministryId, channelId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicDonations, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("channels/{channelId:guid}/activate")]
    [HasPermission(Permissions.Donations.CatalogManage)]
    [ProducesResponseType(typeof(DonationChannelDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> ActivateChannel(
        Guid ministryId,
        Guid channelId,
        CancellationToken cancellationToken = default)
    {
        var result = await donationService.SetChannelActiveAsync(ministryId, channelId, true, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicDonations, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("channels/{channelId:guid}/deactivate")]
    [HasPermission(Permissions.Donations.CatalogManage)]
    [ProducesResponseType(typeof(DonationChannelDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> DeactivateChannel(
        Guid ministryId,
        Guid channelId,
        CancellationToken cancellationToken = default)
    {
        var result = await donationService.SetChannelActiveAsync(ministryId, channelId, false, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicDonations, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPut("channels/reorder")]
    [HasPermission(Permissions.Donations.CatalogManage)]
    [ProducesResponseType(typeof(IReadOnlyList<DonationChannelDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> ReorderChannels(
        Guid ministryId,
        [FromBody] ReorderDonationsRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await donationService.ReorderChannelsAsync(ministryId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicDonations, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpDelete("channels/{channelId:guid}")]
    [HasPermission(Permissions.Donations.CatalogDelete)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteChannel(
        Guid ministryId,
        Guid channelId,
        CancellationToken cancellationToken = default)
    {
        var result = await donationService.DeleteChannelAsync(ministryId, channelId, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicDonations, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("channels/qr-image")]
    [HasPermission(Permissions.Donations.CatalogManage)]
    [RequestSizeLimit(MaxQrUploadBytes)]
    [ProducesResponseType(typeof(UploadedQrImageDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UploadQrImage(
        Guid ministryId,
        IFormFile? file,
        [FromQuery] string? slug = null,
        CancellationToken cancellationToken = default)
    {
        if (file is null || file.Length == 0)
        {
            return HandleFailure(Domain.Common.Error.Validation("Donations.QrFileRequired", "Debes seleccionar una imagen QR válida."));
        }

        if (file.Length > MaxQrUploadBytes)
        {
            return HandleFailure(Domain.Common.Error.Validation("Donations.QrFileTooLarge", "La imagen QR no puede superar los 5 MB."));
        }

        await using var stream = file.OpenReadStream();
        var result = await donationService.UploadQrImageAsync(
            ministryId,
            stream,
            file.FileName,
            slug,
            cancellationToken);

        return ToActionResult(result);
    }

    // --- Funds ---

    [HttpGet("funds")]
    [HasPermission(Permissions.Donations.CatalogRead)]
    [ProducesResponseType(typeof(IReadOnlyList<DonationFundDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> ListFunds(
        Guid ministryId,
        [FromQuery] bool? isActive = null,
        CancellationToken cancellationToken = default)
    {
        var result = await donationService.ListFundsAsync(ministryId, isActive, cancellationToken);
        return ToActionResult(result);
    }

    [HttpGet("funds/{fundId:guid}")]
    [HasPermission(Permissions.Donations.CatalogRead)]
    [ProducesResponseType(typeof(DonationFundDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetFundById(
        Guid ministryId,
        Guid fundId,
        CancellationToken cancellationToken = default)
    {
        var result = await donationService.GetFundByIdAsync(ministryId, fundId, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost("funds")]
    [HasPermission(Permissions.Donations.CatalogManage)]
    [ProducesResponseType(typeof(DonationFundDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateFund(
        Guid ministryId,
        [FromBody] UpsertDonationFundRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await donationService.CreateFundAsync(ministryId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicDonations, cancellationToken);
            return CreatedAtAction(nameof(GetFundById), new { ministryId, fundId = result.Value.Id }, result.Value);
        }

        return HandleFailure(result.Error);
    }

    [HttpPut("funds/{fundId:guid}")]
    [HasPermission(Permissions.Donations.CatalogManage)]
    [ProducesResponseType(typeof(DonationFundDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateFund(
        Guid ministryId,
        Guid fundId,
        [FromBody] UpsertDonationFundRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await donationService.UpdateFundAsync(ministryId, fundId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicDonations, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("funds/{fundId:guid}/activate")]
    [HasPermission(Permissions.Donations.CatalogManage)]
    [ProducesResponseType(typeof(DonationFundDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> ActivateFund(
        Guid ministryId,
        Guid fundId,
        CancellationToken cancellationToken = default)
    {
        var result = await donationService.SetFundActiveAsync(ministryId, fundId, true, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicDonations, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("funds/{fundId:guid}/deactivate")]
    [HasPermission(Permissions.Donations.CatalogManage)]
    [ProducesResponseType(typeof(DonationFundDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> DeactivateFund(
        Guid ministryId,
        Guid fundId,
        CancellationToken cancellationToken = default)
    {
        var result = await donationService.SetFundActiveAsync(ministryId, fundId, false, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicDonations, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPut("funds/reorder")]
    [HasPermission(Permissions.Donations.CatalogManage)]
    [ProducesResponseType(typeof(IReadOnlyList<DonationFundDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> ReorderFunds(
        Guid ministryId,
        [FromBody] ReorderDonationsRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await donationService.ReorderFundsAsync(ministryId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicDonations, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpDelete("funds/{fundId:guid}")]
    [HasPermission(Permissions.Donations.CatalogDelete)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteFund(
        Guid ministryId,
        Guid fundId,
        CancellationToken cancellationToken = default)
    {
        var result = await donationService.DeleteFundAsync(ministryId, fundId, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicDonations, cancellationToken);
        }

        return ToActionResult(result);
    }

    // --- FAQs ---

    [HttpGet("faqs")]
    [HasPermission(Permissions.Donations.CatalogRead)]
    [ProducesResponseType(typeof(IReadOnlyList<DonationFaqDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> ListFaqs(
        Guid ministryId,
        [FromQuery] bool? isActive = null,
        CancellationToken cancellationToken = default)
    {
        var result = await donationService.ListFaqsAsync(ministryId, isActive, cancellationToken);
        return ToActionResult(result);
    }

    [HttpGet("faqs/{faqId:guid}")]
    [HasPermission(Permissions.Donations.CatalogRead)]
    [ProducesResponseType(typeof(DonationFaqDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetFaqById(
        Guid ministryId,
        Guid faqId,
        CancellationToken cancellationToken = default)
    {
        var result = await donationService.GetFaqByIdAsync(ministryId, faqId, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost("faqs")]
    [HasPermission(Permissions.Donations.CatalogManage)]
    [ProducesResponseType(typeof(DonationFaqDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateFaq(
        Guid ministryId,
        [FromBody] UpsertDonationFaqRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await donationService.CreateFaqAsync(ministryId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicDonations, cancellationToken);
            return CreatedAtAction(nameof(GetFaqById), new { ministryId, faqId = result.Value.Id }, result.Value);
        }

        return HandleFailure(result.Error);
    }

    [HttpPut("faqs/{faqId:guid}")]
    [HasPermission(Permissions.Donations.CatalogManage)]
    [ProducesResponseType(typeof(DonationFaqDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateFaq(
        Guid ministryId,
        Guid faqId,
        [FromBody] UpsertDonationFaqRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await donationService.UpdateFaqAsync(ministryId, faqId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicDonations, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("faqs/{faqId:guid}/activate")]
    [HasPermission(Permissions.Donations.CatalogManage)]
    [ProducesResponseType(typeof(DonationFaqDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> ActivateFaq(
        Guid ministryId,
        Guid faqId,
        CancellationToken cancellationToken = default)
    {
        var result = await donationService.SetFaqActiveAsync(ministryId, faqId, true, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicDonations, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("faqs/{faqId:guid}/deactivate")]
    [HasPermission(Permissions.Donations.CatalogManage)]
    [ProducesResponseType(typeof(DonationFaqDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> DeactivateFaq(
        Guid ministryId,
        Guid faqId,
        CancellationToken cancellationToken = default)
    {
        var result = await donationService.SetFaqActiveAsync(ministryId, faqId, false, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicDonations, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPut("faqs/reorder")]
    [HasPermission(Permissions.Donations.CatalogManage)]
    [ProducesResponseType(typeof(IReadOnlyList<DonationFaqDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> ReorderFaqs(
        Guid ministryId,
        [FromBody] ReorderDonationsRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await donationService.ReorderFaqsAsync(ministryId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicDonations, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpDelete("faqs/{faqId:guid}")]
    [HasPermission(Permissions.Donations.CatalogDelete)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteFaq(
        Guid ministryId,
        Guid faqId,
        CancellationToken cancellationToken = default)
    {
        var result = await donationService.DeleteFaqAsync(ministryId, faqId, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicDonations, cancellationToken);
        }

        return ToActionResult(result);
    }
}
