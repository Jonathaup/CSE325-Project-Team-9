using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.Configuration;

namespace RecipeManager.Api.Data;

/// <summary>
/// Loads configuration (including User Secrets and environment variables) for EF Core CLI
/// commands like 'dotnet ef database update', falling back to a TiDB-compatible placeholder
/// when generating migrations offline.
/// </summary>
public class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<ApplicationDbContext>
{
    public ApplicationDbContext CreateDbContext(string[] args)
    {
        var configuration = new ConfigurationBuilder()
            .SetBasePath(Directory.GetCurrentDirectory())
            .AddJsonFile("appsettings.json", optional: true)
            .AddJsonFile("appsettings.Development.json", optional: true)
            .AddUserSecrets<Program>(optional: true)
            .AddEnvironmentVariables()
            .Build();

        var configuredConn = configuration.GetConnectionString("DefaultConnection");
        var isRealMySql = !string.IsNullOrWhiteSpace(configuredConn)
            && (configuredConn.Contains("Server=", StringComparison.OrdinalIgnoreCase)
                || configuredConn.Contains("Host=", StringComparison.OrdinalIgnoreCase))
            && !configuredConn.Contains("<", StringComparison.Ordinal);

        var connectionString = isRealMySql
            ? configuredConn!
            : "Server=localhost;Port=4000;Database=recipe_manager;Uid=design_user;Pwd=design_pwd;SslMode=VerifyFull;";

        var optionsBuilder = new DbContextOptionsBuilder<ApplicationDbContext>();
        var tidbServerVersion = new MySqlServerVersion(new Version(8, 0, 11));
        optionsBuilder.UseMySql(connectionString, tidbServerVersion);

        return new ApplicationDbContext(optionsBuilder.Options);
    }
}
