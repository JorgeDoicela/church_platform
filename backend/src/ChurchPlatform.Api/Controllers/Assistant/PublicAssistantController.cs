using System.Net;
using System.Text.Json;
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
    private static readonly JsonSerializerOptions SseJsonOptions = new(JsonSerializerDefaults.Web);

    [HttpPost("chat")]
    [EnableRateLimiting(RateLimitingPolicies.PublicAssistant)]
    public async Task<IActionResult> Chat(
        [FromBody] SendAssistantMessageRequest request,
        CancellationToken cancellationToken)
    {
        var fingerprint = ResolveFingerprint();
        var result = await assistantService.SendMessageAsync(request, fingerprint, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost("chat/stream")]
    [EnableRateLimiting(RateLimitingPolicies.PublicAssistant)]
    public async Task<IActionResult> ChatStream(
        [FromBody] SendAssistantMessageRequest request,
        CancellationToken cancellationToken)
    {
        var fingerprint = ResolveFingerprint();
        var prepared = await assistantService.PrepareStreamAsync(request, fingerprint, cancellationToken);
        if (prepared.IsFailure)
        {
            return HandleFailure(prepared.Error);
        }

        Response.StatusCode = StatusCodes.Status200OK;
        Response.Headers.ContentType = "text/event-stream; charset=utf-8";
        Response.Headers.CacheControl = "no-cache";
        Response.Headers["X-Accel-Buffering"] = "no";
        await Response.Body.FlushAsync(cancellationToken);

        await foreach (var evt in prepared.Value.WithCancellation(cancellationToken))
        {
            if (evt.DeltaText is not null)
            {
                await WriteSseEventAsync("delta", new { text = evt.DeltaText }, cancellationToken);
            }
            else if (evt.Completed is not null)
            {
                await WriteSseEventAsync("done", new
                {
                    conversationId = evt.Completed.ConversationId,
                    respondedAtUtc = evt.Completed.RespondedAtUtc,
                    remainingMessages = evt.Completed.RemainingMessages
                }, cancellationToken);
            }
            else if (evt.Error is not null)
            {
                await WriteSseEventAsync("error", new
                {
                    code = evt.Error.Code,
                    detail = evt.Error.Description
                }, cancellationToken);
            }
        }

        return new EmptyResult();
    }

    private string ResolveFingerprint()
    {
        var cfIp = HttpContext.Request.Headers["CF-Connecting-IP"].FirstOrDefault();
        var clientIp = !string.IsNullOrWhiteSpace(cfIp) && IPAddress.TryParse(cfIp.Trim(), out var parsedCfIp)
            ? parsedCfIp.ToString()
            : HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        var userAgent = HttpContext.Request.Headers.UserAgent.ToString();
        return $"{clientIp}|{userAgent}";
    }

    private async Task WriteSseEventAsync(string eventName, object payload, CancellationToken cancellationToken)
    {
        var json = JsonSerializer.Serialize(payload, SseJsonOptions);
        await Response.WriteAsync($"event: {eventName}\ndata: {json}\n\n", cancellationToken);
        await Response.Body.FlushAsync(cancellationToken);
    }
}
