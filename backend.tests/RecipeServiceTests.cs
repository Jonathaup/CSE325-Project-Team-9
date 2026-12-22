using RecipeManager.Api.DTOs;
using RecipeManager.Api.Services;

namespace RecipeManager.Api.Tests;

public class RecipeServiceTests
{
    [Fact]
    public async Task GetAllForUserAsync_IsolatesRecipesByOwnerUserId()
    {
        using var db = new SqliteTestDatabase();
        var userA = await db.SeedUserAsync("a@example.com", "Chef A");
        var userB = await db.SeedUserAsync("b@example.com", "Chef B");
        var service = new RecipeService(db.Context);

        await service.CreateAsync(userA.Id, new SaveRecipeRequestDto
        {
            Title = "Chef A Tacos",
            Steps = "Warm tortillas and serve.",
            Servings = 2,
            CategoryId = 3,
            Ingredients = new List<IngredientInputDto> { new() { Name = "Tortillas", Quantity = 4, Unit = "pcs" } }
        });

        await service.CreateAsync(userB.Id, new SaveRecipeRequestDto
        {
            Title = "Chef B Pasta",
            Steps = "Boil pasta until al dente.",
            Servings = 2,
            CategoryId = 3,
            Ingredients = new List<IngredientInputDto> { new() { Name = "Spaghetti", Quantity = 200, Unit = "g" } }
        });

        var listA = await service.GetAllForUserAsync(userA.Id, search: null, categoryId: null);
        Assert.Single(listA);
        Assert.Equal("Chef A Tacos", listA[0].Title);
    }

    [Fact]
    public async Task GetAllForUserAsync_FiltersByCategory_AndSearchesChildIngredientNames()
    {
        using var db = new SqliteTestDatabase();
        var user = await db.SeedUserAsync();
        var service = new RecipeService(db.Context);

        await service.CreateAsync(user.Id, new SaveRecipeRequestDto
        {
            Title = "Morning Oatmeal",
            Steps = "Simmer oats with milk and cinnamon.",
            Servings = 1,
            CategoryId = 1, // Breakfast
            Ingredients = new List<IngredientInputDto> { new() { Name = "Rolled oats", Quantity = 1, Unit = "cup" } }
        });

        await service.CreateAsync(user.Id, new SaveRecipeRequestDto
        {
            Title = "Pan-Seared Chicken",
            Steps = "Sear chicken with rosemary and crushed garlic.",
            Servings = 2,
            CategoryId = 3, // Dinner
            Ingredients = new List<IngredientInputDto>
            {
                new() { Name = "Chicken breast", Quantity = 2, Unit = "pcs" },
                new() { Name = "Roasted garlic", Quantity = 4, Unit = "cloves" }
            }
        });

        var dinnerWithGarlic = await service.GetAllForUserAsync(user.Id, search: "GARLIC", categoryId: 3);
        Assert.Single(dinnerWithGarlic);
        Assert.Equal("Pan-Seared Chicken", dinnerWithGarlic[0].Title);
        Assert.Equal("Dinner", dinnerWithGarlic[0].CategoryName);

        var breakfastWithGarlic = await service.GetAllForUserAsync(user.Id, search: "garlic", categoryId: 1);
        Assert.Empty(breakfastWithGarlic);
    }

    [Fact]
    public async Task UpdateAsync_ReplacesIngredients_AndBlocksNonOwnerUpdates()
    {
        using var db = new SqliteTestDatabase();
        var owner = await db.SeedUserAsync("owner@example.com", "Owner");
        var other = await db.SeedUserAsync("other@example.com", "Other");
        var service = new RecipeService(db.Context);

        var created = await service.CreateAsync(owner.Id, new SaveRecipeRequestDto
        {
            Title = "Simple Salad",
            Steps = "Toss greens with dressing.",
            Servings = 2,
            CategoryId = 2,
            Ingredients = new List<IngredientInputDto>
            {
                new() { Name = "Lettuce", Quantity = 1, Unit = "head" },
                new() { Name = "Croutons", Quantity = 0.5, Unit = "cup" }
            }
        });

        var updatePayload = new SaveRecipeRequestDto
        {
            Title = "Mediterranean Salad",
            Steps = "Toss greens with feta and olives.",
            Servings = 4,
            CategoryId = 2,
            Ingredients = new List<IngredientInputDto>
            {
                new() { Name = "Romaine", Quantity = 1, Unit = "head" },
                new() { Name = "Feta cheese", Quantity = 100, Unit = "g" },
                new() { Name = "Kalamata olives", Quantity = 12, Unit = "pcs" }
            }
        };

        // Non-owner update attempt must return null
        var unauthorizedUpdate = await service.UpdateAsync(other.Id, created.Id, updatePayload);
        Assert.Null(unauthorizedUpdate);

        // Owner update replaces ingredient list cleanly
        var updated = await service.UpdateAsync(owner.Id, created.Id, updatePayload);
        Assert.NotNull(updated);
        Assert.Equal("Mediterranean Salad", updated!.Title);
        Assert.Equal(4, updated.Servings);
        Assert.Equal(3, updated.Ingredients.Count);
        Assert.DoesNotContain(updated.Ingredients, i => i.Name == "Croutons");
    }

    [Fact]
    public async Task CreateAsync_ThrowsArgumentException_WhenCategoryIdDoesNotExist()
    {
        using var db = new SqliteTestDatabase();
        var user = await db.SeedUserAsync();
        var service = new RecipeService(db.Context);

        await Assert.ThrowsAsync<ArgumentException>(() =>
            service.CreateAsync(user.Id, new SaveRecipeRequestDto
            {
                Title = "Invalid Category Dish",
                Steps = "Mix and bake.",
                Servings = 2,
                CategoryId = 9999,
                Ingredients = new List<IngredientInputDto> { new() { Name = "Flour", Quantity = 1, Unit = "cup" } }
            }));
    }
}
