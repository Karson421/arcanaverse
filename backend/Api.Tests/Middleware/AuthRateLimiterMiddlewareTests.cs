using System.Net;
using Api.Middleware;
using Microsoft.AspNetCore.Http;
using Xunit;

namespace Api.Tests.Middleware
{
    public class AuthRateLimiterMiddlewareTests
    {
        private static DefaultHttpContext CreateContext(string method, string path, string ip)
        {
            var context = new DefaultHttpContext();
            context.Request.Method = method;
            context.Request.Path = path;
            context.Connection.RemoteIpAddress = IPAddress.Parse(ip);
            context.Response.Body = new MemoryStream();
            return context;
        }

        [Fact]
        public async Task Login_BlocksAfterLimitAndRecoversAfterWindow()
        {
            var now = new DateTime(2026, 12, 20, 0, 0, 0, DateTimeKind.Utc);
            var calls = 0;
            var middleware = new AuthRateLimiterMiddleware(
                _ =>
                {
                    calls++;
                    return Task.CompletedTask;
                },
                2,
                TimeSpan.FromMinutes(1),
                () => now
            );

            var first = CreateContext("POST", "/api/v1/auth/login", "203.0.113.5");
            await middleware.InvokeAsync(first);
            var second = CreateContext("POST", "/api/v1/auth/login", "203.0.113.5");
            await middleware.InvokeAsync(second);
            var third = CreateContext("POST", "/api/v1/auth/login", "203.0.113.5");
            await middleware.InvokeAsync(third);

            Assert.Equal(2, calls);
            Assert.Equal(StatusCodes.Status429TooManyRequests, third.Response.StatusCode);
            Assert.Equal("60", third.Response.Headers.RetryAfter.ToString());

            var otherIp = CreateContext("POST", "/api/v1/showcase/login", "203.0.113.6");
            await middleware.InvokeAsync(otherIp);
            Assert.Equal(3, calls);

            now = now.AddMinutes(1);
            var afterWindow = CreateContext("POST", "/api/v1/auth/login", "203.0.113.5");
            await middleware.InvokeAsync(afterWindow);
            Assert.Equal(4, calls);
        }

        [Fact]
        public async Task OnlyPostSignInRoutesAreLimited()
        {
            var calls = 0;
            var middleware = new AuthRateLimiterMiddleware(
                _ =>
                {
                    calls++;
                    return Task.CompletedTask;
                },
                1,
                TimeSpan.FromMinutes(1),
                () => DateTime.UtcNow
            );

            await middleware.InvokeAsync(CreateContext("GET", "/api/v1/auth/login", "203.0.113.5"));
            await middleware.InvokeAsync(CreateContext("POST", "/api/v1/Fortunes/stream", "203.0.113.5"));
            await middleware.InvokeAsync(CreateContext("POST", "/api/v1/Auth/Login/", "203.0.113.5"));
            await middleware.InvokeAsync(CreateContext("POST", "/api/v1/Auth/Login/", "203.0.113.5"));
            var blocked = CreateContext("POST", "/api/v1/auth/login", "203.0.113.5");
            await middleware.InvokeAsync(blocked);

            Assert.Equal(3, calls);
            Assert.Equal(StatusCodes.Status429TooManyRequests, blocked.Response.StatusCode);
        }
    }
}
