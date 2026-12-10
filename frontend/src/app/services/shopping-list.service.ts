import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  CreateShoppingListItem,
  ShoppingListItem,
  UpdateShoppingListItem
} from '../models/shopping-list.model';

@Injectable({ providedIn: 'root' })
export class ShoppingListService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/shopping-list`;

  readonly uncheckedCount = signal<number>(0);

  getAll(): Observable<ShoppingListItem[]> {
    return this.http.get<ShoppingListItem[]>(this.baseUrl).pipe(
      tap((items) => this.updateBadge(items))
    );
  }

  addItem(payload: CreateShoppingListItem): Observable<ShoppingListItem> {
    return this.http.post<ShoppingListItem>(this.baseUrl, payload);
  }

  addFromRecipe(recipeId: number): Observable<ShoppingListItem[]> {
    return this.http.post<ShoppingListItem[]>(`${this.baseUrl}/from-recipe/${recipeId}`, {}).pipe(
      tap((items) => this.updateBadge(items))
    );
  }

  updateItem(id: number, payload: UpdateShoppingListItem): Observable<ShoppingListItem> {
    return this.http.put<ShoppingListItem>(`${this.baseUrl}/${id}`, payload);
  }

  toggleItem(id: number): Observable<ShoppingListItem> {
    return this.http.patch<ShoppingListItem>(`${this.baseUrl}/${id}/toggle`, {});
  }

  deleteItem(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  clearChecked(): Observable<{ deletedCount: number }> {
    return this.http.delete<{ deletedCount: number }>(`${this.baseUrl}/checked`);
  }

  updateBadge(items: ShoppingListItem[]): void {
    this.uncheckedCount.set(items.filter((i) => !i.isChecked).length);
  }
}
