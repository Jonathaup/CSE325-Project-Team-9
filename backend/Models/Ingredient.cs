using System.ComponentModel.DataAnnotations;

namespace RecipeManager.Api.Models;

public class Ingredient
{
    public int Id { get; set; }

    [Required, MaxLength(120)]
    public string Name { get; set; } = string.Empty;

    public double Quantity { get; set; } = 1;

    [MaxLength(40)]
    public string Unit { get; set; } = string.Empty;

    public int RecipeId { get; set; }

    public Recipe? Recipe { get; set; }
}
