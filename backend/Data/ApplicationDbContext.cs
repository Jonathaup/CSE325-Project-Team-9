using Microsoft.EntityFrameworkCore;
using RecipeManager.Api.Models;

namespace RecipeManager.Api.Data;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Recipe> Recipes => Set<Recipe>();
    public DbSet<Ingredient> Ingredients => Set<Ingredient>();
    public DbSet<ShoppingListItem> ShoppingListItems => Set<ShoppingListItem>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasIndex(u => u.Email).IsUnique();
        });

        modelBuilder.Entity<Category>(entity =>
        {
            entity.HasIndex(c => c.Slug).IsUnique();
            entity.HasData(
                new Category { Id = 1, Name = "Breakfast", Slug = "breakfast", Icon = "bi-sunrise" },
                new Category { Id = 2, Name = "Lunch", Slug = "lunch", Icon = "bi-brightness-high" },
                new Category { Id = 3, Name = "Dinner", Slug = "dinner", Icon = "bi-moon-stars" },
                new Category { Id = 4, Name = "Dessert", Slug = "dessert", Icon = "bi-cake2" },
                new Category { Id = 5, Name = "Snack", Slug = "snack", Icon = "bi-apple" },
                new Category { Id = 6, Name = "Beverage", Slug = "beverage", Icon = "bi-cup-straw" },
                new Category { Id = 7, Name = "Quick & Easy", Slug = "quick-and-easy", Icon = "bi-lightning-charge" }
            );
        });

        modelBuilder.Entity<Recipe>(entity =>
        {
            entity.HasIndex(r => r.OwnerUserId);
            entity.HasIndex(r => r.CategoryId);

            entity.HasOne(r => r.Owner)
                .WithMany(u => u.Recipes)
                .HasForeignKey(r => r.OwnerUserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(r => r.Category)
                .WithMany(c => c.Recipes)
                .HasForeignKey(r => r.CategoryId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<Ingredient>(entity =>
        {
            entity.HasOne(i => i.Recipe)
                .WithMany(r => r.Ingredients)
                .HasForeignKey(i => i.RecipeId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<ShoppingListItem>(entity =>
        {
            entity.HasIndex(s => s.UserId);

            entity.HasOne(s => s.User)
                .WithMany(u => u.ShoppingListItems)
                .HasForeignKey(s => s.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
