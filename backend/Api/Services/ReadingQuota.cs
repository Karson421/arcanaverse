using System.Security.Cryptography;
using System.Text;

namespace Api.Services;

// Both reading endpoints reserve from the same daily allowance after input validation.
public sealed class ReadingQuota(IConfiguration config, IWebHostEnvironment environment)
{
    private readonly object gate = new();

    public int? Check(HttpContext context, string? question)
    {
        if (environment.IsDevelopment() || ReadingScope.LocalAnswer(question) != null) return null;
        if (!Showcase.ModelStream.HasGoogle(config) && string.IsNullOrWhiteSpace(config["OPENCODE_API_KEY"]) &&
            string.IsNullOrWhiteSpace(config["ExternalServices:OpenAI:ApiKey"] ?? config["OpenAI:ApiKey"]))
            return StatusCodes.Status503ServiceUnavailable;

        var dir = config["UsageDir"] ?? Path.Combine(AppContext.BaseDirectory, "usage");
        Directory.CreateDirectory(dir);
        var stamp = DateTime.UtcNow.ToString("yyyyMMdd");
        var file = Path.Combine(dir, stamp + ".txt");
        var ip = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(stamp + "|" + context.Connection.RemoteIpAddress)));
        lock (gate)
        {
            var rows = File.Exists(file) ? File.ReadAllLines(file) : [];
            if (rows.Length >= config.GetValue("UsageTotal", 200) ||
                rows.Count(row => row == ip) >= config.GetValue("UsagePerIp", 10))
                return StatusCodes.Status429TooManyRequests;
            File.AppendAllLines(file, [ip]);
        }
        return null;
    }
}
