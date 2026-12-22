using System;
using System.Net;
using System.Security.Claims;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Api.Models.DTOs;
using Api.Models.Requests;
using Api.Services.Interfaces;
using Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace Api.Controllers.V1
{
    [ApiVersion("1.0")]
    [Route("api/v{version:apiVersion}/[controller]")]
    [ApiController]
    public class FortunesController : ControllerBase
    {
        private readonly IFortuneService _fortuneService;

        private readonly ReadingQuota _quota;

        public FortunesController(IFortuneService fortuneService, ReadingQuota quota)
        {
            _fortuneService = fortuneService;
            _quota = quota;
        }

        [HttpPost("ask")]
        [Authorize]
        public async Task<ActionResult<FortuneDto>> AskFortune(
            [FromBody] CreateFortuneRequest request
        )
        {
            try
            {
                if (request == null)
                    return BadRequest("Request cannot be null");

                if (!request.IsValid())
                    return BadRequest(
                        "Request must include either a question or theme ID, and 1-3 cards"
                    );

                var userEmail = User.Claims.FirstOrDefault(c => c.Type == ClaimTypes.Email)?.Value;

                if (string.IsNullOrEmpty(userEmail))
                {
                    return Unauthorized(
                        new { message = "User must be logged in to get a fortune reading" }
                    );
                }
                else
                {
                    request.UserEmail = userEmail;
                }

                if (_quota.Check(HttpContext, request.Question) is { } rejected)
                    return StatusCode(rejected);
                var fortune = await _fortuneService.GenerateFortuneAsync(request, HttpContext.RequestAborted);
                return Ok(fortune);
            }
            catch (Exception)
            {
                return StatusCode(500, "Unable to generate a reading");
            }
        }

        [HttpPost("stream")]
        [Authorize]
        public async Task StreamFortuneAsync(
            [FromBody] CreateFortuneRequest request,
            CancellationToken cancellationToken
        )
        {
            if (!ModelState.IsValid)
            {
                Response.StatusCode = (int)HttpStatusCode.BadRequest;
                await Response.WriteAsync("Invalid request data", cancellationToken);
                return;
            }

            if (request == null)
            {
                Response.StatusCode = 400;
                await Response.WriteAsync("Request cannot be null", cancellationToken);

                return;
            }

            if (!request.IsValid())
            {
                Response.StatusCode = 400;
                await Response.WriteAsync(
                    "Request must include either a question or theme ID, and 1-3 cards",
                    cancellationToken
                );
                return;
            }

            var userEmail = User.Claims.FirstOrDefault(c => c.Type == ClaimTypes.Email)?.Value;

            if (string.IsNullOrEmpty(userEmail))
            {
                Response.StatusCode = 401;
                await Response.WriteAsync(
                    "User must be logged in to get a fortune reading",
                    cancellationToken
                );
                return;
            }
            else
            {
                request.UserEmail = userEmail;
            }

            if (_quota.Check(HttpContext, request.Question) is { } rejected)
            {
                Response.StatusCode = rejected;
                return;
            }

            Response.ContentType = "text/event-stream";
            Response.Headers["Cache-Control"] = "no-cache, no-transform";
            Response.Headers["X-Accel-Buffering"] = "no"; // Disable buffering for Nginx

            await Response.StartAsync(cancellationToken);
            try
            {
                // Create a StreamWriter that doesn't close the underlying stream when disposed
                using var writer = new StreamWriter(Response.Body, new UTF8Encoding(false), leaveOpen: true)
                {
                    AutoFlush = true,
                };

                await foreach (
                    var chunk in _fortuneService
                        .GenerateFortuneStreamAsync(request, cancellationToken)
                        .WithCancellation(cancellationToken)
                )
                {
                    if (cancellationToken.IsCancellationRequested)
                    {
                        break;
                    }

                    // Format as SSE with proper async methods
                    var payload = System.Text.Json.JsonSerializer.Serialize(new { content = chunk });
                    await writer.WriteAsync($"data: {payload}\n\n");
                }
                await writer.WriteAsync("data: {\"type\":\"complete\"}\n\n");
            }
            catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
            {
                // Just exit when canceled
                return;
            }
            catch (Exception ex)
            {
                HttpContext.RequestServices
                    .GetRequiredService<ILogger<FortunesController>>()
                    .LogWarning(ex, "Fortune stream interrupted");
                // Handle error asynchronously
                // Create a new writer for error handling to avoid "Cannot write to a closed TextWriter"
                using var errorWriter = new StreamWriter(
                    Response.Body,
                    new UTF8Encoding(false),
                    leaveOpen: true
                )
                {
                    AutoFlush = true,
                };
                await errorWriter.WriteAsync("data: {\"type\":\"error\"}\n\n");
                await errorWriter.FlushAsync();
            }
        }
    }
}
