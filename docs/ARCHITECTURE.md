# System Architecture, Data Model & Decision Records

This document describes the layered runtime architecture, normalized relational schema (ERD), key request lifecycles, and **Architecture Decision Records (ADRs)** for **Recipe Manager**.

---

## 1. Layered System Architecture

The system enforces a strict separation of concerns across three tiers: an **Angular** Single Page Application (`frontend/`), a stateless **ASP.NET Core 9** RESTful Web API (`backend/`), and a cloud-hosted **TiDB Cloud** (MySQL 8.0 compatible) relational database.

```mermaid
flowchart TB
    subgraph Client["Presentation Tier — Angular SPA (frontend/)"]
        Pages["Feature Pages (Home, Auth, Cookbook, Detail, Form, ShoppingList)"]
        State["Reactive Forms (FormArray) & Angular Signals"]
        HttpLayer["Typed Services + authInterceptor (Bearer JWT) + authGuard"]
        Pages --> State --> HttpLayer
    end

    subgraph Server["Application & API Tier — ASP.NET Core 9 (backend/)"]
        Pipeline["Middleware Pipeline (CORS, JWT Auth, Static/SPA Fallback, Swagger)"]
        Controllers["REST Controllers (Auth, Categories, Recipes, ShoppingList) + DTOs"]
        Services["Domain Services (AuthService, RecipeService, ShoppingListService)"]
        ORM["EF Core 9 (ApplicationDbContext)"]
        Pipeline --> Controllers --> Services --> ORM
    end

    subgraph Storage["Persistence Tier"]
        TiDB[("TiDB Cloud Serverless (MySQL 8.0 utf8mb4 / TLS 4000)")]
        SQLite[("SQLite Fallback (Local Dev & Ephemeral CI Smoke Checks)")]
    end

    HttpLayer -- "JSON over HTTPS (/api/*)" --> Pipeline
    ORM -- "Pomelo MySql (RetryOnFailure)" --> TiDB
    ORM -. "UseSqlite (Offline / CI)" .-> SQLite
```

### Layer Responsibilities

- **Presentation Tier ([`frontend/src/app/`](../frontend/src/app)):**
  - **Standalone Components:** Route-level views under `pages/` and shared navigation in [`navbar.component.ts`](../frontend/src/app/components/navbar/navbar.component.ts).
  - **Security Boundary:** [`auth.interceptor.ts`](../frontend/src/app/interceptors/auth.interceptor.ts) injects `Authorization: Bearer` headers and handles `401` session expiration; [`auth.guard.ts`](../frontend/src/app/guards/auth.guard.ts) guards private and guest-only routes.
  - **Contract Safety:** TypeScript interfaces in `models/` mirror backend C# DTOs 1-for-1.
- **Application & API Tier ([`backend/`](../backend)):**
  - **Controllers & DTOs:** [`Controllers/`](../backend/Controllers) validate incoming JSON via Data Annotations on [`DTOs/`](../backend/DTOs) so EF Core persistence entities are never exposed directly over HTTP.
  - **Domain Services:** [`AuthService.cs`](../backend/Services/AuthService.cs) (PBKDF2 hashing & JWT signing), [`RecipeService.cs`](../backend/Services/RecipeService.cs) (ownership-scoped CRUD & LINQ ingredient search), and [`ShoppingListService.cs`](../backend/Services/ShoppingListService.cs) (unchecked `Name + Unit` quantity aggregation).
- **Persistence Tier ([`backend/Data/`](../backend/Data)):**
  - [`ApplicationDbContext.cs`](../backend/Data/ApplicationDbContext.cs) defines fluent indexes, cascade rules, and deterministic category seed data applied via code-first MySQL migrations ([`Data/Migrations/`](../backend/Data/Migrations)).

---

## 2. Relational Data Model (ERD)

All domain tables use `utf8mb4` character encoding and auto-incrementing integer primary keys in TiDB Cloud / MySQL 8.0 ([`20261210183945_InitialCreate.cs`](../backend/Data/Migrations/20261210183945_InitialCreate.cs)).

