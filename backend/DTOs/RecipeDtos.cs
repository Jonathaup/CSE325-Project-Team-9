using System.ComponentModel.DataAnnotations;

namespace RecipeManager.Api.DTOs;

public class IngredientDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public double Quantity { get; set; }
    public string Unit { get; set; } = string.Empty;
}

public class IngredientInputDto
{
    [Required, MaxLength(120)]
    public string Name { get; set; } = string.Empty;

    [Range(0, 100000)]
    public double Quantity { get; set; } = 1;

    [MaxLength(40)]
    public string Unit { get; set; } = string.Empty;
}

public class RecipeSummaryDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int PrepTimeMinutes { get; set; }
    public int CookTimeMinutes { get; set; }
    public int Servings { get; set; }
    public int? CategoryId { get; set; }
    public string? CategoryName { get; set; }
    public string? CategoryIcon { get; set; }
    public int IngredientCount { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class RecipeDetailDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Steps { get; set; } = string.Empty;
    public int PrepTimeMinutes { get; set; }
    public int CookTimeMinutes { get; set; }
    public int Servings { get; set; }
    public int? CategoryId { get; set; }
    public string? CategoryName { get; set; }
    public string? CategoryIcon { get; set; }
    public List<IngredientDto> Ingredients { get; set; } = new();
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class SaveRecipeRequestDto
{
    [Required, MinLength(2), MaxLength(160)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(500)]
    public string Description { get; set; } = string.Empty;

    [Required, MinLength(5)]
    public string Steps { get; set; } = string.Empty;

    [Range(0, 2880)]
    public int PrepTimeMinutes { get; set; }

    [Range(0, 2880)]
    public int CookTimeMinutes { get; set; }

    [Range(1, 200)]
    public int Servings { get; set; } = 2;

    public int? CategoryId { get; set; }

    [MinLength(1, ErrorMessage = "At least one ingredient is required.")]
    public List<IngredientInputDto> Ingredients { get; set; } = new();
}
