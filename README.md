# Recipe Manager

Recipe Manager is a full-stack web application for keeping your personal cookbook and weekly grocery list in one place. You can organize favorite dishes by category, search recipes by ingredients you already have on hand, and turn any recipe into a consolidated shopping list with a single click.

Originally started as a collaborative university project ([`Jonathaup/CSE325-Project-Team-9`](https://github.com/Jonathaup/CSE325-Project-Team-9)) built with Blazor Server and local SQLite, this repository re-architects the application into a decoupled **ASP.NET Core 9 REST API**, an **Angular** single-page frontend styled with **Bootstrap 5**, and **TiDB Cloud** (MySQL-compatible) relational persistence.

---

## What You Can Do

- **Personal Cookbook with Stateless Auth:** Create an account and sign in with JWT-based authentication. Every user manages their own private collection of recipes and grocery items.
- **Structured Recipes & Dynamic Ingredients:** Store preparation time, cook time, servings, category tags, step-by-step instructions, and measured ingredient lists.
- **Pantry Search & Category Filtering:** Filter dishes across seeded culinary categories (*Breakfast*, *Lunch*, *Dinner*, *Dessert*, *Snack*, *Beverage*, *Quick & Easy*) or search directly by dish title and ingredient names.
- **Smart Shopping List Aggregation:** Export all ingredients from a recipe straight to your shopping list. Matching unchecked ingredients with the same unit automatically combine quantities instead of creating duplicates.

---

## Architecture Overview

```mermaid
flowchart LR
    Browser["Angular SPA (TypeScript + Bootstrap 5)"]
    API["ASP.NET Core 9 Web API (C# + EF Core)"]
    TiDB[("TiDB Cloud (MySQL 8.0 TLS)")]

    Browser -- "JSON over HTTP + JWT Bearer" --> API
    API -- "Pomelo EF Core MySQL" --> TiDB
```

- **Frontend (`frontend/`):** Standalone Angular components, reactive forms (`FormArray` for dynamic ingredient rows), typed service contracts, a functional `HttpInterceptor` that attaches Bearer tokens, and route guards for protected views.
- **Backend (`backend/`):** Clean controller → service → EF Core `DbContext` layers with dedicated request/response DTOs, PBKDF2 password hashing (`PasswordHasher<User>`), CORS policy for the SPA, and interactive Swagger/OpenAPI documentation.
- **Database (`TiDB Cloud` / MySQL):** Code-first Entity Framework Core migrations targeting TiDB's MySQL 8.0 compatibility layer (`utf8mb4`, TLS connectivity, and automatic retry on transient failures), plus a zero-config local SQLite fallback so you can run the app offline right after cloning.

---

## Repository Layout

```text
recipe-manager/
├── backend/                          # ASP.NET Core 9 Web API
│   ├── Controllers/                  # REST controllers (Auth, Categories, Recipes, ShoppingList)
│   ├── Data/                         # ApplicationDbContext & MySQL EF Core Migrations
│   ├── DTOs/                         # External API request/response contracts
│   ├── Models/                       # Domain entities (User, Category, Recipe, Ingredient, ShoppingListItem)
│   ├── Services/                     # Auth/JWT, Recipe CRUD & search, Shopping List aggregation
│   └── Program.cs                    # Service registration, JWT auth, CORS, Swagger, DB startup
├── frontend/                         # Angular SPA (TypeScript + Bootstrap 5 + Bootstrap Icons)
│   ├── src/app/
│   │   ├── components/               # Responsive top navigation bar
│   │   ├── guards/                   # Authenticated & guest route guards
│   │   ├── interceptors/             # JWT Bearer HTTP interceptor
│   │   ├── models/                   # TypeScript interfaces aligned with backend DTOs
│   │   ├── pages/                    # Home, Login, Register, Cookbook, Recipe Detail/Form, Shopping List
│   │   └── services/                 # HttpClient wrappers & reactive state
│   └── angular.json
├── Dockerfile                        # Multi-stage container build for the Web API
└── RecipeManager.sln                 # .NET solution file
```

---

## Getting Started Locally

### Prerequisites

- [.NET 9 SDK](https://dotnet.microsoft.com/download/dotnet/9.0)
- [Node.js 20+](https://nodejs.org/) and `npm`
- *(Optional for cloud persistence)* A free **TiDB Cloud Serverless** cluster

### 1. Start the Backend API

Out of the box, `appsettings.Development.json` uses a local SQLite database (`recipe_manager_dev.db`) so you can boot and test the entire stack immediately without configuring cloud credentials first:

```bash
cd backend
dotnet restore
dotnet run
```

The API listens on `http://localhost:5000`, with interactive Swagger documentation available at `http://localhost:5000/swagger` and a health check at `http://localhost:5000/api/health`.

### 2. Connect to TiDB Cloud (MySQL)

When you're ready to connect to your **TiDB Cloud** cluster, store the connection string and a strong JWT signing key outside source control using .NET User Secrets (or environment variables):

```bash
cd backend
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=<cluster-host>.tidbcloud.com;Port=4000;Database=recipe_manager;Uid=<tidb-user>;Pwd=<tidb-password>;SslMode=VerifyFull;"
dotnet user-secrets set "Jwt:Key" "<your-random-32-plus-character-signing-secret>"
```

When `DefaultConnection` points to a MySQL/TiDB host (`Server=...`), the API automatically switches to `Pomelo.EntityFrameworkCore.MySql` and applies the EF Core migrations in `backend/Data/Migrations` on startup (creating all tables and seeding the default categories).

You can also apply or inspect migrations manually with the EF Core CLI:

```bash
cd backend
dotnet ef database update
```

### 3. Start the Angular Frontend

In a second terminal, install the frontend dependencies and launch the Angular development server:

```bash
cd frontend
npm install
npm start
```

Open `http://localhost:4200` in your browser, create an account, and start adding recipes.

---

## REST API Summary

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Returns API status and active database provider |
| `POST` | `/api/auth/register` | Public | Registers a new user and returns a signed JWT |
| `POST` | `/api/auth/login` | Public | Authenticates credentials and returns a signed JWT |
| `GET` | `/api/auth/me` | Bearer | Returns the current authenticated user's profile |
| `GET` | `/api/categories` | Public / Bearer | Lists culinary categories (with user recipe counts when signed in) |
| `GET` | `/api/recipes` | Bearer | Lists the user's recipes (`?search=` and `?categoryId=` supported) |
| `GET` | `/api/recipes/{id}` | Bearer | Fetches full recipe details and ingredients |
| `POST` | `/api/recipes` | Bearer | Creates a new recipe with nested ingredients |
| `PUT` | `/api/recipes/{id}` | Bearer | Updates a recipe and its ingredient list |
| `DELETE` | `/api/recipes/{id}` | Bearer | Deletes a recipe and cascades its ingredients |
| `GET` | `/api/shopping-list` | Bearer | Lists the user's grocery items (unchecked items first) |
| `POST` | `/api/shopping-list` | Bearer | Adds a manual grocery item (merges matching unchecked items) |
| `POST` | `/api/shopping-list/from-recipe/{recipeId}` | Bearer | Exports & aggregates all ingredients from a recipe |
| `PATCH` | `/api/shopping-list/{id}/toggle` | Bearer | Toggles an item's checked/completed state |
| `PUT` | `/api/shopping-list/{id}` | Bearer | Updates an item's name, quantity, unit, or checked status |
| `DELETE` | `/api/shopping-list/{id}` | Bearer | Removes a single shopping list item |
| `DELETE` | `/api/shopping-list/checked` | Bearer | Clears all checked-off items from the shopping list |
