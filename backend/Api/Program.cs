using System.Text;
using Api.Data;
using Api.Infrastructure;
using Api.Middleware;
using Api.Repositories;
using Api.Repositories.Interfaces;
using Api.Services.Implementations;
using Api.Services.Interfaces;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ApiExplorer;
using Microsoft.AspNetCore.Mvc.Versioning;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerGen;

var builder = WebApplication.CreateBuilder(args);

if (builder.Environment.IsDevelopment() && string.IsNullOrWhiteSpace(builder.Configuration["GEMINI_API_KEY"]))
{
    var googleKeyFile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),
        ".config", "portfolio", "gemini.key");
    if (File.Exists(googleKeyFile)) builder.Configuration["GEMINI_API_KEY"] = File.ReadAllText(googleKeyFile).Trim();
}

// Local development only. Never include provider credentials in client builds.
if (builder.Environment.IsDevelopment() && string.IsNullOrWhiteSpace(builder.Configuration["OPENCODE_API_KEY"]))
{
    var keyFile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),
        ".config", "portfolio", "arcanaverse.key");
    if (File.Exists(keyFile)) builder.Configuration["OPENCODE_API_KEY"] = File.ReadAllText(keyFile).Trim();
}


// Print the current environment for debugging
Console.WriteLine($"Current environment: {builder.Environment.EnvironmentName}");

// Add services to the container.
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();

// Configure Kestrel to allow synchronous I/O operations
builder.Services.Configure<IISServerOptions>(options => {
    options.AllowSynchronousIO = true;
});
builder.WebHost.ConfigureKestrel(options => {
    options.AllowSynchronousIO = true;
});

// Add Authorization services but don't set a fallback policy
builder.Services.AddAuthorization();

// Configure API Versioning
builder.Services.AddApiVersioning(options =>
{
    options.DefaultApiVersion = new ApiVersion(1, 0);
    options.AssumeDefaultVersionWhenUnspecified = true;
    options.ReportApiVersions = true;
    options.ApiVersionReader = ApiVersionReader.Combine(
        new UrlSegmentApiVersionReader(),
        new HeaderApiVersionReader("X-Api-Version"),
        new QueryStringApiVersionReader("api-version")
    );
});

// Configure API Version Explorer
builder.Services.AddVersionedApiExplorer(options =>
{
    options.GroupNameFormat = "'v'VVV";
    options.SubstituteApiVersionInUrl = true;
});

// Register Swagger configuration options (must be done BEFORE AddSwaggerGen)
builder.Services.AddTransient<IConfigureOptions<SwaggerGenOptions>>(serviceProvider =>
{
    var apiVersionDescriptionProvider =
        serviceProvider.GetRequiredService<IApiVersionDescriptionProvider>();

    return new ConfigureSwaggerOptions(apiVersionDescriptionProvider);
});

// Configure Swagger with JWT support and versioning
builder.Services.AddSwaggerGen(c =>
{
    // Use the request origin for both localhost and HTTPS deployments.
    c.AddServer(new OpenApiServer { Url = "/" });

    // Configure JWT authentication in Swagger
    c.AddSecurityDefinition(
        "Bearer",
        new OpenApiSecurityScheme
        {
            Description = "JWT Authorization header using the Bearer scheme",
            Name = "Authorization",
            In = ParameterLocation.Header,
            Type = SecuritySchemeType.ApiKey,
            Scheme = "Bearer",
        }
    );
    c.AddSecurityRequirement(
        new OpenApiSecurityRequirement
        {
            {
                new OpenApiSecurityScheme
                {
                    Reference = new OpenApiReference
                    {
                        Type = ReferenceType.SecurityScheme,
                        Id = "Bearer",
                    },
                },
                Array.Empty<string>()
            },
        }
    );

    // Apply the versioning configuration to Swagger
    c.OperationFilter<SwaggerDefaultValues>();
});

