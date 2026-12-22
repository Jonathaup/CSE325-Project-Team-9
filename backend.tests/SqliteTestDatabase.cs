using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using RecipeManager.Api.Data;
using RecipeManager.Api.Models;

namespace RecipeManager.Api.Tests;

/// <summary>
/// Creates an isolated relational SQLite in-memory ApplicationDbContext per test,
/// enforcing real SQL queries, foreign-key constraints, and seeded Categories.
/// </summary>
public sealed class SqliteTestDatabase : IDisposable
{
    private readonly SqliteConnection _connection;
    public ApplicationDbContext Context { get; }

    public SqliteTestDatabase()
    {
        _connection = new SqliteConnection("Data Source=:memory:");
        _connection.Open();

        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseSqlite(_connection)
            .Options;

        Context = new ApplicationDbContext(options);
        Context.Database.EnsureCreated();
    }

    public async Task<User> SeedUserAsync(string email = "chef@example.com", string displayName = "Chef Elena")
    {
        var user = new User
        {
            Email = email,
            DisplayName = displayName,
            PasswordHash = "hashed-placeholder",
            CreatedAt = DateTime.UtcNow
        };

        Context.Users.Add(user);
        await Context.SaveChangesAsync();
        return user;
    }

    public void Dispose()
    {
        Context.Dispose();
        _connection.Dispose();
    }
}
