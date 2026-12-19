using Api.Data;
using Api.Models.Domain;
using Api.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Api.Repositories
{
    public class CardRepository : GenericRepository<Card>, ICardRepository
    {
        public CardRepository(ApplicationDbContext context)
            : base(context) { }

        public async Task<IEnumerable<Card>> GetAllCardsAsync()
        {
            return await _context.Cards.ToListAsync();
        }

        public async Task<IEnumerable<Card>> GetRandomCardsAsync(int? limit = null)
        {
            var cards = await _context.Cards.ToListAsync();

            if (!limit.HasValue)
            {
                return cards;
            }

            // Shuffle in memory so this works with SQLite as well as the in-memory provider.
            return cards.OrderBy(_ => Random.Shared.Next()).Take(limit.Value).ToList();
        }

        public async Task<Card?> GetCardByIdAsync(Guid id)
        {
            return await _context.Cards.FindAsync(id);
        }

        public async Task<IEnumerable<Card>> GetCardsByIdsAsync(IEnumerable<Guid> ids)
        {
            return await _context.Cards
                .Where(card => ids.Contains(card.Id))
                .ToListAsync();
        }
    }
}
