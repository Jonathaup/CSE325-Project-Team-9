using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using RecipeManager.Api.Data;
using RecipeManager.Api.Services;

var builder = WebApplication.CreateBuilder(args);

// Honor dynamic PORT injected by cloud platforms such as Render
var port = Environment.GetEnvironmentVariable("PORT");
if (!string.IsNullOrWhiteSpace(port))
{
    builder.WebHost.UseUrls($"http://0.0.0.0:{port}");
}

// ==========================================
// 1. Controllers & OpenAPI / Swagger
// ==========================================
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Recipe Manager API",
        Version = "v1",
        Description = "RESTful Web API for Recipe Manager (ASP.NET Core 9 + TiDB Cloud MySQL + JWT Auth)"
    });

    var jwtSecurityScheme = new OpenApiSecurityScheme
    {
        BearerFormat = "JWT",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        Scheme = JwtBearerDefaults.AuthenticationScheme,
        Description = "Paste your JWT Bearer token below (without the 'Bearer ' prefix).",
        Reference = new OpenApiReference
        {
            Id = JwtBearerDefaults.AuthenticationScheme,
            Type = ReferenceType.SecurityScheme
        }
    };

    options.AddSecurityDefinition(jwtSecurityScheme.Reference.Id, jwtSecurityScheme);
    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        { jwtSecurityScheme, Array.Empty<string>() }
    });
});

// ==========================================
// 2. CORS Configuration for Angular SPA
// ==========================================
var configuredOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
    ?? Array.Empty<string>();

var envOriginsRaw = builder.Configuration["CORS_ALLOWED_ORIGINS"]
    ?? builder.Configuration["FRONTEND_URL"]
    ?? string.Empty;

var envOrigins = envOriginsRaw
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

var allowedOrigins = configuredOrigins
    .Concat(envOrigins)
    .Select(o => o.Trim().TrimEnd('/'))
    .Where(o => !string.IsNullOrWhiteSpace(o))
    .Distinct(StringComparer.OrdinalIgnoreCase)
    .ToArray();

builder.Services.AddCors(options =>
{
    options.AddPolicy("AngularClient", policy =>
    {
        policy.SetIsOriginAllowed(origin =>
            {
                var normalizedOrigin = origin.Trim().TrimEnd('/');
                if (allowedOrigins.Contains(normalizedOrigin, StringComparer.OrdinalIgnoreCase))
                {
                    return true;
                }

                if (builder.Environment.IsDevelopment()
                    && Uri.TryCreate(normalizedOrigin, UriKind.Absolute, out var uri)
                    && (uri.Host.Equals("localhost", StringComparison.OrdinalIgnoreCase)
                        || uri.Host.Equals("127.0.0.1", StringComparison.OrdinalIgnoreCase)))
                {
                    return true;
                }

                return false;
            })
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

// ==========================================
// 3. Database Persistence (TiDB Cloud MySQL + Local Dev Fallback)
// ==========================================
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? "Data Source=recipe_manager_dev.db";

var isMySqlConnection = connectionString.Contains("Server=", StringComparison.OrdinalIgnoreCase)
    || connectionString.Contains("Host=", StringComparison.OrdinalIgnoreCase);

builder.Services.AddDbContext<ApplicationDbContext>(options =>
{
    if (isMySqlConnection)
    {
        // TiDB Cloud Serverless reports MySQL 8.0.11 compatibility
        var tidbVersion = new MySqlServerVersion(new Version(8, 0, 11));
        options.UseMySql(connectionString, tidbVersion, mysqlOptions =>
        {
            mysqlOptions.EnableRetryOnFailure(
                maxRetryCount: 3,
                maxRetryDelay: TimeSpan.FromSeconds(5),
                errorNumbersToAdd: null);
        });
    }
    else
    {
        options.UseSqlite(connectionString);
    }
});

// ==========================================
// 4. Stateless JWT Bearer Authentication
// ==========================================
var jwtKey = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException("JWT signing key ('Jwt:Key') must be configured.");
var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "RecipeManager.Api";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "RecipeManager.Client";

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtIssuer,
            ValidAudience = jwtAudience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ClockSkew = TimeSpan.FromMinutes(1)
        };
    });

builder.Services.AddAuthorization();

// ==========================================
// 5. Domain Application Services
// ==========================================
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IRecipeService, RecipeService>();
builder.Services.AddScoped<IShoppingListService, ShoppingListService>();

var app = builder.Build();

// ==========================================
// 6. Database Initialization / Migrations
// ==========================================
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();

    if (isMySqlConnection)
    {
        var hasPlaceholder = connectionString.Contains("<", StringComparison.Ordinal);
        if (!hasPlaceholder)
        {
            logger.LogInformation("Applying EF Core MySQL migrations to TiDB Cloud...");
            db.Database.Migrate();
        }
        else
        {
            logger.LogWarning("TiDB Cloud connection string contains placeholder tokens. Configure real credentials via User Secrets or environment variables.");
        }
    }
    else
    {
        db.Database.EnsureCreated();
    }
}

// ==========================================
// 7. HTTP Request Pipeline
// ==========================================
app.UseSwagger();
app.UseSwaggerUI(options =>
{
    options.SwaggerEndpoint("/swagger/v1/swagger.json", "Recipe Manager API v1");
});

var webRootPath = app.Environment.WebRootPath
    ?? Path.Combine(app.Environment.ContentRootPath, "wwwroot");
var hasBundledSpa = File.Exists(Path.Combine(webRootPath, "index.html"));

if (hasBundledSpa)
{
    app.UseDefaultFiles();
    app.UseStaticFiles();
}

app.UseCors("AngularClient");

app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/api/health", () => Results.Ok(new
{
    status = "healthy",
    provider = isMySqlConnection ? "MySQL (TiDB Cloud)" : "SQLite (Local Development)",
    timestamp = DateTime.UtcNow
})).AllowAnonymous();

app.MapControllers();

if (hasBundledSpa)
{
    // Return JSON 404 for unknown /api/* endpoints instead of falling back to index.html
    app.Map("/api/{**slug}", () => Results.NotFound(new { message = "API endpoint not found." }))
        .ExcludeFromDescription();

    // Serve Angular index.html for all client-side SPA routes (/login, /recipes, /shopping-list, etc.)
    app.MapFallbackToFile("index.html");
}
else
{
    app.MapGet("/", () => Results.Redirect("/swagger")).ExcludeFromDescription();
}

app.Run();
