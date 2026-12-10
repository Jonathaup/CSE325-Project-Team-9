using System.ComponentModel.DataAnnotations;

namespace RecipeManager.Api.Models;

public class Category
{
    public int Id { get; set; }

    [Required, MaxLength(80)]
    public string Name { get; set; } = string.Empty;

    [Required, MaxLength(80)]
    public string Slug { get; set; } = string.Empty;

    [MaxLength(50)]
    public string Icon { get; set; } = "bi-tag";

    public List<Recipe> Recipes { get; set; } = new();
}