// Configure SQL Server with Entity Framework Core
if (builder.Environment.IsDevelopment())
{
    // Local debugging → use the in-memory store
    builder.Services.AddDbContext<ApplicationDbContext>(options =>
        options.UseInMemoryDatabase("InMemoryDb")
    );
    Console.WriteLine("Using In-Memory Database for Development");
}
else
{
    // Production environment → use the real SQL Server on RDS
    var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
    if (string.IsNullOrWhiteSpace(connectionString) || builder.Configuration["JwtSettings:Secret"] is not {Length: >= 32} secret || secret.StartsWith("your-") || string.IsNullOrWhiteSpace(builder.Configuration["CorsPolicy:AllowedOrigins:0"]))
        throw new InvalidOperationException("Configure database, JWT secret and allowed HTTPS origin.");
    if (builder.Configuration["DatabaseProvider"] == "Sqlite")
        builder.Services.AddDbContext<ApplicationDbContext>(opts => opts.UseSqlite(connectionString));
    else
    builder.Services.AddDbContext<ApplicationDbContext>(opts =>
        opts.UseSqlServer(connectionString)
    );
}

// Register repositories
builder.Services.AddScoped(typeof(IRepository<>), typeof(GenericRepository<>));
builder.Services.AddScoped<IUserRepository, UserRepository>();
builder.Services.AddScoped<ICardRepository, CardRepository>();
builder.Services.AddScoped<IThemeRepository, ThemeRepository>();
builder.Services.AddScoped<IFortuneRepository, FortuneRepository>();
builder.Services.AddScoped<IDailyFortuneRepository, DailyFortuneRepository>();

// Register services
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<ICardService, CardService>();
builder.Services.AddScoped<IThemeService, ThemeService>();
builder.Services.AddScoped<IFortuneService, FortuneService>();
builder.Services.AddScoped<IDailyFortuneService, DailyFortuneService>();
builder.Services.AddHttpClient("model-stream");
builder.Services.AddSingleton<Showcase.ModelStream>();
builder.Services.AddSingleton<IOpenAIClient, OpenAIClient>();

// Register Firebase Auth Service
builder.Services.AddSingleton<IFirebaseAuthService, FirebaseAuthService>();

// Configure JWT Authentication
builder
    .Services.AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultScheme = JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(options =>
    {
        // Don't authenticate requests to Swagger endpoints
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                if (context.Request.Path.StartsWithSegments("/swagger"))
                {
                    context.Token = null;
                    return Task.CompletedTask;
                }

                // Check for token in cookies
                if (
                    string.IsNullOrEmpty(context.Token)
                    && context.Request.Cookies.TryGetValue("auth_token", out var token)
                )
                {
                    context.Token = token;
                }

                return Task.CompletedTask;
            },
            OnChallenge = context =>
            {
                // Skip challenge for Swagger requests
                if (context.Request.Path.StartsWithSegments("/swagger"))
                {
                    context.HandleResponse();
                    return Task.CompletedTask;
                }
                return Task.CompletedTask;
            },
        };

        // Enable Swagger token passing
        options.SaveToken = true;
        options.RequireHttpsMetadata = !builder.Environment.IsDevelopment(); // Allow testing without HTTPS

        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["JwtSettings:Issuer"] ?? "your-issuer",
            ValidAudience = builder.Configuration["JwtSettings:Audience"] ?? "your-audience",
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(
                    builder.Configuration["JwtSettings:Secret"]
                        ?? "your-secret-key-here-must-be-at-least-32-chars"
                )
            ),
        };
    });

// Configure CORS
builder.Services.AddCors(options =>
{
    var allowedOrigins =
        builder.Configuration.GetSection("CorsPolicy:AllowedOrigins").Get<string[]>()
        ?? new[] { "http://localhost:3000" };

    options.AddPolicy(
        "AllowAll",
        corsBuilder =>
        {
            corsBuilder
                .WithOrigins(allowedOrigins)
                .AllowAnyMethod()
                .AllowAnyHeader()
                .AllowCredentials(); // This is needed for cookies
        }
    );
});