```mermaid
erDiagram
    USERS ||--o{ RECIPES : "owns (ON DELETE CASCADE)"
    USERS ||--o{ SHOPPING_LIST_ITEMS : "manages (ON DELETE CASCADE)"
    CATEGORIES ||--o{ RECIPES : "classifies (ON DELETE SET NULL)"
    RECIPES ||--|{ INGREDIENTS : "contains (ON DELETE CASCADE)"

    USERS {
        int Id PK
        varchar_256 Email UK "Required, unique normalized email"
        varchar_100 DisplayName "Required chef display name"
        longtext PasswordHash "PBKDF2 hash via PasswordHasher"
        datetime CreatedAt "UTC timestamp"
    }

    CATEGORIES {
        int Id PK
        varchar_80 Name "Seeded culinary label (Breakfast..Quick & Easy)"
        varchar_80 Slug UK "Unique URL-safe identifier"
        varchar_50 Icon "Bootstrap Icons class name"
    }

    RECIPES {
        int Id PK
        varchar_160 Title "Required recipe title"
        varchar_500 Description "Optional summary"
        longtext Steps "Required step-by-step instructions"
        int PrepTimeMinutes "Preparation duration"
        int CookTimeMinutes "Cooking duration"
        int Servings "Default yield (>= 1)"
        int CategoryId FK "Nullable FK -> Categories.Id"
        int OwnerUserId FK "Required FK -> Users.Id"
        datetime CreatedAt "UTC creation timestamp"
        datetime UpdatedAt "UTC last-modified timestamp"
    }

    INGREDIENTS {
        int Id PK
        varchar_120 Name "Required ingredient name"
        double Quantity "Numeric amount"
        varchar_40 Unit "Measurement unit (pcs, cloves, g, tbsp)"
        int RecipeId FK "Required FK -> Recipes.Id"
    }

    SHOPPING_LIST_ITEMS {
        int Id PK
        int UserId FK "Required FK -> Users.Id"
        varchar_120 Name "Required grocery item name"
        double Quantity "Aggregated numeric amount"
        varchar_40 Unit "Measurement unit"
        tinyint_1 IsChecked "Completion flag"
        int SourceRecipeId "Optional provenance recipe ID"
        varchar_160 SourceRecipeTitle "Snapshot of source recipe title"
        datetime CreatedAt "UTC timestamp"
    }
```

### Key Schema Invariants

1. **Unique Identity & Lookup Indexes:** `IX_Users_Email` (`UNIQUE`) prevents duplicate accounts; `IX_Categories_Slug` (`UNIQUE`) guarantees idempotent category lookups.
2. **Safe Referential Actions:**
   - Deleting a `User` cascades cleanly across `Recipes` (and transitively `Ingredients`) and `ShoppingListItems`.
   - Deleting a `Category` sets `Recipes.CategoryId` to `NULL` (`DeleteBehavior.SetNull`) so user recipes are never lost if categories evolve.
   - `ShoppingListItems.SourceRecipeTitle` stores a lightweight string snapshot alongside `SourceRecipeId` (without a hard foreign-key lock), allowing a user to delete a recipe later without losing active items already on their grocery list.

---

## 3. Core Request Lifecycle — Recipe-to-Shopping-List Aggregation

The sequence below traces how clicking **Add to Shopping List** merges quantities across layers:

```mermaid
sequenceDiagram
    participant UI as RecipeDetailComponent
    participant Int as authInterceptor
    participant Ctrl as ShoppingListController
    participant Svc as ShoppingListService
    participant DB as TiDB Cloud (MySQL)

    UI->>Int: POST /api/shopping-list/from-recipe/42
    Int->>Ctrl: Attach Authorization: Bearer <jwt>
    Ctrl->>Ctrl: User.GetUserId() from JWT 'sub' claim
    Ctrl->>Svc: AddFromRecipeAsync(userId, recipeId=42)
    Svc->>DB: Load Recipe 42 + Ingredients (AsNoTracking, OwnerUserId == userId)
    Svc->>DB: Load current unchecked ShoppingListItems for userId
    Svc->>Svc: Case-insensitive match on (Name, Unit) -> sum Quantity or insert new row
    Svc->>DB: SaveChangesAsync() & query ordered list (unchecked first)
    DB-->>Svc: Updated ShoppingListItems
    Svc-->>UI: 200 OK (ShoppingListItemDto[]) -> updates Navbar uncheckedCount signal
```

