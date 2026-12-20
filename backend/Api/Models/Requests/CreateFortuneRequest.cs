namespace Api.Models.Requests
{
    public class CreateFortuneRequest
    {
        public string Question { get; set; } = string.Empty;
        public Guid? ThemeId { get; set; }
        public required Guid[] CardIds { get; set; } = [];
        public string UserEmail { get; set; } = string.Empty;

        //Need user info
        public bool IsValid()
        {
            bool isThemeBased = ThemeId.HasValue;
            bool isQuestionBased = !string.IsNullOrWhiteSpace(Question) && !ThemeId.HasValue;

            //Change selected cards validation accordingly.
            bool hasValidCards = CardIds != null && CardIds.Length >= 1 && CardIds.Length <= 3;

            return (Question?.Length ?? 0) <= 2000 && (isThemeBased || isQuestionBased) && hasValidCards && CardIds!.Distinct().Count() == CardIds!.Length;
        }
    }
}
