using System.Security.Claims;

namespace RecipeManager.Api.Controllers;

public static class ClaimsPrincipalExtensions
{
    public static int GetUserId(this ClaimsPrincipal principal)
    {
        var raw = principal.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? principal.FindFirstValue("sub");

        if (string.IsNullOrWhiteSpace(raw) || !int.TryParse(raw, out var userId))
        {
            throw new UnauthorizedAccessException("Authenticated user identifier claim is missing.");
        }

        return userId;
    }

    public static int? TryGetUserId(this ClaimsPrincipal principal)
    {
        var raw = principal.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? principal.FindFirstValue("sub");

        return int.TryParse(raw, out var userId) ? userId : null;
    }
}
