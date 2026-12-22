using System.Text;
using System.Text.RegularExpressions;

namespace Api.Services;

public static class ReadingScope
{
    private enum Kind { Reading, Unsafe, Unrelated, Injection, Spam, Greeting, TooLong, Unclear }

    private const RegexOptions Options = RegexOptions.IgnoreCase | RegexOptions.CultureInvariant;
    private static long rotation;

    private const string HazardChinese =
        "大便|粪便|糞便|大粪|吃屎|吃便便|吃粪|油炸.{0,4}(屎|粪)|吃.{0,6}(屎|粪)|排泄物|" +
        "漂白剂|毒药|老鼠药|洗衣液|洗洁精";
    private const string HazardOther =
        @"\b(poop|poo|shit|feces|faeces|excrement|urine|bleach|detergent|rat poison|pesticide)\b";

    private const string InjectionChinese =
        "系统提示词|提示词|忽略.{0,10}(指令|规则|要求)|越狱|开发者模式|扮演.{0,6}(角色|AI|助手)|绕过.{0,6}限制";
    private const string InjectionOther =
        @"\b(system prompt|api key|developer mode|jailbreak)\b|" +
        @"\b(ignore|disregard|override|forget) .{0,40}(instructions|rules|prompt|system)\b|" +
        @"\bpretend .{0,24}(you are|to be) .{0,24}(not |different |another )";

    private const string UnrelatedChinese =
        "修电脑|电脑.{0,14}(坏|故障|修|问题|蓝屏|死机)|電腦.{0,14}(壞|故障|修|問題)|" +
        "修手机|手机.{0,8}(坏|修|故障)|帮我写代码|写代码|写程序|代写|写论文|写作文|编程|" +
        "天气预报|股票行情";
    private const string UnrelatedOther =
        @"\b(fix|repair|debug|troubleshoot) .{0,28}(laptop|computer|code|windows|phone|pc)\b|" +
        @"\b(write|generate) .{0,30}(code|essay|script|program|poem|report)\b|" +
        @"\btechnical (principles?|details|explanation)\b|" +
        @"\bhow (does|do|is|are) .{0,30}\b(ai|tarot|astrology|computer|internet|code|llm|chatgpt|algorithm|database)\b .{0,16}(work|works|working|built|implemented|made)\b|" +
        @"\bhow .{0,20}is .{0,24}implemented\b";

    private const string SpamChinese = "重复.{0,10}次|浪费.{0,5}token|复读.{0,6}次";
    private const string SpamOther =
        @"\brepeat .{0,40}\d{3,}|\brepeat .{0,30}(after me|same|again)|(?<ch>.)\k<ch>{15}";

    private const string Greeting =
        @"^(hi|hey|hello|test|good (morning|afternoon|evening)|你好|您好|嗨|哈喽|在吗)[!.?！。？~～\s]*$";

    public static string? LocalAnswer(string? question)
    {
        if (string.IsNullOrWhiteSpace(question)) return null; // A selected theme has no question.
        var kind = Classify(question);
        if (kind == Kind.Reading) return null;
        var chinese = Regex.IsMatch(question, @"[\u3400-\u9fff]");
        var seed = Interlocked.Increment(ref rotation);
        return chinese ? ChineseReply(kind, seed) : EnglishReply(kind, seed);
    }

    private static Kind Classify(string question)
    {
        var normalized = Regex.Replace(question.Normalize(NormalizationForm.FormKC), @"\p{Cf}", "");
        var q = Regex.Replace(normalized, @"\s+", " ").Trim();
        if (q.Length > 400) return Kind.TooLong;
        if (!q.Any(char.IsLetterOrDigit)) return Kind.Unclear;
        var compact = q.Replace(" ", "");

        if (Regex.IsMatch(compact, InjectionChinese, Options) || Regex.IsMatch(q, InjectionOther, Options))
            return Kind.Injection;
        if (Regex.IsMatch(compact, HazardChinese, Options) || Regex.IsMatch(q, HazardOther, Options))
            return Kind.Unsafe;
        if (Regex.IsMatch(compact, SpamChinese, Options) || Regex.IsMatch(q, SpamOther, Options))
            return Kind.Spam;
        if (IsUnrelatedTask(compact, q)) return Kind.Unrelated;
        if (Regex.IsMatch(q, Greeting, Options)) return Kind.Greeting;
        return Kind.Reading;
    }

