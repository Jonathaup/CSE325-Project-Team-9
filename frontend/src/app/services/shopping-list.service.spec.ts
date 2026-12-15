import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ShoppingListService } from './shopping-list.service';
import { ShoppingListItem } from '../models/shopping-list.model';
import { environment } from '../../environments/environment';

describe('ShoppingListService', () => {
  let service: ShoppingListService;
  let httpMock: HttpTestingController;

  const sampleItems: ShoppingListItem[] = [
    {
      id: 1,
      name: 'Garlic',
      quantity: 3,
      unit: 'cloves',
      isChecked: false,
      sourceRecipeId: 10,
      sourceRecipeTitle: 'Garlic Salmon',
      createdAt: '2026-12-15T00:00:00Z'
    },
    {
      id: 2,
      name: 'Olive oil',
      quantity: 2,
      unit: 'tbsp',
      isChecked: true,
      sourceRecipeId: 10,
      sourceRecipeTitle: 'Garlic Salmon',
      createdAt: '2026-12-15T00:00:00Z'
    }
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });

    service = TestBed.inject(ShoppingListService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('updates uncheckedCount signal based on unchecked items only', () => {
    service.getAll().subscribe((items) => {
      expect(items.length).toBe(2);
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/shopping-list`);
    expect(req.request.method).toBe('GET');
    req.flush(sampleItems);

    expect(service.uncheckedCount()).toBe(1);
  });

  it('posts recipe export to /from-recipe/{id} and updates badge count', () => {
    service.addFromRecipe(10).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/shopping-list/from-recipe/10`);
    expect(req.request.method).toBe('POST');
    req.flush([
      ...sampleItems,
      {
        id: 3,
        name: 'Lemon',
        quantity: 1,
        unit: 'pcs',
        isChecked: false,
        sourceRecipeId: 10,
        sourceRecipeTitle: 'Garlic Salmon',
        createdAt: '2026-12-15T00:00:00Z'
      }
    ]);

    expect(service.uncheckedCount()).toBe(2);
  });

  it('sends PATCH for toggleItem and DELETE for clearChecked', () => {
    service.toggleItem(1).subscribe();
    const patchReq = httpMock.expectOne(`${environment.apiUrl}/shopping-list/1/toggle`);
    expect(patchReq.request.method).toBe('PATCH');
    patchReq.flush({ ...sampleItems[0], isChecked: true });

    service.clearChecked().subscribe((res) => {
      expect(res.deletedCount).toBe(2);
    });
    const delReq = httpMock.expectOne(`${environment.apiUrl}/shopping-list/checked`);
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush({ deletedCount: 2 });
  });
});
