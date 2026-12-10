export interface ShoppingListItem {
  id: number;
  name: string;
  quantity: number;
  unit: string;
  isChecked: boolean;
  sourceRecipeId: number | null;
  sourceRecipeTitle: string | null;
  createdAt: string;
}

export interface CreateShoppingListItem {
  name: string;
  quantity: number;
  unit: string;
}

export interface UpdateShoppingListItem {
  name: string;
  quantity: number;
  unit: string;
  isChecked: boolean;
}
