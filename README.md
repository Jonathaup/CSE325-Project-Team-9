# Recipe Manager

Recipe Manager is a full-stack web application for organizing personal recipes and turning meal plans into a consolidated grocery list.

Originally started as a collaborative university project ([`Jonathaup/CSE325-Project-Team-9`](https://github.com/Jonathaup/CSE325-Project-Team-9)), this fork refactors the application into a decoupled **ASP.NET Core Web API**, an **Angular** single-page frontend, and a **MySQL** (TiDB Cloud) database.

## Features

- **User Accounts:** JWT-based sign-up and sign-in so each user manages a private cookbook and grocery list.
- **Recipe Management:** Create, edit, and organize recipes with dynamic ingredient lists, categories, prep/cook times, servings, and step-by-step instructions.
- **Search & Categories:** Filter recipes by culinary category or search by dish title and ingredient names.
- **Smart Shopping List:** Add items manually or export ingredients directly from any recipe—matching items automatically combine quantities.

## Tech Stack

- **Backend:** ASP.NET Core 9 Web API (C#), Entity Framework Core, JWT Bearer Auth, Swagger / OpenAPI
- **Frontend:** Angular, TypeScript, Reactive Forms, Bootstrap 5 & Bootstrap Icons
- **Database:** MySQL (TiDB Cloud) with local SQLite support for offline development

## Project Structure

```text
recipe-manager/
├── backend/            # ASP.NET Core Web API
├── frontend/           # Angular SPA
├── Dockerfile          # Multi-stage full-stack container build (Angular + API)
└── RecipeManager.sln   # .NET solution
```

## Running Locally

**Prerequisites:** [.NET 9 SDK](https://dotnet.microsoft.com/download/dotnet/9.0) and [Node.js 20+](https://nodejs.org/).

1. **Start the API** (`http://localhost:5000` • Swagger at `/swagger`):
   ```bash
   cd backend
   dotnet restore
   dotnet run
   ```
   *(Uses a local SQLite database by default in development, or connects to MySQL / TiDB Cloud when `ConnectionStrings:DefaultConnection` is configured via User Secrets or environment variables.)*

2. **Start the Frontend** (`http://localhost:4200`):
   ```bash
   cd frontend
   npm install
   npm start
   ```
