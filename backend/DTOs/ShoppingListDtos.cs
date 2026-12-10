using System.ComponentModel.DataAnnotations;

namespace RecipeManager.Api.DTOs;

public class ShoppingListItemDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public double Quantity { get; set; }
    public string Unit { get; set; } = string.Empty;
    public bool IsChecked { get; set; }
    public int? SourceRecipeId { get; set; }
    public string? SourceRecipeTitle { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class CreateShoppingListItemDto
{
    [Required, MaxLength(120)]
    public string Name { get; set; } = string.Empty;

    [Range(0, 100000)]
    public double Quantity { get; set; } = 1;

    [MaxLength(40)]
    public string Unit { get; set; } = string.Empty;
}

public class UpdateShoppingListItemDto
{
    [Required, MaxLength(120)]
    public string Name { get; set; } = string.Empty;

    [Range(0, 100000)]
    public double Quantity { get; set; } = 1;

    [MaxLength(40)]
    public string Unit { get; set; } = string.Empty;

    public bool IsChecked { get; set; }
}
