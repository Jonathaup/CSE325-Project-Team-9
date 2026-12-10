# --- Stage 1: Build Angular SPA ---
FROM node:22-alpine AS frontend-build
WORKDIR /frontend

COPY ["frontend/package.json", "frontend/package-lock.json", "./"]
RUN npm ci

COPY ["frontend/", "./"]
RUN npm run build

# --- Stage 2: Build ASP.NET Core 9 Web API ---
FROM mcr.microsoft.com/dotnet/sdk:9.0 AS backend-build
WORKDIR /src

COPY ["backend/RecipeManager.Api.csproj", "backend/"]
RUN dotnet restore "backend/RecipeManager.Api.csproj"

COPY ["backend/", "backend/"]
RUN dotnet publish "backend/RecipeManager.Api.csproj" -c Release -o /app/publish /p:UseAppHost=false

# --- Stage 3: Unified Runtime Image (API + Angular wwwroot) ---
FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS final
WORKDIR /app

ENV ASPNETCORE_ENVIRONMENT=Production
ENV PORT=8080
EXPOSE 8080

COPY --from=backend-build /app/publish .
COPY --from=frontend-build /frontend/dist/frontend/browser ./wwwroot

USER $APP_UID

ENTRYPOINT ["dotnet", "RecipeManager.Api.dll"]
