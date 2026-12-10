import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { RecipeDetail, RecipeSummary, SaveRecipeRequest } from '../models/recipe.model';

@Injectable({ providedIn: 'root' })
export class RecipeService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/recipes`;

  getAll(search?: string, categoryId?: number | null): Observable<RecipeSummary[]> {
    let params = new HttpParams();
    if (search && search.trim()) {
      params = params.set('search', search.trim());
    }
    if (categoryId && categoryId > 0) {
      params = params.set('categoryId', categoryId.toString());
    }

    return this.http.get<RecipeSummary[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<RecipeDetail> {
    return this.http.get<RecipeDetail>(`${this.baseUrl}/${id}`);
  }

  create(payload: SaveRecipeRequest): Observable<RecipeDetail> {
    return this.http.post<RecipeDetail>(this.baseUrl, payload);
  }

  update(id: number, payload: SaveRecipeRequest): Observable<RecipeDetail> {
    return this.http.put<RecipeDetail>(`${this.baseUrl}/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
