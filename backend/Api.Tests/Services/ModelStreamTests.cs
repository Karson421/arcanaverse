using System.Net;
using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Showcase;

namespace Api.Tests.Services
{
    public class ModelStreamTests
    {
        private sealed class StubHandler(Func<HttpRequestMessage, HttpResponseMessage> respond) : HttpMessageHandler
        {
            public List<Uri> RequestUris { get; } = [];

            protected override Task<HttpResponseMessage> SendAsync(
                HttpRequestMessage request, CancellationToken cancellationToken)
            {
                RequestUris.Add(request.RequestUri!);
                return Task.FromResult(respond(request));
            }
        }

        private sealed class StubFactory(HttpMessageHandler handler) : IHttpClientFactory
        {
            public HttpClient CreateClient(string name) => new(handler, disposeHandler: false);
        }

        private static IConfiguration Config() => new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["GEMINI_API_KEY"] = "gemini-test-key",
                ["AI:GoogleEnabled"] = "true",
                ["OPENCODE_API_KEY"] = "opencode-test-key",
            })
            .Build();

        private static HttpResponseMessage Sse(string body, HttpStatusCode status = HttpStatusCode.OK) =>
            new(status) { Content = new StringContent(body, Encoding.UTF8, "text/event-stream") };

        private const string GoogleEndpoint =
            "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

        private static readonly string SuccessWire =
            "data: {\"choices\":[{\"delta\":{\"content\":\"Hello\"},\"finish_reason\":\"stop\"}]}\n\n" +
            "data: [DONE]\n\n";

        private static ModelStream Create(StubHandler handler) =>
            new(new StubFactory(handler), Config(), NullLogger<ModelStream>.Instance);

        private static async Task<string> Collect(ModelStream stream, CancellationToken token = default)
        {
            var text = new StringBuilder();
            await foreach (var chunk in stream.Generate(
                new[] { new { role = "user", content = "hi" } },
                new[] { new { role = "user", content = "hi" } },
                quick: true,
                budget: 100,
                token))
            {
                text.Append(chunk);
            }
            return text.ToString();
        }

        [Theory]
        [InlineData(HttpStatusCode.Unauthorized)]
        [InlineData(HttpStatusCode.NotFound)]
        public async Task Generate_FallsBackToNextRoute_WhenFirstRouteRejectsRequest(HttpStatusCode status)
        {
            var calls = 0;
            var handler = new StubHandler(_ =>
                ++calls == 1
                    ? new HttpResponseMessage(status)
                    : Sse(SuccessWire));

            var text = await Collect(Create(handler));

            Assert.Equal("Hello", text);
            Assert.Equal(2, handler.RequestUris.Count);
            Assert.All(handler.RequestUris, uri => Assert.Equal(GoogleEndpoint, uri.ToString()));
        }

        [Fact]
        public async Task Generate_FallsBack_WhenStreamErrorsBeforeFirstText()
        {
            var calls = 0;
            var handler = new StubHandler(_ =>
                ++calls == 1
                    ? Sse("data: {\"error\":{\"message\":\"boom\"}}\n\n")
                    : Sse(SuccessWire));

            var text = await Collect(Create(handler));

            Assert.Equal("Hello", text);
            Assert.Equal(2, handler.RequestUris.Count);
        }

        [Fact]
        public async Task Generate_DoesNotSwitchRoute_AfterFirstTextIsShown()
        {
            var calls = 0;
            var handler = new StubHandler(_ =>
            {
                calls++;
                return Sse(
                    "data: {\"choices\":[{\"delta\":{\"content\":\"Hel\"}}]}\n\n" +
                    "data: {\"error\":{\"message\":\"boom\"}}\n\n");
            });

            var received = new StringBuilder();
            await Assert.ThrowsAsync<InvalidOperationException>(async () =>
            {
                await foreach (var chunk in Create(handler).Generate(
                    new[] { new { role = "user", content = "hi" } },
                    new[] { new { role = "user", content = "hi" } },
                    quick: true,
                    budget: 100,
                    CancellationToken.None))
                {
                    received.Append(chunk);
                }
            });

            Assert.Equal("Hel", received.ToString());
            Assert.Equal(1, calls);
        }
    }
}
