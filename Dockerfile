# --- Build stage ---
FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src

COPY ["backend/RecipeManager.Api.csproj", "backend/"]
RUN dotnet restore "backend/RecipeManager.Api.csproj"

COPY ["backend/", "backend/"]
RUN dotnet publish "backend/RecipeManager.Api.csproj" -c Release -o /app/publish /p:UseAppHost=false

# --- Runtime stage ---
FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS final
WORKDIR /app
EXPOSE 8080

ENV ASPNETCORE_URLS=http://+:8080
COPY --from=build /app/publish .

ENTRYPOINT ["dotnet", "RecipeManager.Api.dll"]
