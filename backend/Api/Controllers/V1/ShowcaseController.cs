using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Api.Models.Requests;
using Api.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;

namespace Api.Controllers.V1;

[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/showcase")]
public class ShowcaseController(IWebHostEnvironment environment, IUserService users, IConfiguration config) : ControllerBase
{
    public record LoginRequest(string Email, string Password);
    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        if (!environment.IsDevelopment()) return NotFound();
        if (request.Email != "showcase@example.com" || request.Password != "arcana-showcase-demo") return Unauthorized();
        var user = await users.GetUserByEmailAsync(request.Email) ?? await users.CreateUserAsync(new CreateUserRequest { Email = request.Email, DisplayName = "Showcase" });
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(config["JwtSettings:Secret"] ?? "your-secret-key-here-must-be-at-least-32-chars"));
        var token = new JwtSecurityToken(config["JwtSettings:Issuer"] ?? "your-issuer", config["JwtSettings:Audience"] ?? "your-audience", new[] { new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()), new Claim(JwtRegisteredClaimNames.Email, user.Email) }, expires: DateTime.UtcNow.AddHours(1), signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));
        Response.Cookies.Append("auth_token", new JwtSecurityTokenHandler().WriteToken(token), new CookieOptions { HttpOnly = true, SameSite = SameSiteMode.Lax, Secure = false, Path = "/", MaxAge = TimeSpan.FromHours(1) });
        return Ok(new { user });
    }
}
