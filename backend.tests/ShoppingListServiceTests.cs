using RecipeManager.Api.DTOs;
using RecipeManager.Api.Models;
using RecipeManager.Api.Services;

namespace RecipeManager.Api.Tests;

public class ShoppingListServiceTests
{
    [Fact]
    public async Task AddItemAsync_MergesQuantity_WhenUncheckedItemMatchesNameAndUnitCaseInsensitively()
    {
        using var db = new SqliteTestDatabase();
        var user = await db.SeedUserAsync();
        var service = new ShoppingListService(db.Context);

        await service.AddItemAsync(user.Id, new CreateShoppingListItemDto
        {
            Name = "Fresh Garlic",
            Quantity = 2,
            Unit = "cloves"
        });

        var merged = await service.AddItemAsync(user.Id, new CreateShoppingListItemDto
        {
            Name = "fresh garlic",
            Quantity = 3.5,
            Unit = "CLOVES"
        });

        var allItems = await service.GetItemsAsync(user.Id);
        Assert.Single(allItems);
        Assert.Equal(5.5, merged.Quantity);
    }

    [Fact]
    public async Task AddFromRecipeAsync_AggregatesRepeatedExports_AndRecordsSourceRecipeProvenance()
    {
        using var db = new SqliteTestDatabase();
        var user = await db.SeedUserAsync();

        var recipe = new Recipe
        {
            Title = "Garlic Herb Salmon",
            Steps = "Roast at 200C for 15 minutes.",
            OwnerUserId = user.Id,
            CategoryId = 3,
            Ingredients = new List<Ingredient>
            {
                new() { Name = "Salmon fillets", Quantity = 4, Unit = "pcs" },
                new() { Name = "Garlic", Quantity = 3, Unit = "cloves" }
            }
        };
        db.Context.Recipes.Add(recipe);
        await db.Context.SaveChangesAsync();

        var service = new ShoppingListService(db.Context);

        await service.AddFromRecipeAsync(user.Id, recipe.Id);
        var secondExport = await service.AddFromRecipeAsync(user.Id, recipe.Id);

        Assert.NotNull(secondExport);
        Assert.Equal(2, secondExport!.Count);

        var garlic = Assert.Single(secondExport, i => i.Name == "Garlic");
        Assert.Equal(6, garlic.Quantity);
        Assert.Equal("cloves", garlic.Unit);
        Assert.Equal(recipe.Id, garlic.SourceRecipeId);
        Assert.Equal("Garlic Herb Salmon", garlic.SourceRecipeTitle);

        var salmon = Assert.Single(secondExport, i => i.Name == "Salmon fillets");
        Assert.Equal(8, salmon.Quantity);
    }

    [Fact]
    public async Task ToggleCheckedAsync_And_ClearCheckedAsync_RemovesOnlyCompletedItemsForOwner()
    {
        using var db = new SqliteTestDatabase();
        var owner = await db.SeedUserAsync("owner@example.com", "Owner");
        var otherUser = await db.SeedUserAsync("other@example.com", "Other");
        var service = new ShoppingListService(db.Context);

        var item1 = await service.AddItemAsync(owner.Id, new CreateShoppingListItemDto { Name = "Milk", Quantity = 1, Unit = "L" });
        await service.AddItemAsync(owner.Id, new CreateShoppingListItemDto { Name = "Eggs", Quantity = 12, Unit = "pcs" });

        var otherItem = await service.AddItemAsync(otherUser.Id, new CreateShoppingListItemDto { Name = "Butter", Quantity = 1, Unit = "pack" });
        await service.ToggleCheckedAsync(otherUser.Id, otherItem.Id);

        var toggled = await service.ToggleCheckedAsync(owner.Id, item1.Id);
        Assert.NotNull(toggled);
        Assert.True(toggled!.IsChecked);

        var deletedCount = await service.ClearCheckedAsync(owner.Id);
        Assert.Equal(1, deletedCount);

        var remainingOwnerItems = await service.GetItemsAsync(owner.Id);
        Assert.Single(remainingOwnerItems);
        Assert.Equal("Eggs", remainingOwnerItems[0].Name);

        // Other user's checked item must remain untouched
        var remainingOtherItems = await service.GetItemsAsync(otherUser.Id);
        Assert.Single(remainingOtherItems);
    }

    [Fact]
    public async Task AddFromRecipeAsync_ReturnsNull_WhenRecipeBelongsToDifferentUser()
    {
        using var db = new SqliteTestDatabase();
        var owner = await db.SeedUserAsync("chef1@example.com", "Chef 1");
        var intruder = await db.SeedUserAsync("chef2@example.com", "Chef 2");

        var privateRecipe = new Recipe
        {
            Title = "Secret Sauce",
            Steps = "Simmer gently.",
            OwnerUserId = owner.Id,
            Ingredients = new List<Ingredient> { new() { Name = "Tomatoes", Quantity = 4, Unit = "pcs" } }
        };
        db.Context.Recipes.Add(privateRecipe);
        await db.Context.SaveChangesAsync();

        var service = new ShoppingListService(db.Context);
        var result = await service.AddFromRecipeAsync(intruder.Id, privateRecipe.Id);

        Assert.Null(result);
        Assert.Empty(await service.GetItemsAsync(intruder.Id));
    }
}
