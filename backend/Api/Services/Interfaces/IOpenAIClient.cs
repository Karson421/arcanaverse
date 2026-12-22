namespace Api.Services.Interfaces;

public interface IOpenAIClient
{
    IAsyncEnumerable<string> GenerateTextStreamAsync(string instructions, string focus,
        CancellationToken cancellationToken = default);
}
