using Microsoft.EntityFrameworkCore;
using RecipeManager.Api.Data;
using RecipeManager.Api.DTOs;
using RecipeManager.Api.Models;

namespace RecipeManager.Api.Services;

public interface IShoppingListService
{
    Task<List<ShoppingListItemDto>> GetItemsAsync(int userId);
    Task<ShoppingListItemDto> AddItemAsync(int userId, CreateShoppingListItemDto request);
    Task<ShoppingListItemDto?> UpdateItemAsync(int userId, int itemId, UpdateShoppingListItemDto request);
    Task<ShoppingListItemDto?> ToggleCheckedAsync(int userId, int itemId);
    Task<bool> DeleteItemAsync(int userId, int itemId);
    Task<int> ClearCheckedAsync(int userId);
    Task<List<ShoppingListItemDto>?> AddFromRecipeAsync(int userId, int recipeId);
}

public class ShoppingListService : IShoppingListService
{
    private readonly ApplicationDbContext _db;

    public ShoppingListService(ApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<List<ShoppingListItemDto>> GetItemsAsync(int userId)
    {
        var items = await _db.ShoppingListItems
            .AsNoTracking()
            .Where(s => s.UserId == userId)
            .OrderBy(s => s.IsChecked)
            .ThenByDescending(s => s.CreatedAt)
            .ToListAsync();

        return items.Select(MapDto).ToList();
    }

    public async Task<ShoppingListItemDto> AddItemAsync(int userId, CreateShoppingListItemDto request)
    {
        var trimmedName = request.Name.Trim();
        var trimmedUnit = request.Unit?.Trim() ?? string.Empty;

        var existingUnchecked = await FindMatchingUncheckedAsync(userId, trimmedName, trimmedUnit);
        if (existingUnchecked != null)
        {
            existingUnchecked.Quantity = Math.Round(existingUnchecked.Quantity + request.Quantity, 2);
            await _db.SaveChangesAsync();
            return MapDto(existingUnchecked);
        }

        var item = new ShoppingListItem
        {
            UserId = userId,
            Name = trimmedName,
            Quantity = request.Quantity,
            Unit = trimmedUnit,
            IsChecked = false,
            CreatedAt = DateTime.UtcNow
        };

        _db.ShoppingListItems.Add(item);
        await _db.SaveChangesAsync();
        return MapDto(item);
    }

    public async Task<ShoppingListItemDto?> UpdateItemAsync(int userId, int itemId, UpdateShoppingListItemDto request)
    {
        var item = await _db.ShoppingListItems
            .FirstOrDefaultAsync(s => s.Id == itemId && s.UserId == userId);

        if (item == null)
        {
            return null;
        }

        item.Name = request.Name.Trim();
        item.Quantity = request.Quantity;
        item.Unit = request.Unit?.Trim() ?? string.Empty;
        item.IsChecked = request.IsChecked;

        await _db.SaveChangesAsync();
        return MapDto(item);
    }

    public async Task<ShoppingListItemDto?> ToggleCheckedAsync(int userId, int itemId)
    {
        var item = await _db.ShoppingListItems
            .FirstOrDefaultAsync(s => s.Id == itemId && s.UserId == userId);

        if (item == null)
        {
            return null;
        }

        item.IsChecked = !item.IsChecked;
        await _db.SaveChangesAsync();
        return MapDto(item);
    }

    public async Task<bool> DeleteItemAsync(int userId, int itemId)
    {
        var item = await _db.ShoppingListItems
            .FirstOrDefaultAsync(s => s.Id == itemId && s.UserId == userId);

        if (item == null)
        {
            return false;
        }

        _db.ShoppingListItems.Remove(item);
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<int> ClearCheckedAsync(int userId)
    {
        var checkedItems = await _db.ShoppingListItems
            .Where(s => s.UserId == userId && s.IsChecked)
            .ToListAsync();

        if (checkedItems.Count == 0)
        {
            return 0;
        }

        _db.ShoppingListItems.RemoveRange(checkedItems);
        await _db.SaveChangesAsync();
        return checkedItems.Count;
    }

    public async Task<List<ShoppingListItemDto>?> AddFromRecipeAsync(int userId, int recipeId)
    {
        var recipe = await _db.Recipes
            .AsNoTracking()
            .Include(r => r.Ingredients)
            .FirstOrDefaultAsync(r => r.Id == recipeId && r.OwnerUserId == userId);

        if (recipe == null)
        {
            return null;
        }

        var currentUnchecked = await _db.ShoppingListItems
            .Where(s => s.UserId == userId && !s.IsChecked)
            .ToListAsync();

        foreach (var ing in recipe.Ingredients)
        {
            var name = ing.Name.Trim();
            var unit = ing.Unit?.Trim() ?? string.Empty;

            var match = currentUnchecked.FirstOrDefault(s =>
                string.Equals(s.Name, name, StringComparison.OrdinalIgnoreCase) &&
                string.Equals(s.Unit, unit, StringComparison.OrdinalIgnoreCase));

            if (match != null)
            {
                match.Quantity = Math.Round(match.Quantity + ing.Quantity, 2);
                match.SourceRecipeId ??= recipe.Id;
                match.SourceRecipeTitle ??= recipe.Title;
            }
            else
            {
                var newItem = new ShoppingListItem
                {
                    UserId = userId,
                    Name = name,
                    Quantity = ing.Quantity,
                    Unit = unit,
                    IsChecked = false,
                    SourceRecipeId = recipe.Id,
                    SourceRecipeTitle = recipe.Title,
                    CreatedAt = DateTime.UtcNow
                };
                _db.ShoppingListItems.Add(newItem);
                currentUnchecked.Add(newItem);
            }
        }

        await _db.SaveChangesAsync();
        return await GetItemsAsync(userId);
    }

    private async Task<ShoppingListItem?> FindMatchingUncheckedAsync(int userId, string name, string unit)
    {
        var lowerName = name.ToLowerInvariant();
        var lowerUnit = unit.ToLowerInvariant();

        return await _db.ShoppingListItems
            .FirstOrDefaultAsync(s =>
                s.UserId == userId &&
                !s.IsChecked &&
                s.Name.ToLower() == lowerName &&
                s.Unit.ToLower() == lowerUnit);
    }

    private static ShoppingListItemDto MapDto(ShoppingListItem item) => new()
    {
        Id = item.Id,
        Name = item.Name,
        Quantity = item.Quantity,
        Unit = item.Unit,
        IsChecked = item.IsChecked,
        SourceRecipeId = item.SourceRecipeId,
        SourceRecipeTitle = item.SourceRecipeTitle,
        CreatedAt = item.CreatedAt
    };
}
