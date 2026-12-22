# Backend Domain Unit Test Specifications (.NET 9 & xUnit)

This document catalogs all **10 C# `xUnit` backend domain tests** in [`backend.tests/`](../backend.tests). Each test executes against an isolated in-memory relational SQLite instance (`Data Source=:memory:` via [`SqliteTestDatabase.cs`](../backend.tests/SqliteTestDatabase.cs)) so real Entity Framework Core LINQ translation, unique indexes, foreign-key constraints, and seeded `Categories` are verified deterministically.

---

## Test Execution Flow

```mermaid
flowchart LR
    Runner["dotnet test (xUnit Runner)"] --> Suites["3 Test Suites (10 [Fact] Specs)"]
    Suites --> Services["Domain Services (AuthService, RecipeService, ShoppingListService)"]
    Services --> DbCtx["ApplicationDbContext (EF Core 9)"]
    DbCtx --> MemDb[("Isolated SQLite :memory: (Real SQL + Seeded Categories)")]
```

---

## Specification Index

| # | Suite | Test Method (`[Fact]`) | Purpose |
| :- | :--- | :--- | :--- |
| 01 | [`ShoppingListServiceTests`](../backend.tests/ShoppingListServiceTests.cs) | `AddItemAsync_MergesQuantity_WhenUncheckedItemMatchesNameAndUnitCaseInsensitively` | Verifies manual grocery additions merge quantities case-insensitively (`Fresh Garlic` + `fresh garlic`, `cloves` + `CLOVES` → `5.5`) instead of duplicating rows. |
| 02 | [`ShoppingListServiceTests`](../backend.tests/ShoppingListServiceTests.cs) | `AddFromRecipeAsync_AggregatesRepeatedExports_AndRecordsSourceRecipeProvenance` | Verifies exporting a recipe twice sums matching ingredient quantities (`3 + 3 = 6 cloves`, `4 + 4 = 8 pcs`) and preserves `SourceRecipeId` / `SourceRecipeTitle`. |
| 03 | [`ShoppingListServiceTests`](../backend.tests/ShoppingListServiceTests.cs) | `ToggleCheckedAsync_And_ClearCheckedAsync_RemovesOnlyCompletedItemsForOwner` | Verifies toggling an item and calling `ClearCheckedAsync` deletes only that owner's completed items while leaving unchecked items and other users' lists untouched. |
| 04 | [`ShoppingListServiceTests`](../backend.tests/ShoppingListServiceTests.cs) | `AddFromRecipeAsync_ReturnsNull_WhenRecipeBelongsToDifferentUser` | Enforces multi-tenant isolation: User B cannot export User A's private recipe into a shopping list. |
| 05 | [`RecipeServiceTests`](../backend.tests/RecipeServiceTests.cs) | `GetAllForUserAsync_IsolatesRecipesByOwnerUserId` | Ensures cookbook queries return strictly recipes where `OwnerUserId == userId`. |
| 06 | [`RecipeServiceTests`](../backend.tests/RecipeServiceTests.cs) | `GetAllForUserAsync_FiltersByCategory_AndSearchesChildIngredientNames` | Verifies combined `?categoryId=` and case-insensitive `?search=` matching across nested child `Ingredient.Name` records. |
| 07 | [`RecipeServiceTests`](../backend.tests/RecipeServiceTests.cs) | `UpdateAsync_ReplacesIngredients_AndBlocksNonOwnerUpdates` | Confirms `UpdateAsync` rejects non-owner mutations (`null`) and atomically replaces removed child ingredients for the legitimate owner. |
| 08 | [`RecipeServiceTests`](../backend.tests/RecipeServiceTests.cs) | `CreateAsync_ThrowsArgumentException_WhenCategoryIdDoesNotExist` | Verifies foreign-key category validation throws `ArgumentException` before persistence when an unknown `CategoryId` is supplied. |
| 09 | [`AuthServiceTests`](../backend.tests/AuthServiceTests.cs) | `RegisterAsync_HashesPassword_IssuesJwt_AndRejectsDuplicateEmailCaseInsensitively` | Confirms email normalization (`Trim().ToLowerInvariant()`), PBKDF2 password hashing (`PasswordHash != plaintext`), signed JWT issuance, and duplicate-email rejection. |
| 10 | [`AuthServiceTests`](../backend.tests/AuthServiceTests.cs) | `LoginAsync_ReturnsTokenForValidPassword_AndNullForInvalidCredentials` | Confirms case-insensitive email login succeeds with a signed JWT and returns `null` when password verification fails. |

---

## Running Locally & in CI

```bash
dotnet test backend.tests/RecipeManager.Api.Tests.csproj --verbosity normal
```
