namespace Api.Services.Interfaces;

public interface IOpenAIClient
{
    IAsyncEnumerable<string> GenerateTextStreamAsync(string generalPrompt, string originalPrompt,
        CancellationToken cancellationToken = default);
}
