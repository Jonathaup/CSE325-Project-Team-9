using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RecipeManager.Api.DTOs;
using RecipeManager.Api.Services;

namespace RecipeManager.Api.Controllers;

[ApiController]
[Route("api/recipes")]
[Authorize]
public class RecipesController : ControllerBase
{
    private readonly IRecipeService _recipeService;

    public RecipesController(IRecipeService recipeService)
    {
        _recipeService = recipeService;
    }

    [HttpGet]
    public async Task<ActionResult<List<RecipeSummaryDto>>> GetAll(
        [FromQuery] string? search = null,
        [FromQuery] int? categoryId = null)
    {
        var userId = User.GetUserId();
        var recipes = await _recipeService.GetAllForUserAsync(userId, search, categoryId);
        return Ok(recipes);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<RecipeDetailDto>> GetById(int id)
    {
        var userId = User.GetUserId();
        var recipe = await _recipeService.GetByIdForUserAsync(userId, id);
        if (recipe == null)
        {
            return NotFound(new { message = "Recipe not found." });
        }

        return Ok(recipe);
    }

    [HttpPost]
    public async Task<ActionResult<RecipeDetailDto>> Create([FromBody] SaveRecipeRequestDto request)
    {
        try
        {
            var userId = User.GetUserId();
            var created = await _recipeService.CreateAsync(userId, request);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<RecipeDetailDto>> Update(int id, [FromBody] SaveRecipeRequestDto request)
    {
        try
        {
            var userId = User.GetUserId();
            var updated = await _recipeService.UpdateAsync(userId, id, request);
            if (updated == null)
            {
                return NotFound(new { message = "Recipe not found." });
            }

            return Ok(updated);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var userId = User.GetUserId();
        var deleted = await _recipeService.DeleteAsync(userId, id);
        if (!deleted)
        {
            return NotFound(new { message = "Recipe not found." });
        }

        return NoContent();
    }
}
