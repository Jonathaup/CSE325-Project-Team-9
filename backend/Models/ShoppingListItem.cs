using System.ComponentModel.DataAnnotations;

namespace RecipeManager.Api.Models;

public class ShoppingListItem
{
    public int Id { get; set; }

    public int UserId { get; set; }
    public User? User { get; set; }

    [Required, MaxLength(120)]
    public string Name { get; set; } = string.Empty;

    public double Quantity { get; set; } = 1;

    [MaxLength(40)]
    public string Unit { get; set; } = string.Empty;

    public bool IsChecked { get; set; }

    public int? SourceRecipeId { get; set; }

    [MaxLength(160)]
    public string? SourceRecipeTitle { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
