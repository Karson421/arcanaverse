using Api.Data;
using Api.Models.Domain;
using Api.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Api.Repositories
{
    public class DailyFortuneRepository : GenericRepository<DailyFortune>, IDailyFortuneRepository
    {
        public DailyFortuneRepository(ApplicationDbContext context) : base(context)
        {
        }

        public async Task<DailyFortune?> GetTodayFortuneByEmailAsync(string userEmail)
        {
            // "Today" is the Auckland calendar day, converted to a UTC range so the
            // query works the same on InMemory, SQLite and SQL Server.
            var (startUtc, endUtc) = AucklandDay.UtcRange(DateTime.UtcNow);

            return await _context.DailyFortunes
                .Where(f => f.Email == userEmail && f.CreatedAt >= startUtc && f.CreatedAt < endUtc)
                .OrderByDescending(f => f.CreatedAt)
                .FirstOrDefaultAsync();
        }

        public async Task<DailyFortune> CreateDailyFortuneAsync(string userEmail, string luckyColor, int luckyNumber, string advice)
        {
            var newFortune = new DailyFortune
            {
                Id = Guid.NewGuid(),
                Email = userEmail,
                LuckyColor = luckyColor,
                LuckyNumber = luckyNumber,
                Advice = advice,
                CreatedAt = DateTime.UtcNow
            };

            _context.DailyFortunes.Add(newFortune);
            await _context.SaveChangesAsync();
            return newFortune;
        }
    }
}