export interface Ingredient {
  id: number;
  name: string;
  quantity: number;
  unit: string;
}

export interface IngredientInput {
  name: string;
  quantity: number;
  unit: string;
}

export interface RecipeSummary {
  id: number;
  title: string;
  description: string;
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  servings: number;
  categoryId: number | null;
  categoryName: string | null;
  categoryIcon: string | null;
  ingredientCount: number;
  updatedAt: string;
}

export interface RecipeDetail {
  id: number;
  title: string;
  description: string;
  steps: string;
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  servings: number;
  categoryId: number | null;
  categoryName: string | null;
  categoryIcon: string | null;
  ingredients: Ingredient[];
  createdAt: string;
  updatedAt: string;
}

export interface SaveRecipeRequest {
  title: string;
  description: string;
  steps: string;
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  servings: number;
  categoryId: number | null;
  ingredients: IngredientInput[];
}