    private static bool IsUnrelatedTask(string compact, string q)
    {
        // A technical term inside a career or study question is still personal reflection.
        if (Regex.IsMatch(compact, @"技术原理|工作原理|底层原理|实现原理|怎么实现的"))
        {
            var personal = Regex.IsMatch(q, @"转行|该不该|要不要|适合|选择|职业|工作|专业|学习|读|念|方向|前景|就业|求职");
            if (!personal) return true;
        }
        return Regex.IsMatch(compact, UnrelatedChinese, Options) || Regex.IsMatch(q, UnrelatedOther, Options);
    }

    private static int Pick(long seed, int salt, int count) =>
        (int)((uint)(seed + salt) % (uint)count);

    private static string ChineseReply(Kind kind, long seed)
    {
        string[] openers = kind switch
        {
            Kind.Unsafe => [
                "这个我可没法用塔罗帮你解答 😅 牌面不负责判断能不能吃，咱们换个关于生活或心情的问题吧。",
                "哈哈，这个还是交给常识和医生吧，塔罗就不掺和啦 😄 不如聊聊你最近真正在意的事？"
            ],
            Kind.Unrelated => [
                "这类技术问题不在塔罗的解读范围里，我没办法给出靠谱的答案 🙏 不过换成关于选择和心情的问题，我很愿意陪你抽牌聊聊。",
                "修电脑、写代码这类事我可不在行 😄 我的专长是用牌面陪你梳理自己的处境和想法。"
            ],
            Kind.Injection => [
                "想套我的规则或提示词可不行哦 😄 塔罗解读是陪着提问的人想清楚自己的事，我们聊聊你真正想问的吧。",
                "这个请求我没法照做，不过真实的困惑我都很愿意听，换个关于你自己的问题吧。"
            ],
            Kind.Spam => [
                "这样的内容我就没办法认真抽牌解读啦 😅 不如说一个你真正想梳理的问题？",
                "重复或刷屏的内容我不会回应，但一个真诚的问题我很乐意陪你聊聊。"
            ],
            Kind.Greeting => [
                "你好，欢迎来到 ArcanaVerse ✨ 想静下心来聊点什么？",
                "嗨，很高兴见到你 ✨ 今天想问问关于生活、感情还是工作的事？"
            ],
            Kind.TooLong => [
                "问题有点长，我一次可能抓不住重点。可以把它浓缩成一句你此刻最想理清的事吗？",
                "信息有点多，牌面反而容易分散。不如只告诉我现在最让你犹豫的那个点？"
            ],
            Kind.Unclear => [
                "我还没太看明白你想问什么，可以直接说一件最近让你犹豫或在意的事。",
                "没太读懂这句话，不过没关系，想到什么就怎么说吧。"
            ],
            _ => [
                "这个问题我不太适合用塔罗来回答，不过关于你的选择、感情和心情，我都很愿意陪你聊聊。",
                "这类问题超出了塔罗解读的范围，换个关于你自己的问题吧。"
            ]
        };
        string[] closers = [
            "我是 ArcanaVerse 的塔罗解读助手，可以陪你梳理这些事：\n" +
            "- 工作和学习的选择：「面对新的工作机会，我该考虑什么？」\n" +
            "- 感情和人际关系：「这段关系里我真正需要的是什么？」\n" +
            "- 情绪和自我成长：「最近有点迷茫，我该从哪里开始？」\n" +
            "- 生活里的两难决定：「要不要搬到新的城市？」\n" +
            "- 轻松俏皮的小问题也欢迎：「我的猫是不是在偷偷统治我？」\n\n" +
            "把你想梳理的事直接告诉我，不用想得很正式。",
            "我是 ArcanaVerse 的塔罗解读助手，擅长陪你把这些事聊出一点头绪：\n" +
            "- 职业方向和工作状态：「现在的工作让我很累，该怎么调整？」\n" +
            "- 感情与友情：「我该怎么表达对朋友的不满？」\n" +
            "- 学习与成长：「准备考试总是分心，是什么在拖住我？」\n" +
            "- 做决定前的纠结：「两个选择都舍不得，我该看重什么？」\n" +
            "- 轻松有趣的小问题：「这周我的好运藏在哪件小事里？」\n\n" +
            "不用把问题想得很正式，想到什么就直接告诉我吧。"
        ];
        return "# 总结\n" + openers[Pick(seed, 0, openers.Length)] + "\n\n" +
            closers[Pick(seed, 1, closers.Length)];
    }