---

## 4. Architecture Decision Records (ADRs)

### `ADR-001` — Stateless ASP.NET Core 9 REST API + Angular SPA with JWT Bearer Auth

- **Status:** Accepted
- **Context:** The inherited `CSE325` codebase coupled UI rendering and data access inside Blazor Interactive Server components authenticated via stateful cookies (`RecipeAuth`) and form-post redirects (`LocalRedirect`). This prevented independent frontend builds, complicated API testing, and tied client state to persistent SignalR circuits.
- **Decision:** Replace Blazor Server and cookie sessions with a pure JSON **ASP.NET Core 9 Web API** (`backend/`) and a standalone **Angular** SPA (`frontend/`) communicating via DTO contracts and stateless **HMAC-SHA256 JWT Bearer** tokens.
- **Consequences:**
  - *Positive:* Clean client/server compile boundary; trivial API testing in Swagger UI and CI; zero server-side session affinity required on cloud containers.
  - *Trade-off:* Client must manage token storage, expiry checks, and `401` interception explicitly (mitigated via `AuthService` and `authInterceptor`, covered by `Spec 01–04`).

---

### `ADR-002` — TiDB Cloud Serverless (MySQL 8.0) with Automatic Local SQLite Fallback

- **Status:** Accepted
- **Context:** Embedded SQLite files (`App.db`) on ephemeral container filesystems lose data across cloud redeploys unless paid persistent volumes are attached, whereas requiring live cloud credentials just to run or CI-test the repository creates friction for contributors and automated runners.
- **Decision:** Adopt **TiDB Cloud Serverless** via `Pomelo.EntityFrameworkCore.MySql` (`8.0.11-mysql`, `SslMode=VerifyFull`, `EnableRetryOnFailure`) as the primary relational store, while inspecting `ConnectionStrings:DefaultConnection` in [`Program.cs#L95-L119`](../backend/Program.cs#L95-L119) to fall back automatically to `UseSqlite` whenever a `Data Source=` connection string is supplied.
- **Consequences:**
  - *Positive:* Durable, TLS-encrypted cloud MySQL storage in production with zero-cost serverless scaling, paired with instant zero-secret startup in local development and GitHub Actions CI smoke tests.
  - *Trade-off:* Domain entities must stick to portable relational primitives (`int`, `double`, `bool`, `string` with `MaxLength`, `DateTime`) compatible with both MySQL and SQLite.

---

### `ADR-003` — Unified 3-Stage Docker Container Serving Same-Origin `/api` and SPA `wwwroot`

- **Status:** Accepted
- **Context:** Deploying the Angular SPA and ASP.NET Core API as two separate cloud services introduces cross-origin CORS preflight latency on every API call and requires synchronizing `API_URL` and `CORS_ALLOWED_ORIGINS` across two deployment pipelines.
- **Decision:** Keep `frontend/` and `backend/` completely decoupled in source control and local development (`localhost:4200` + `localhost:5000`), but package production releases through a **3-stage [`Dockerfile`](../Dockerfile)** (`node:22-alpine` → `dotnet/sdk:9.0` → `dotnet/aspnet:9.0`) that copies the compiled Angular bundle into `/app/wwwroot` and configures [`Program.cs#L202-L233`](../backend/Program.cs#L202-L233) to serve static assets, client-route SPA fallbacks, `/api/*`, and `/swagger` from a single non-root container on Render.
- **Consequences:**
  - *Positive:* Single atomic deployment unit on Render (`https://recipe-manager-coug.onrender.com/`), same-origin `/api` calls with zero production CORS preflights, and no Node.js or .NET SDK footprint in the final runtime image.
  - *Trade-off:* Unmatched `/api/{**slug}` paths must be explicitly short-circuited to HTTP `404` JSON before `MapFallbackToFile("index.html")` so mistyped API URLs never return HTML.
