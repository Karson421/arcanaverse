using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Api.Models.DTOs;
using Api.Models.Requests;
using Api.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;

namespace Api.Controllers.V1
{
    [ApiVersion("1.0")]
    [Route("api/v{version:apiVersion}/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly IUserService _userService;
        private readonly IConfiguration _configuration;
        private readonly ILogger<AuthController> _logger;

        public AuthController(
            IUserService userService,
            IConfiguration configuration,
            ILogger<AuthController> logger
        )
        {
            _userService = userService;
            _configuration = configuration;
            _logger = logger;
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] FirebaseLoginRequest request, [FromServices] IFirebaseAuthService firebaseAuthService)
        {
            try
            {
                if (request == null || string.IsNullOrWhiteSpace(request.FirebaseToken))
                {
                    return Unauthorized(new { message = "Invalid Firebase token" });
                }

                // Verify Firebase token
                var firebaseUser = await firebaseAuthService.VerifyTokenAsync(
                    request.FirebaseToken
                );

                // Never sign in a token without a usable email address.
                if (firebaseUser == null || string.IsNullOrWhiteSpace(firebaseUser.Email))
                {
                    return Unauthorized(new { message = "Invalid Firebase token" });
                }

                if (!firebaseUser.EmailVerified)
                {
                    return StatusCode(
                        StatusCodes.Status403Forbidden,
                        new
                        {
                            message = "Please verify your email address before signing in.",
                            code = "email_not_verified",
                        }
                    );
                }

                var email = firebaseUser.Email.Trim();

                // Check if user exists in your system by email
                var user = await _userService.GetUserByEmailAsync(email);

                // If user doesn't exist, create one
                if (user == null)
                {
                    var displayName = string.IsNullOrWhiteSpace(firebaseUser.DisplayName)
                        ? email.Split('@')[0]
                        : firebaseUser.DisplayName.Trim();
                    var createRequest = new CreateUserRequest
                    {
                        Email = email,
                        DisplayName = displayName,
                    };

                    user = await _userService.CreateUserAsync(createRequest);
                }

                // Generate JWT token for your API
                var token = GenerateJwtToken(user);

                // Set token in HTTP-only cookie
                SetTokenCookie(token);

                // Return user info without the token in body
                return Ok(new { user });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Firebase sign-in failed");
                return StatusCode(
                    StatusCodes.Status500InternalServerError,
                    new { message = "Sign-in is temporarily unavailable. Please try again." }
                );
            }
        }

        private string GenerateJwtToken(UserDto user)
        {
            var claims = new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
                new Claim(JwtRegisteredClaimNames.Email, user.Email),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            };

            var key = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(
                    _configuration["JwtSettings:Secret"]
                        ?? "your-secret-key-here-must-be-at-least-32-chars"
                )
            );
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var token = new JwtSecurityToken(
                issuer: _configuration["JwtSettings:Issuer"] ?? "your-issuer",
                audience: _configuration["JwtSettings:Audience"] ?? "your-audience",
                claims: claims,
                expires: DateTime.UtcNow.AddMinutes(
                    Convert.ToDouble(_configuration["JwtSettings:ExpiryInMinutes"] ?? "60")
                ),
                signingCredentials: creds
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        private void SetTokenCookie(string token)
        {
            // Check if we're in development environment
            bool isDevelopment =
                Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") == "Development";

            // Configure SameSite attribute based on environment
            var sameSiteMode = isDevelopment ? SameSiteMode.Lax : SameSiteMode.None;

            // The Secure flag MUST be set when SameSite=None (required by browsers)
            // In development, use Secure=true if SameSite=None, otherwise false
            var isSecure = sameSiteMode == SameSiteMode.None || !isDevelopment;

            var cookieOptions = new CookieOptions
            {
                HttpOnly = true,
                Secure = isSecure,
                SameSite = sameSiteMode,
                Expires = DateTime.UtcNow.AddMinutes(
                    Convert.ToDouble(_configuration["JwtSettings:ExpiryInMinutes"] ?? "60")
                ),
            };

            Response.Cookies.Append("auth_token", token, cookieOptions);
        }

        [HttpPost("logout")]
        public IActionResult Logout()
        {
            // Check if we're in development environment
            bool isDevelopment =
                Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") == "Development";

            // Configure SameSite attribute based on environment
            var sameSiteMode = isDevelopment ? SameSiteMode.Lax : SameSiteMode.None;

            // The Secure flag MUST be set when SameSite=None (required by browsers)
            // In development, use Secure=true if SameSite=None, otherwise false
            var isSecure = sameSiteMode == SameSiteMode.None || !isDevelopment;

            // Clear the auth cookie with same settings as when it was created
            Response.Cookies.Delete(
                "auth_token",
                new CookieOptions
                {
                    HttpOnly = true,
                    Secure = isSecure,
                    SameSite = sameSiteMode,
                }
            );

            return Ok(new { message = "Logged out successfully" });
        }
    }
}