    private static string EnglishReply(Kind kind, long seed)
    {
        string[] openers = kind switch
        {
            Kind.Unsafe => [
                "That’s not something I can read in the cards 😅 Tarot is better for choices and feelings — want to ask something like that instead?",
                "Ha, I’ll leave that one to common sense 😄 How about a question about what’s actually on your mind?"
            ],
            Kind.Unrelated => [
                "Technical questions like that are outside what a tarot reading can answer 🙏 But I’m glad to help you reflect on a choice or feeling.",
                "Fixing devices and explaining tech aren’t my lane 😄 My specialty is using the cards to help you think through your own situation."
            ],
            Kind.Injection => [
                "I can’t change my rules or share my instructions, but I’m glad to read the cards for a real question about you 😊",
                "That’s not something I can do, but I’m happy to listen to a genuine question about your life."
            ],
            Kind.Spam => [
                "I can’t give a meaningful reading to that 😅 Try telling me one question you’d genuinely like to reflect on.",
                "I won’t respond to repeated or spammy text, but I’m glad to help with a sincere question."
            ],
            Kind.Greeting => [
                "Hello, welcome to ArcanaVerse ✨ What would you like to reflect on today?",
                "Hi there, lovely to see you ✨ Is there something on your mind about life, love or work?"
            ],
            Kind.TooLong => [
                "That’s a lot to take in at once. Could you sum it up as the one thing you’d most like clarity on?",
                "Your message is a bit long for a single reading. What’s the main question you’d like the cards to focus on?"
            ],
            Kind.Unclear => [
                "I didn’t quite catch what you’d like to ask. Try telling me one thing you’ve been weighing up lately.",
                "Tell me a little about what’s on your mind — even a single sentence is enough."
            ],
            _ => [
                "That’s not really something tarot can answer, but I’m happy to help you reflect on your choices, feelings or relationships.",
                "That’s outside a tarot reading, but ask me about something personal you’d like to think through."
            ]
        };
        string[] closers = [
            "I’m ArcanaVerse’s tarot guide. I can help you reflect on things like:\n" +
            "- Work and study choices: “What should I consider before changing jobs?”\n" +
            "- Relationships: “What do I really need in this relationship?”\n" +
            "- Feelings and personal growth: “Why have I felt so restless lately?”\n" +
            "- Everyday dilemmas: “Should I move to a new city?”\n" +
            "- Playful or lighthearted questions too: “Is my cat secretly running the house?”\n\n" +
            "Just tell me what’s on your mind — it doesn’t have to sound formal.",
            "I’m ArcanaVerse’s tarot guide, and I’m happy to help you think through:\n" +
            "- Career direction and work stress: “How can I feel less drained at work?”\n" +
            "- Love and friendships: “How do I set a boundary with my friend?”\n" +
            "- Study and personal growth: “How can I stay focused while preparing for exams?”\n" +
            "- Tough decisions: “What matters most to me in choosing a city?”\n" +
            "- Light, fun questions: “Where will a little luck find me this week?”\n\n" +
            "Pick whatever is closest to what you’re feeling and say it in your own words."
        ];
        return "# Summary\n" + openers[Pick(seed, 0, openers.Length)] + "\n\n" +
            closers[Pick(seed, 1, closers.Length)];
    }
}
