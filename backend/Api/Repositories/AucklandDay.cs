namespace Api.Repositories
{
    /// <summary>
    /// Daily fortunes reset at midnight in New Zealand (Pacific/Auckland) time,
    /// regardless of where the server or the user is located.
    /// </summary>
    public static class AucklandDay
    {
        private static readonly TimeZoneInfo Zone = TimeZoneInfo.FindSystemTimeZoneById(
            "Pacific/Auckland"
        );

        public static DateTime LocalDate(DateTime utcNow)
        {
            var utc = DateTime.SpecifyKind(utcNow, DateTimeKind.Utc);
            return TimeZoneInfo.ConvertTimeFromUtc(utc, Zone).Date;
        }

        /// <summary>
        /// UTC bounds [start, end) covering the current Auckland calendar day.
        /// Handles 23-hour and 25-hour daylight-saving transition days.
        /// </summary>
        public static (DateTime StartUtc, DateTime EndUtc) UtcRange(DateTime utcNow)
        {
            var localDate = LocalDate(utcNow);
            var startUtc = TimeZoneInfo.ConvertTimeToUtc(
                DateTime.SpecifyKind(localDate, DateTimeKind.Unspecified),
                Zone
            );
            var endUtc = TimeZoneInfo.ConvertTimeToUtc(
                DateTime.SpecifyKind(localDate.AddDays(1), DateTimeKind.Unspecified),
                Zone
            );
            return (startUtc, endUtc);
        }
    }
}
