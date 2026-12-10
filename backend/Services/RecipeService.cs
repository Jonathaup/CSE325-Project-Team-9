using Microsoft.EntityFrameworkCore;
using RecipeManager.Api.Data;
using RecipeManager.Api.DTOs;
using RecipeManager.Api.Models;

namespace RecipeManager.Api.Services;

public interface IRecipeService
{
    Task<List<RecipeSummaryDto>> GetAllForUserAsync(int userId, string? search, int? categoryId);
    Task<RecipeDetailDto?> GetByIdForUserAsync(int userId, int recipeId);
    Task<RecipeDetailDto> CreateAsync(int userId, SaveRecipeRequestDto request);
    Task<RecipeDetailDto?> UpdateAsync(int userId, int recipeId, SaveRecipeRequestDto request);
    Task<bool> DeleteAsync(int userId, int recipeId);
}

public class RecipeService : IRecipeService
{
    private readonly ApplicationDbContext _db;

    public RecipeService(ApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<List<RecipeSummaryDto>> GetAllForUserAsync(int userId, string? search, int? categoryId)
    {
        var query = _db.Recipes
            .AsNoTracking()
            .Include(r => r.Category)
            .Include(r => r.Ingredients)
            .Where(r => r.OwnerUserId == userId);

        if (categoryId.HasValue && categoryId.Value > 0)
        {
            query = query.Where(r => r.CategoryId == categoryId.Value);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(r =>
                r.Title.ToLower().Contains(term) ||
                r.Description.ToLower().Contains(term) ||
                r.Ingredients.Any(i => i.Name.ToLower().Contains(term)));
        }

        var recipes = await query
            .OrderByDescending(r => r.UpdatedAt)
            .ToListAsync();

        return recipes.Select(r => new RecipeSummaryDto
        {
            Id = r.Id,
            Title = r.Title,
            Description = r.Description,
            PrepTimeMinutes = r.PrepTimeMinutes,
            CookTimeMinutes = r.CookTimeMinutes,
            Servings = r.Servings,
            CategoryId = r.CategoryId,
            CategoryName = r.Category?.Name,
            CategoryIcon = r.Category?.Icon,
            IngredientCount = r.Ingredients.Count,
            UpdatedAt = r.UpdatedAt
        }).ToList();
    }

    public async Task<RecipeDetailDto?> GetByIdForUserAsync(int userId, int recipeId)
    {
        var recipe = await _db.Recipes
            .AsNoTracking()
            .Include(r => r.Category)
            .Include(r => r.Ingredients)
            .FirstOrDefaultAsync(r => r.Id == recipeId && r.OwnerUserId == userId);

        return recipe == null ? null : MapDetail(recipe);
    }

    public async Task<RecipeDetailDto> CreateAsync(int userId, SaveRecipeRequestDto request)
    {
        await ValidateCategoryAsync(request.CategoryId);

        var now = DateTime.UtcNow;
        var recipe = new Recipe
        {
            Title = request.Title.Trim(),
            Description = request.Description?.Trim() ?? string.Empty,
            Steps = request.Steps.Trim(),
            PrepTimeMinutes = request.PrepTimeMinutes,
            CookTimeMinutes = request.CookTimeMinutes,
            Servings = request.Servings,
            CategoryId = request.CategoryId,
            OwnerUserId = userId,
            CreatedAt = now,
            UpdatedAt = now,
            Ingredients = request.Ingredients
                .Where(i => !string.IsNullOrWhiteSpace(i.Name))
                .Select(i => new Ingredient
                {
                    Name = i.Name.Trim(),
                    Quantity = i.Quantity,
                    Unit = i.Unit?.Trim() ?? string.Empty
                })
                .ToList()
        };

        _db.Recipes.Add(recipe);
        await _db.SaveChangesAsync();

        return (await GetByIdForUserAsync(userId, recipe.Id))!;
    }

    public async Task<RecipeDetailDto?> UpdateAsync(int userId, int recipeId, SaveRecipeRequestDto request)
    {
        var existing = await _db.Recipes
            .Include(r => r.Ingredients)
            .FirstOrDefaultAsync(r => r.Id == recipeId && r.OwnerUserId == userId);

        if (existing == null)
        {
            return null;
        }

        await ValidateCategoryAsync(request.CategoryId);

        existing.Title = request.Title.Trim();
        existing.Description = request.Description?.Trim() ?? string.Empty;
        existing.Steps = request.Steps.Trim();
        existing.PrepTimeMinutes = request.PrepTimeMinutes;
        existing.CookTimeMinutes = request.CookTimeMinutes;
        existing.Servings = request.Servings;
        existing.CategoryId = request.CategoryId;
        existing.UpdatedAt = DateTime.UtcNow;

        _db.Ingredients.RemoveRange(existing.Ingredients);
        existing.Ingredients = request.Ingredients
            .Where(i => !string.IsNullOrWhiteSpace(i.Name))
            .Select(i => new Ingredient
            {
                RecipeId = existing.Id,
                Name = i.Name.Trim(),
                Quantity = i.Quantity,
                Unit = i.Unit?.Trim() ?? string.Empty
            })
            .ToList();

        await _db.SaveChangesAsync();

        return await GetByIdForUserAsync(userId, existing.Id);
    }

    public async Task<bool> DeleteAsync(int userId, int recipeId)
    {
        var recipe = await _db.Recipes
            .FirstOrDefaultAsync(r => r.Id == recipeId && r.OwnerUserId == userId);

        if (recipe == null)
        {
            return false;
        }

        _db.Recipes.Remove(recipe);
        await _db.SaveChangesAsync();
        return true;
    }

    private async Task ValidateCategoryAsync(int? categoryId)
    {
        if (!categoryId.HasValue)
        {
            return;
        }

        var exists = await _db.Categories.AnyAsync(c => c.Id == categoryId.Value);
        if (!exists)
        {
            throw new ArgumentException($"Category with ID {categoryId.Value} does not exist.");
        }
    }

    private static RecipeDetailDto MapDetail(Recipe recipe) => new()
    {
        Id = recipe.Id,
        Title = recipe.Title,
        Description = recipe.Description,
        Steps = recipe.Steps,
        PrepTimeMinutes = recipe.PrepTimeMinutes,
        CookTimeMinutes = recipe.CookTimeMinutes,
        Servings = recipe.Servings,
        CategoryId = recipe.CategoryId,
        CategoryName = recipe.Category?.Name,
        CategoryIcon = recipe.Category?.Icon,
        CreatedAt = recipe.CreatedAt,
        UpdatedAt = recipe.UpdatedAt,
        Ingredients = recipe.Ingredients
            .OrderBy(i => i.Id)
            .Select(i => new IngredientDto
            {
                Id = i.Id,
                Name = i.Name,
                Quantity = i.Quantity,
                Unit = i.Unit
            })
            .ToList()
    };
}
