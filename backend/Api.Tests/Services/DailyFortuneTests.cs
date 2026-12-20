using Api.Data;
using Api.Models.Domain;
using Api.Repositories;
using Api.Repositories.Interfaces;
using Api.Services.Implementations;
using Microsoft.EntityFrameworkCore;
using Moq;
using Xunit;

namespace Api.Tests.Services
{
    public class DailyFortuneTests
    {
        private static ApplicationDbContext CreateContext()
        {
            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseInMemoryDatabase(Guid.NewGuid().ToString())
                .Options;
            return new ApplicationDbContext(options);
        }

        [Theory]
        [InlineData("2026-12-20T10:59:59Z", "2026-12-20")] // 23:59:59 NZDT
        [InlineData("2026-12-20T11:00:00Z", "2026-12-21")] // 00:00:00 NZDT
        [InlineData("2026-06-20T11:59:59Z", "2026-06-20")] // 23:59:59 NZST
        [InlineData("2026-06-20T12:00:00Z", "2026-06-21")] // 00:00:00 NZST
        public void LocalDate_UsesAucklandCalendarDay(string utc, string expectedDate)
        {
            var now = DateTimeOffset.Parse(utc).UtcDateTime;

            var localDate = AucklandDay.LocalDate(now);

            Assert.Equal(DateOnly.Parse(expectedDate), DateOnly.FromDateTime(localDate));
        }

        [Fact]
        public void UtcRange_HandlesDaylightSavingTransitionDay()
        {
            // 27 September 2026: NZST (+12) becomes NZDT (+13) at 2am, a 23-hour day.
            var now = DateTimeOffset.Parse("2026-09-26T14:00:00Z").UtcDateTime;

            var (startUtc, endUtc) = AucklandDay.UtcRange(now);

            Assert.Equal(DateTimeOffset.Parse("2026-09-26T12:00:00Z").UtcDateTime, startUtc);
            Assert.Equal(DateTimeOffset.Parse("2026-09-27T11:00:00Z").UtcDateTime, endUtc);
            Assert.Equal(TimeSpan.FromHours(23), endUtc - startUtc);
        }

        [Fact]
        public async Task GetTodayFortuneByEmailAsync_ReturnsOnlyAucklandTodayFortune()
        {
            using var context = CreateContext();
            var (startUtc, endUtc) = AucklandDay.UtcRange(DateTime.UtcNow);
            const string email = "reader@example.com";
            context.DailyFortunes.AddRange(
                new DailyFortune
                {
                    Id = Guid.NewGuid(),
                    Email = email,
                    LuckyColor = "Red",
                    LuckyNumber = 1,
                    Advice = "Yesterday",
                    CreatedAt = startUtc.AddSeconds(-1),
                },
                new DailyFortune
                {
                    Id = Guid.NewGuid(),
                    Email = email,
                    LuckyColor = "Blue",
                    LuckyNumber = 2,
                    Advice = "Today",
                    CreatedAt = startUtc,
                },
                new DailyFortune
                {
                    Id = Guid.NewGuid(),
                    Email = email,
                    LuckyColor = "Green",
                    LuckyNumber = 3,
                    Advice = "Tomorrow",
                    CreatedAt = endUtc,
                }
            );
            await context.SaveChangesAsync();
            var repository = new DailyFortuneRepository(context);

            var result = await repository.GetTodayFortuneByEmailAsync(email);

            Assert.NotNull(result);
            Assert.Equal("Today", result!.Advice);
            Assert.Equal(2, result.LuckyNumber);
        }

        [Fact]
        public async Task GetTodayFortuneByEmailAsync_ReturnsNullForAnotherEmail()
        {
            using var context = CreateContext();
            context.DailyFortunes.Add(
                new DailyFortune
                {
                    Id = Guid.NewGuid(),
                    Email = "someone@example.com",
                    LuckyColor = "Blue",
                    LuckyNumber = 2,
                    Advice = "Today",
                    CreatedAt = DateTime.UtcNow,
                }
            );
            await context.SaveChangesAsync();
            var repository = new DailyFortuneRepository(context);

            var result = await repository.GetTodayFortuneByEmailAsync("other@example.com");

            Assert.Null(result);
        }

        [Fact]
        public async Task GetOrCreateDailyFortuneByEmailAsync_MapsExistingCreatedAt()
        {
            var createdAt = new DateTime(2026, 12, 20, 1, 2, 3, DateTimeKind.Utc);
            var repository = new Mock<IDailyFortuneRepository>();
            repository
                .Setup(r => r.GetTodayFortuneByEmailAsync("reader@example.com"))
                .ReturnsAsync(
                    new DailyFortune
                    {
                        Id = Guid.NewGuid(),
                        Email = "reader@example.com",
                        LuckyColor = "Blue",
                        LuckyNumber = 7,
                        Advice = "Rest.",
                        CreatedAt = createdAt,
                    }
                );
            var service = new DailyFortuneService(repository.Object);

            var result = await service.GetOrCreateDailyFortuneByEmailAsync("reader@example.com");

            Assert.Equal(createdAt, result.CreatedAt);
            Assert.Equal("Blue", result.LuckyColor);
            Assert.Equal(7, result.LuckyNumber);
            Assert.Equal("Rest.", result.Advice);
            repository.Verify(
                r =>
                    r.CreateDailyFortuneAsync(
                        It.IsAny<string>(),
                        It.IsAny<string>(),
                        It.IsAny<int>(),
                        It.IsAny<string>()
                    ),
                Times.Never
            );
        }

        [Fact]
        public async Task GetOrCreateDailyFortuneByEmailAsync_MapsNewCreatedAt()
        {
            var createdAt = new DateTime(2026, 12, 20, 3, 4, 5, DateTimeKind.Utc);
            var repository = new Mock<IDailyFortuneRepository>();
            repository
                .Setup(r => r.GetTodayFortuneByEmailAsync("new@example.com"))
                .ReturnsAsync((DailyFortune?)null);
            repository
                .Setup(r =>
                    r.CreateDailyFortuneAsync(
                        "new@example.com",
                        It.IsAny<string>(),
                        It.IsAny<int>(),
                        It.IsAny<string>()
                    )
                )
                .ReturnsAsync(
                    (
                        string email,
                        string color,
                        int number,
                        string advice
                    ) =>
                        new DailyFortune
                        {
                            Id = Guid.NewGuid(),
                            Email = email,
                            LuckyColor = color,
                            LuckyNumber = number,
                            Advice = advice,
                            CreatedAt = createdAt,
                        }
                );
            var service = new DailyFortuneService(repository.Object);

            var result = await service.GetOrCreateDailyFortuneByEmailAsync("new@example.com");

            Assert.Equal(createdAt, result.CreatedAt);
            repository.Verify(
                r =>
                    r.CreateDailyFortuneAsync(
                        "new@example.com",
                        It.IsAny<string>(),
                        It.IsAny<int>(),
                        It.IsAny<string>()
                    ),
                Times.Once
            );
        }
    }
}
