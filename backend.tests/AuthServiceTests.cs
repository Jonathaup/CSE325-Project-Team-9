using Microsoft.Extensions.Configuration;
using RecipeManager.Api.DTOs;
using RecipeManager.Api.Services;

namespace RecipeManager.Api.Tests;

public class AuthServiceTests
{
    private static IConfiguration CreateTestJwtConfig() =>
        new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:Key"] = "UnitTestOnly_JwtSigningSecretKey_Min32Characters!",
                ["Jwt:Issuer"] = "RecipeManager.Api",
                ["Jwt:Audience"] = "RecipeManager.Client",
                ["Jwt:ExpirationMinutes"] = "60"
            })
            .Build();

    [Fact]
    public async Task RegisterAsync_HashesPassword_IssuesJwt_AndRejectsDuplicateEmailCaseInsensitively()
    {
        using var db = new SqliteTestDatabase();
        var service = new AuthService(db.Context, CreateTestJwtConfig());

        var response = await service.RegisterAsync(new RegisterRequestDto
        {
            Email = "  Chef.Marco@Example.com ",
            DisplayName = "Chef Marco",
            Password = "StrongPassword123!"
        });

        Assert.False(string.IsNullOrWhiteSpace(response.Token));
        Assert.Equal("chef.marco@example.com", response.User.Email);

        var storedUser = db.Context.Users.Single();
        Assert.NotEqual("StrongPassword123!", storedUser.PasswordHash);

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            service.RegisterAsync(new RegisterRequestDto
            {
                Email = "CHEF.MARCO@example.com",
                DisplayName = "Duplicate",
                Password = "AnotherPassword123!"
            }));
    }

    [Fact]
    public async Task LoginAsync_ReturnsTokenForValidPassword_AndNullForInvalidCredentials()
    {
        using var db = new SqliteTestDatabase();
        var service = new AuthService(db.Context, CreateTestJwtConfig());

        await service.RegisterAsync(new RegisterRequestDto
        {
            Email = "lucia@example.com",
            DisplayName = "Chef Lucia",
            Password = "CorrectPassword123!"
        });

        var validLogin = await service.LoginAsync(new LoginRequestDto
        {
            Email = "LUCIA@example.com",
            Password = "CorrectPassword123!"
        });
        Assert.NotNull(validLogin);
        Assert.False(string.IsNullOrWhiteSpace(validLogin!.Token));

        var wrongPassword = await service.LoginAsync(new LoginRequestDto
        {
            Email = "lucia@example.com",
            Password = "WrongPassword!"
        });
        Assert.Null(wrongPassword);
    }
}
