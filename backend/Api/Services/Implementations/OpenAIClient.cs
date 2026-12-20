using Api.Services.Interfaces;
using Showcase;

namespace Api.Services.Implementations;

public sealed class OpenAIClient(ModelStream models) : IOpenAIClient
{
    public IAsyncEnumerable<string> GenerateTextStreamAsync(string generalPrompt, string originalPrompt,
        CancellationToken cancellationToken = default) =>
        models.Generate(new[] { new { role = "user", content = generalPrompt } },
            new[] { new { role = "user", content = originalPrompt } }, false, 1200, cancellationToken);
}
