using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Api.Models.Requests;
using Api.Repositories.Interfaces;
using Api.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;

namespace Api.Controllers.V1;

[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/showcase")]
public class ShowcaseController(IWebHostEnvironment environment, IUserService users, IConfiguration config, IDailyFortuneRepository fortunes) : ControllerBase
{
    public record LoginRequest(string Email, string Password);
    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        if (!environment.IsDevelopment() && !config.GetValue<bool>("GuestLogin")) return NotFound();
        if (request.Email != "showcase@example.com" || request.Password != "arcana-showcase-demo") return Unauthorized();
        if (!environment.IsDevelopment())
            request = request with { Email = $"guest-{Guid.NewGuid():N}@example.invalid" };
        var user = await users.GetUserByEmailAsync(request.Email);
        if (user is null)
        {
            user = await users.CreateUserAsync(new CreateUserRequest
            {
                Email = request.Email, DisplayName = "Alex Demo",
                ResidenceCountry = "New Zealand", BornCountry = "Australia", Gender = 0,
                DateOfBirth = new DateTime(1999, 9, 14, 0, 0, 0, DateTimeKind.Utc)
            });
            await fortunes.CreateDailyFortuneAsync(request.Email, "Blue", 7,
                "Choose one small invitation today. A short walk with someone new can make an unfamiliar place feel like home.");
        }
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(config["JwtSettings:Secret"] ?? "your-secret-key-here-must-be-at-least-32-chars"));
        var token = new JwtSecurityToken(config["JwtSettings:Issuer"] ?? "your-issuer", config["JwtSettings:Audience"] ?? "your-audience", new[] { new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()), new Claim(JwtRegisteredClaimNames.Email, user.Email) }, expires: DateTime.UtcNow.AddHours(1), signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));
        Response.Cookies.Append("auth_token", new JwtSecurityTokenHandler().WriteToken(token), new CookieOptions { HttpOnly = true, SameSite = SameSiteMode.Lax, Secure = !environment.IsDevelopment(), Path = "/", MaxAge = TimeSpan.FromHours(1) });
        return Ok(new { user });
    }
}
