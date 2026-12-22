# End-to-End Browser Regression Suite (Selenium IDE)

This document details the **Selenium IDE** End-to-End (E2E) browser regression suite stored in [`qa/selenium/recipe-manager.side`](../qa/selenium/recipe-manager.side). While [`docs/UNIT_TESTS.md`](UNIT_TESTS.md) verifies isolated Angular services, guards, and forms with mocked HTTP responses, this suite exercises the **complete live stack**—real browser DOM events, JWT storage, ASP.NET Core 9 REST endpoints, and **TiDB Cloud (MySQL)** persistence.

---

## E2E Verification Architecture

```mermaid
flowchart LR
    Side["Selenium IDE Runner (recipe-manager.side)"] --> Browser["Real Browser DOM (Chrome / Edge)"]
    Browser --> SPA["Angular SPA (Render / Localhost)"]
    SPA -- "HTTP + JWT Bearer" --> API["ASP.NET Core 9 Web API"]
    API -- "EF Core MySQL (TLS)" --> TiDB[("TiDB Cloud (recipe_manager)")]
```

### Key Suite Design Choices

- **Persistent Suite Session (`"persistSession": true`):** Preserves `localStorage` (`rm_access_token`, `rm_user_profile`) across `TC-01` → `TC-02` → `TC-03` → `TC-04` so all four journeys execute seamlessly as one realistic chef session.
- **Idempotent Repeatable Runs:** `TC-01` uses `executeScript` (`Date.now()`) to generate a unique email (`qa.e2e.<timestamp>@example.com`) on every run, avoiding `409 Conflict` collisions against production TiDB Cloud.
- **Self-Cleaning Teardown:** `TC-04` deletes its created test recipe and signs out at the end of the run to keep user data tidy.

---

## Test Case Index

