using System.ComponentModel.DataAnnotations;

namespace RecipeManager.Api.Models;

public class User
{
    public int Id { get; set; }

    [Required, EmailAddress, MaxLength(256)]
    public string Email { get; set; } = string.Empty;

    [Required, MaxLength(100)]
    public string DisplayName { get; set; } = string.Empty;

    [Required]
    public string PasswordHash { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<Recipe> Recipes { get; set; } = new();

    public List<ShoppingListItem> ShoppingListItems { get; set; } = new();
}