var app = builder.Build();
if (!app.Environment.IsDevelopment() && app.Configuration["TrustedProxy"] is string proxy)
{
    var options = new ForwardedHeadersOptions
    {
        ForwardedHeaders = Microsoft.AspNetCore.HttpOverrides.ForwardedHeaders.XForwardedFor |
            Microsoft.AspNetCore.HttpOverrides.ForwardedHeaders.XForwardedProto,
        ForwardLimit = 1
    };
    options.KnownProxies.Add(System.Net.IPAddress.Parse(proxy));
    app.UseForwardedHeaders(options);
}
// HealthController owns /healthz.

// IMPORTANT: Position CORS middleware at the beginning of the pipeline
app.UseCors("AllowAll");

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    // Make Swagger available only in development environment
    app.UseSwagger(c =>
    {
        c.SerializeAsV2 = false;
    });

    app.UseSwaggerUI(options =>
    {
        // Get API version provider from service provider
        var provider = app.Services.GetRequiredService<IApiVersionDescriptionProvider>();

        // Build a swagger endpoint for each API version
        foreach (var description in provider.ApiVersionDescriptions)
        {
            options.SwaggerEndpoint(
                $"/swagger/{description.GroupName}/swagger.json",
                $"API {description.GroupName.ToUpperInvariant()}"
            );
        }

        // Configure Swagger UI options
        options.RoutePrefix = "swagger";
        options.DocExpansion(Swashbuckle.AspNetCore.SwaggerUI.DocExpansion.List);
        options.DefaultModelsExpandDepth(-1); // Hide models
        options.EnableTryItOutByDefault();
        options.EnableDeepLinking();
        options.DisplayRequestDuration();
    });
}
else
{
    // In production, use a global exception handler
    app.UseExceptionHandler("/error");
}

// Add global exception handling middleware
app.UseGlobalExceptionMiddleware();

// Per-IP rate limit for sign-in endpoints so guest accounts cannot be created without bound.
app.UseMiddleware<AuthRateLimiterMiddleware>();

// Only use HTTPS redirection in production
if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

// Order matters for authentication/authorization middleware
app.UseAuthentication();
app.UseAuthorization();

if (!app.Environment.IsDevelopment())
{
    var gate = new object();
    var dir = app.Configuration["UsageDir"] ?? Path.Combine(AppContext.BaseDirectory, "usage");
    Directory.CreateDirectory(dir);
    app.Use(async (ctx, next) =>
    {
        var path = ctx.Request.Path;
        if (HttpMethods.IsPost(ctx.Request.Method) && path.StartsWithSegments("/api/v1/Fortunes"))
        {
            if (ctx.User.Identity?.IsAuthenticated != true) {ctx.Response.StatusCode=401; return;}
            if (!Showcase.ModelStream.HasGoogle(app.Configuration) && string.IsNullOrWhiteSpace(app.Configuration["OPENCODE_API_KEY"]) &&
                string.IsNullOrWhiteSpace(app.Configuration["ExternalServices:OpenAI:ApiKey"]))
            {
                ctx.Response.StatusCode = StatusCodes.Status503ServiceUnavailable;
                await ctx.Response.WriteAsJsonAsync(new {code="inference_unavailable"});
                return;
            }
            var stamp = DateTime.UtcNow.ToString("yyyyMMdd");
            var file = Path.Combine(dir, stamp+".txt");
            var ip = Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(
                Encoding.UTF8.GetBytes(stamp+"|"+ctx.Connection.RemoteIpAddress)));
            lock (gate)
            {
                var rows = File.Exists(file) ? File.ReadAllLines(file) : Array.Empty<string>();
                if (rows.Length >= app.Configuration.GetValue("UsageTotal",200) ||
                    rows.Count(row => row == ip) >= app.Configuration.GetValue("UsagePerIp",10))
                {ctx.Response.StatusCode=429; return;}
                File.AppendAllLines(file,new[]{ip});
            }
        }
        await next(ctx);
    });
}
app.MapControllers();

// Ensure database is created and migrations are applied
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    if (db.Database.IsSqlServer()) db.Database.Migrate();
    else db.Database.EnsureCreated();
    DbInitializer.InitializeData(db); // Changed from DbInitialiser to DbInitializer
}

app.Run();
