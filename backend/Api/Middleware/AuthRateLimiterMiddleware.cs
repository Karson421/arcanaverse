using System.Text.Json;
using Microsoft.AspNetCore.Http;

namespace Api.Middleware
{
    /// <summary>
    /// Simple per-IP fixed-window limiter for the two sign-in endpoints.
    /// It bounds guest account creation without touching the rest of the API.
    /// </summary>
    public class AuthRateLimiterMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly int _limit;
        private readonly TimeSpan _window;
        private readonly Func<DateTime> _utcNow;
        private readonly object _gate = new();
        private readonly Dictionary<string, Window> _windows = new();

        private sealed class Window
        {
            public DateTime Start;
            public int Count;
        }

        public AuthRateLimiterMiddleware(RequestDelegate next, IConfiguration configuration)
            : this(
                next,
                Math.Max(1, configuration.GetValue("AuthRateLimit:RequestsPerMinute", 20)),
                TimeSpan.FromMinutes(1),
                () => DateTime.UtcNow
            )
        {
        }

        public AuthRateLimiterMiddleware(
            RequestDelegate next,
            int limit,
            TimeSpan window,
            Func<DateTime> utcNow
        )
        {
            _next = next;
            _limit = limit;
            _window = window;
            _utcNow = utcNow;
        }

        private static bool IsLimited(HttpRequest request)
        {
            if (!HttpMethods.IsPost(request.Method))
            {
                return false;
            }

            var path = request.Path.Value?.TrimEnd('/');
            return string.Equals(path, "/api/v1/auth/login", StringComparison.OrdinalIgnoreCase)
                || string.Equals(path, "/api/v1/showcase/login", StringComparison.OrdinalIgnoreCase);
        }

        public async Task InvokeAsync(HttpContext context)
        {
            if (!IsLimited(context.Request))
            {
                await _next(context);
                return;
            }

            var ip = context.Connection.RemoteIpAddress?.ToString() ?? "unknown";
            var now = _utcNow();
            int retryAfterSeconds;

            lock (_gate)
            {
                if (_windows.Count > 1024)
                {
                    foreach (var stale in _windows.Where(pair => now - pair.Value.Start >= _window).ToList())
                    {
                        _windows.Remove(stale.Key);
                    }
                }

                if (!_windows.TryGetValue(ip, out var entry) || now - entry.Start >= _window)
                {
                    entry = new Window { Start = now, Count = 0 };
                    _windows[ip] = entry;
                }

                if (entry.Count >= _limit)
                {
                    retryAfterSeconds = Math.Max(
                        1,
                        (int)Math.Ceiling((entry.Start + _window - now).TotalSeconds)
                    );
                }
                else
                {
                    entry.Count++;
                    retryAfterSeconds = 0;
                }
            }

            if (retryAfterSeconds > 0)
            {
                context.Response.StatusCode = StatusCodes.Status429TooManyRequests;
                context.Response.Headers.RetryAfter = retryAfterSeconds.ToString();
                context.Response.ContentType = "application/json";
                await context.Response.WriteAsync(
                    JsonSerializer.Serialize(
                        new
                        {
                            message = "Too many sign-in attempts. Please wait a minute and try again.",
                            code = "rate_limited",
                        }
                    )
                );
                return;
            }

            await _next(context);
        }
    }
}