| ID | Test Case Name | Primary Angular Views | Backend Endpoints Exercised |
| :- | :--- | :--- | :--- |
| [TC-01](#tc-01--auth-registration--guarded-session) | `TC-01 Auth Registration & Guarded Session` | [`login.component.ts`](../frontend/src/app/pages/login/login.component.ts), [`register.component.ts`](../frontend/src/app/pages/register/register.component.ts), [`navbar.component.ts`](../frontend/src/app/components/navbar/navbar.component.ts) | `POST /api/auth/register`, `GET /api/recipes`, `GET /api/categories`, `GET /api/shopping-list` |
| [TC-02](#tc-02--recipe-crud--dynamic-ingredients) | `TC-02 Recipe CRUD & Dynamic Ingredients` | [`recipe-form.component.ts`](../frontend/src/app/pages/recipe-form/recipe-form.component.ts), [`recipe-detail.component.ts`](../frontend/src/app/pages/recipe-detail/recipe-detail.component.ts) | `GET /api/categories`, `POST /api/recipes`, `GET /api/recipes/{id}`, `PUT /api/recipes/{id}` |
| [TC-03](#tc-03--pantry-search--category-filter) | `TC-03 Pantry Search & Category Filter` | [`recipe-list.component.ts`](../frontend/src/app/pages/recipe-list/recipe-list.component.ts) | `GET /api/recipes?categoryId=3`, `GET /api/recipes?search=garlic&categoryId=3` |
| [TC-04](#tc-04--smart-shopping-list-aggregation--teardown) | `TC-04 Smart Shopping List Aggregation & Teardown` | [`recipe-detail.component.ts`](../frontend/src/app/pages/recipe-detail/recipe-detail.component.ts), [`shopping-list.component.ts`](../frontend/src/app/pages/shopping-list/shopping-list.component.ts) | `POST /api/shopping-list/from-recipe/{id}`, `GET /api/shopping-list`, `PATCH /api/shopping-list/{id}/toggle`, `DELETE /api/shopping-list/checked`, `DELETE /api/recipes/{id}` |

---

## Detailed Test Case Specifications

### TC-01 — `Auth Registration & Guarded Session`

- **Suite Entry:** [`recipe-manager.side#L8-L162`](../qa/selenium/recipe-manager.side#L8-L162) (`15 commands`)
- **Frontend Code Under Test:** [`auth.guard.ts#L5-L14`](../frontend/src/app/guards/auth.guard.ts#L5-L14), [`register.component.ts#L29-L86`](../frontend/src/app/pages/register/register.component.ts#L29-L86), [`navbar.component.ts#L69-L73`](../frontend/src/app/components/navbar/navbar.component.ts#L69-L73)
- **Backend Code Under Test:** `AuthController.Register` ([`AuthController.cs#L19-L32`](../backend/Controllers/AuthController.cs#L19-L32)) & `AuthService.RegisterAsync` ([`AuthService.cs#L28-L51`](../backend/Services/AuthService.cs#L28-L51))
- **Purpose:** Verifies client route protection for guests (`authGuard` redirect from `/recipes` → `/login`), followed by full user registration, PBKDF2 password hashing + TiDB insert, JWT token issuance, and authenticated navbar rendering.

```mermaid
sequenceDiagram
    participant IDE as Selenium IDE (TC-01)
    participant SPA as Angular Router & RegisterComponent
    participant API as POST /api/auth/register
    participant DB as TiDB Cloud (Users)

    IDE->>SPA: Clear localStorage & open("/recipes")
    SPA-->>IDE: authGuard redirects to /login ("Welcome Back")
    IDE->>SPA: open("/register") & fill #displayName, #email, #password
    IDE->>SPA: click(button[type="submit"])
    SPA->>API: RegisterRequestDto JSON
    API->>DB: Insert User (hashed password) & issue JWT
    API-->>SPA: 201 Created (AuthResponseDto)
    SPA-->>IDE: Redirect to /recipes ("My Cookbook") & render "QA Chef Selenium" in Navbar
```

**Key Locators & Code References:**
- `css=h2.fw-bold` (`Welcome Back`) — Asserts `authGuard` redirect to [`login.component.ts#L18`](../frontend/src/app/pages/login/login.component.ts#L18).
- `id=displayName`, `id=email`, `id=password` — Reactive controls bound in [`register.component.ts#L33-L69`](../frontend/src/app/pages/register/register.component.ts#L33-L69).
- `xpath=//nav//span[contains(., 'QA Chef Selenium')]` — Verifies `auth.currentUser()?.displayName` signal in [`navbar.component.ts#L71`](../frontend/src/app/components/navbar/navbar.component.ts#L71).

---

### TC-02 — `Recipe CRUD & Dynamic Ingredients`

- **Suite Entry:** [`recipe-manager.side#L164-L426`](../qa/selenium/recipe-manager.side#L164-L426) (`26 commands`)
- **Frontend Code Under Test:** [`recipe-form.component.ts#L48-L228`](../frontend/src/app/pages/recipe-form/recipe-form.component.ts#L48-L228) & [`recipe-detail.component.ts#L41-L171`](../frontend/src/app/pages/recipe-detail/recipe-detail.component.ts#L41-L171)
- **Backend Code Under Test:** `RecipesController.Create` & `Update` ([`RecipesController.cs#L43-L81`](../backend/Controllers/RecipesController.cs#L43-L81))
- **Purpose:** Exercises full Create → Read → Update persistence across `Recipes` and child `Ingredients` tables, including waiting for seeded categories (`Dinner`), dynamically appending a second `FormArray` ingredient row (`Fresh garlic`, `3 cloves`), verifying detail page rendering, and editing `servings` from `4` to `6`.

```mermaid
flowchart TD
    Open["Open /recipes/new"] --> WaitCat["Wait for #categoryId option 'Dinner' (GET /api/categories)"]
    WaitCat --> FillMeta["Fill #title, #categoryId, #description, prep/cook/servings"]
    FillMeta --> Row0["Fill Ingredient Row 0: Salmon fillets (4 pcs)"]
    Row0 --> AddRow["Click 'Add Ingredient' -> Mounts FormArray Row 1"]
    AddRow --> Row1["Fill Ingredient Row 1: Fresh garlic (3 cloves) & #steps"]
    Row1 --> Create["Submit (POST /api/recipes) -> Assert Detail View"]
    Create --> Edit["Click 'Edit' -> Update #servings to 6 (PUT /api/recipes/:id)"]
    Edit --> VerifyEdit["Assert Detail stats strip shows Servings = 6"]
```

**Key Locators & Code References:**
- `xpath=//select[@id='categoryId']/option[normalize-space()='Dinner']` — Waits for async `CategoryService.getAll()` hydration in [`recipe-form.component.ts#L67-L72`](../frontend/src/app/pages/recipe-form/recipe-form.component.ts#L67-L72).
- `css=[formGroupName="0"] input[formControlName="name"]` & `[formGroupName="1"]` — Targets dynamic `FormArray` rows in [`recipe-form.component.ts#L145-L189`](../frontend/src/app/pages/recipe-form/recipe-form.component.ts#L145-L189).
- `xpath=//div[text()='Servings']/following-sibling::div[contains(., '6')]` — Confirms `PUT /api/recipes/{id}` round-trip in [`recipe-detail.component.ts#L105-L108`](../frontend/src/app/pages/recipe-detail/recipe-detail.component.ts#L105-L108).

---

### TC-03 — `Pantry Search & Category Filter`

- **Suite Entry:** [`recipe-manager.side#L428-L551`](../qa/selenium/recipe-manager.side#L428-L551) (`12 commands`)
- **Frontend Code Under Test:** [`recipe-list.component.ts#L39-L125`](../frontend/src/app/pages/recipe-list/recipe-list.component.ts#L39-L125)
- **Backend Code Under Test:** `RecipeService.GetAllForUserAsync` ([`RecipeService.cs#L24-L45`](../backend/Services/RecipeService.cs#L24-L45))
- **Purpose:** Validates server-side LINQ filtering by category (`?categoryId=3`) combined with nested child-ingredient keyword search (`?search=garlic`), verifies the `"No recipes found"` empty-state UI on non-matching queries, and confirms `"Reset Filters"` restores the cookbook grid.

```mermaid
flowchart LR
    List["Open /recipes"] --> Cat["Click 'Dinner' Pill (?categoryId=3)"]
    Cat --> Match1["Assert 'Selenium Garlic Herb Salmon' visible"]
    Match1 --> SearchHit["Search 'garlic' -> Matches child Ingredient 'Fresh garlic'"]
    SearchHit --> SearchMiss["Search 'nonexistent-truffle-xyz' -> Assert 'No recipes found'"]
    SearchMiss --> Reset["Click 'Reset Filters' -> Assert recipe card restored"]
```

**Key Locators & Code References:**
- `name=searchQuery` — Bound via `[(ngModel)]="searchQuery"` in [`recipe-list.component.ts#L47-L53`](../frontend/src/app/pages/recipe-list/recipe-list.component.ts#L47-L53).
- `xpath=//h4[contains(., 'No recipes found')]` & `xpath=//button[contains(., 'Reset Filters')]` — Empty-state filter recovery in [`recipe-list.component.ts#L111-L116`](../frontend/src/app/pages/recipe-list/recipe-list.component.ts#L111-L116).

---

### TC-04 — `Smart Shopping List Aggregation & Teardown`

- **Suite Entry:** [`recipe-manager.side#L553-L806`](../qa/selenium/recipe-manager.side#L553-L806) (`25 commands`)
- **Frontend Code Under Test:** [`recipe-detail.component.ts#L57-L68`](../frontend/src/app/pages/recipe-detail/recipe-detail.component.ts#L57-L68), [`shopping-list.component.ts#L101-L156`](../frontend/src/app/pages/shopping-list/shopping-list.component.ts#L101-L156)
- **Backend Code Under Test:** `ShoppingListService.AddFromRecipeAsync` ([`ShoppingListService.cs#L126-L179`](../backend/Services/ShoppingListService.cs#L126-L179)), `ToggleCheckedAsync`, `ClearCheckedAsync`, and `RecipeService.DeleteAsync`
- **Purpose:** Verifies the core grocery-automation domain rule: exporting the same recipe **twice** merges matching unchecked ingredient names and units (`3 cloves` + `3 cloves` = **`6 cloves`**, `4 pcs` + `4 pcs` = **`8 pcs`**) instead of duplicating rows. Then verifies item check-off, bulk `Clear Checked (1)`, test recipe deletion, and session logout.

```mermaid
sequenceDiagram
    participant IDE as Selenium IDE (TC-04)
    participant Detail as RecipeDetailComponent
    participant List as ShoppingListComponent
    participant API as ShoppingListController & RecipesController

    IDE->>Detail: Click "Add to Shopping List" (1st export)
    Detail->>API: POST /api/shopping-list/from-recipe/:id (Garlic=3, Salmon=4)
    IDE->>Detail: Click "Add to Shopping List" (2nd export)
    Detail->>API: POST /api/shopping-list/from-recipe/:id (Merges Garlic=6, Salmon=8)
    IDE->>List: open("/shopping-list")
    IDE->>List: Assert "Fresh garlic" == "6 cloves" & "Salmon fillets" == "8 pcs"
    IDE->>List: Check "Fresh garlic" -> Click "Clear Checked (1)"
    List->>API: PATCH /:id/toggle & DELETE /api/shopping-list/checked
    IDE->>Detail: Open recipe -> Delete -> Confirm ("Yes, Delete Recipe") -> Log Out
```

**Key Locators & Code References:**
- `xpath=//li[contains(., 'Fresh garlic') and contains(., '6 cloves')]` — Verifies server-side quantity merging in [`ShoppingListService.cs#L150-L155`](../backend/Services/ShoppingListService.cs#L150-L155) rendered via [`shopping-list.component.ts#L141-L143`](../frontend/src/app/pages/shopping-list/shopping-list.component.ts#L141-L143).
- `xpath=//button[contains(., 'Clear Checked (1)')]` — Reactive `completedCount()` computed signal in [`shopping-list.component.ts#L26-L34`](../frontend/src/app/pages/shopping-list/shopping-list.component.ts#L26-L34).
- `css=button.btn-outline-danger` → `xpath=//button[contains(., 'Yes, Delete Recipe')]` — Two-step deletion safeguard in [`recipe-detail.component.ts#L72-L130`](../frontend/src/app/pages/recipe-detail/recipe-detail.component.ts#L72-L130).

---

## How to Run the Suite

### Option 1 — Selenium IDE Browser Extension (Chrome / Edge)

1. Install the [Selenium IDE](https://www.selenium.dev/selenium-ide/) extension in Google Chrome or Microsoft Edge.
2. Launch Selenium IDE and click **Open an existing project**.
3. Select [`qa/selenium/recipe-manager.side`](../qa/selenium/recipe-manager.side).
4. Choose the Playback Base URL from the URL dropdown:
   - **Production (Render):** `https://recipe-manager-coug.onrender.com` *(default)*
   - **Local Development:** `http://localhost:4200` *(when running `dotnet run` + `npm start` locally)*
5. Switch to the **Test Suites** view, select **`Full E2E Regression Suite`**, and click **Run all tests in suite**.

### Option 2 — Headless CLI Runner (`selenium-side-runner`)

```bash
npx @seleniumhq/side-runner qa/selenium/recipe-manager.side \
  --base-url https://recipe-manager-coug.onrender.com \
  -c "browserName=chrome goog:chromeOptions.args=[--headless,--no-sandbox,--window-size=1280,900]"
```
