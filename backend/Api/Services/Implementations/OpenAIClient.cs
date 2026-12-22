using Api.Services.Interfaces;
using Showcase;

namespace Api.Services.Implementations;

public sealed class OpenAIClient(ModelStream models) : IOpenAIClient
{
    public IAsyncEnumerable<string> GenerateTextStreamAsync(string instructions, string focus,
        CancellationToken cancellationToken = default)
    {
        var messages = new[] {
            new { role = "system", content = instructions },
            new { role = "user", content = focus }
        };
        return models.Generate(messages, messages, false, 4096, cancellationToken);
    }
}
