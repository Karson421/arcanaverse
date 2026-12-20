using System.Runtime.CompilerServices;
using System.Text;
using System.Text.RegularExpressions;
using Api.Models.DTOs;
using Api.Models.Requests;
using Api.Repositories.Interfaces;
using Api.Services.Interfaces;

namespace Api.Services.Implementations;

public sealed class FortuneService(IOpenAIClient model, IThemeRepository themes,
    ICardRepository deck, IUserService users) : IFortuneService
{
    // Only server-defined topics and prompts, never raw profile fields or user prose,
    // are available to the free models.
    static readonly (string words, string topic)[] Topics = [
        (@"interview|job offer|面试|求职", "preparing for a job opportunity"),
        (@"career|work|job|promotion|business|职|工作|事业","career and work"),
        (@"break.?up|ex partner|reconnect|复合|分手","letting go or reconnecting"),
        (@"love|crush|dating|marriage|relationship|感情|爱情|恋爱|婚","relationships"),
        (@"study|studies|exam|university|graduate|school|学|毕业|考试","learning and graduation"),
        (@"friend|friendship|朋友|友谊","friendship"),
        (@"family|parent|家庭|父母","family"),
        (@"mov(e|ing)|travel|relocat|搬家|旅行","a change of place"),
        (@"money|finance|wealth|budget|财|钱","material security"),
        (@"growth|self|purpose|成长|自我","personal growth"),
        (@"decision|choice|choose|选择|决定","a difficult choice"),
        (@"future|next|未来|将来","the next chapter")
    ];

    static string GeneralFocus(string input) {
        var topics = Topics.Where(t => Regex.IsMatch(input,t.words,RegexOptions.IgnoreCase))
            .Select(t => t.topic).Take(2);
        var aim = Regex.IsMatch(input,@"when|什么时候|何时",RegexOptions.IgnoreCase)
            ? "describe signs of readiness rather than dates"
            : Regex.IsMatch(input,@"should|which|whether|要不要|应该",RegexOptions.IgnoreCase)
              ? "weigh the choice without deciding for the reader" : "suggest one small practical step";
        var language = Regex.IsMatch(input,@"[\u4e00-\u9fff]") ? "Chinese" : "English";
        return $"Write in {language} about {string.Join(" and ",topics.DefaultIfEmpty("the path ahead"))}. {aim}.";
    }

    public async Task<FortuneDto> GenerateFortuneAsync(CreateFortuneRequest request, CancellationToken token = default)
    {
        var result = new StringBuilder();
        await foreach (var part in GenerateFortuneStreamAsync(request,token)) result.Append(part);
        return new FortuneDto {Id=Guid.NewGuid(), Result=result.ToString(), ThemeId=request.ThemeId ?? Guid.Empty,
            CardsIds=request.CardIds, UserEmail=request.UserEmail};
    }

    public async IAsyncEnumerable<string> GenerateFortuneStreamAsync(CreateFortuneRequest request,
        [EnumeratorCancellation] CancellationToken cancellationToken = default)
    {
        if (!request.IsValid()) throw new ArgumentException("Invalid spread");
        var byId = (await deck.GetCardsByIdsAsync(request.CardIds)).ToDictionary(c => c.Id);
        if (byId.Count != request.CardIds.Length) throw new ArgumentException("Incomplete spread");
        var names = string.Join(", ", request.CardIds.Select(id => byId[id].Name));
        var focus = !string.IsNullOrWhiteSpace(request.Question) ? request.Question :
            (await themes.GetByIdAsync(request.ThemeId!.Value))?.Name ?? throw new ArgumentException("Unknown theme");
        var user = string.IsNullOrEmpty(request.UserEmail) ? null : await users.GetUserByEmailAsync(request.UserEmail);
        // Vary the storytelling style locally without passing a date or location.
        string[] styles = ["Use a grounded, practical tone.", "Focus on feelings and imagery.",
            "Use a lively, encouraging voice.", "Focus on ideas and perspective."];
        var style = user?.DateOfBirth is DateTime birthday ? styles[birthday.Month % 4] : "Use a warm tone.";
        var instructions = $"""
            Give a reflective tarot reading for entertainment, not a prediction. {style}
            Cards in draw order: {names}.
            Start immediately with the first card. For each card use a Markdown # heading with its name,
            then **Interpretation:** and two concise sentences linking a symbol to the focus and a concrete action.
            Separate cards with ---. End with # Summary connecting the cards in two sentences.
            Aim for 140–190 words total or the equivalent in the requested language.
            """;
        var generic = instructions + "\n" + GeneralFocus(focus);
        var original = instructions + $"\nReply in the question's language. Focus: {focus}";
        await foreach (var part in model.GenerateTextStreamAsync(generic, original, cancellationToken))
            yield return part;
    }
}
