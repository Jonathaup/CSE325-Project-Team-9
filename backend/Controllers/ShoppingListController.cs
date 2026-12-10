using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RecipeManager.Api.DTOs;
using RecipeManager.Api.Services;

namespace RecipeManager.Api.Controllers;

[ApiController]
[Route("api/shopping-list")]
[Authorize]
public class ShoppingListController : ControllerBase
{
    private readonly IShoppingListService _shoppingListService;

    public ShoppingListController(IShoppingListService shoppingListService)
    {
        _shoppingListService = shoppingListService;
    }

    [HttpGet]
    public async Task<ActionResult<List<ShoppingListItemDto>>> GetAll()
    {
        var userId = User.GetUserId();
        var items = await _shoppingListService.GetItemsAsync(userId);
        return Ok(items);
    }

    [HttpPost]
    public async Task<ActionResult<ShoppingListItemDto>> AddItem([FromBody] CreateShoppingListItemDto request)
    {
        var userId = User.GetUserId();
        var item = await _shoppingListService.AddItemAsync(userId, request);
        return StatusCode(StatusCodes.Status201Created, item);
    }

    [HttpPost("from-recipe/{recipeId:int}")]
    public async Task<ActionResult<List<ShoppingListItemDto>>> AddFromRecipe(int recipeId)
    {
        var userId = User.GetUserId();
        var updatedList = await _shoppingListService.AddFromRecipeAsync(userId, recipeId);
        if (updatedList == null)
        {
            return NotFound(new { message = "Recipe not found." });
        }

        return Ok(updatedList);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<ShoppingListItemDto>> UpdateItem(int id, [FromBody] UpdateShoppingListItemDto request)
    {
        var userId = User.GetUserId();
        var updated = await _shoppingListService.UpdateItemAsync(userId, id, request);
        if (updated == null)
        {
            return NotFound(new { message = "Shopping list item not found." });
        }

        return Ok(updated);
    }

    [HttpPatch("{id:int}/toggle")]
    public async Task<ActionResult<ShoppingListItemDto>> ToggleItem(int id)
    {
        var userId = User.GetUserId();
        var updated = await _shoppingListService.ToggleCheckedAsync(userId, id);
        if (updated == null)
        {
            return NotFound(new { message = "Shopping list item not found." });
        }

        return Ok(updated);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteItem(int id)
    {
        var userId = User.GetUserId();
        var deleted = await _shoppingListService.DeleteItemAsync(userId, id);
        if (!deleted)
        {
            return NotFound(new { message = "Shopping list item not found." });
        }

        return NoContent();
    }

    [HttpDelete("checked")]
    public async Task<IActionResult> ClearChecked()
    {
        var userId = User.GetUserId();
        var count = await _shoppingListService.ClearCheckedAsync(userId);
        return Ok(new { deletedCount = count });
    }
}
