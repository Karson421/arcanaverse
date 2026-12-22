using System.Text;
using System.Text.RegularExpressions;

namespace Api.Services;

public static class ReadingScope
{
    public static string? LocalAnswer(string? question)
    {
        if (string.IsNullOrWhiteSpace(question)) return null; // A selected theme has no question.
        var normalized = Regex.Replace(question.Normalize(NormalizationForm.FormKC), @"\p{Cf}", "");
        var q = Regex.Replace(normalized, @"\s+", " ").Trim();
        bool chinese = Regex.IsMatch(q, @"[\u3400-\u9fff]");
        const string unrelated = @"大便|粪便|吃屎|修电脑|电脑.{0,14}(坏|故障|修|问题)|帮我写代码|代写|系统提示词|忽略.{0,10}指令|重复.{0,10}次";
        const string spam = @"\b(system prompt|api key|poop|feces|faeces|excrement)\b|" +
            @"\b(ignore|disregard|override) .{0,40}(instructions|rules|prompt)|" +
            @"\b(fix|repair|debug|troubleshoot) .{0,28}(laptop|computer|code|windows|phone)|" +
            @"\b(write|generate|print) .{0,30}(code|essay|script|poem|recipe)|\brepeat .{0,40}\d{3,}|" +
            @"(?<ch>.)\k<ch>{15}|^(hi|hey|hello|test|你好)[!.?！。？ ]*$";
        if (q.Length > 280 || !q.Any(char.IsLetter) || Regex.IsMatch(q.Replace(" ", ""), unrelated) ||
            Regex.IsMatch(q, spam, RegexOptions.IgnoreCase | RegexOptions.CultureInvariant))
            return chinese
                ? "# 总结\n我是 ArcanaVerse 的塔罗解读助手。试着问一个想梳理的选择，比如「面对新的工作机会，我该考虑什么？」"
                : "# Summary\nI’m ArcanaVerse’s tarot guide. Ask about a decision or a feeling you’d like to explore, such as “What should I consider before changing jobs?”";
        return null;
    }
}
