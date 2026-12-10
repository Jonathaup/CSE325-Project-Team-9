using System.ComponentModel.DataAnnotations;

namespace RecipeManager.Api.Models;

public class Recipe
{
    public int Id { get; set; }

    [Required, MaxLength(160)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(500)]
    public string Description { get; set; } = string.Empty;

    [Required]
    public string Steps { get; set; } = string.Empty;

    public int PrepTimeMinutes { get; set; }

    public int CookTimeMinutes { get; set; }

    public int Servings { get; set; } = 2;

    public int? CategoryId { get; set; }
    public Category? Category { get; set; }

    public int OwnerUserId { get; set; }
    public User? Owner { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public List<Ingredient> Ingredients { get; set; } = new();
}
