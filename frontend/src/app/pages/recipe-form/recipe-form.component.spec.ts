import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { RecipeFormComponent } from './recipe-form.component';
import { environment } from '../../../environments/environment';

describe('RecipeFormComponent', () => {
  let fixture: ComponentFixture<RecipeFormComponent>;
  let component: RecipeFormComponent;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecipeFormComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(RecipeFormComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);

    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/categories`).flush([
      { id: 3, name: 'Dinner', slug: 'dinner', icon: 'bi-moon-stars', recipeCount: 0 }
    ]);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('starts in create mode with one ingredient row and invalid empty form', () => {
    expect(component.isEditMode()).toBeFalse();
    expect(component.ingredientsArray.length).toBe(1);
    expect(component.form.invalid).toBeTrue();
  });

  it('adds and removes dynamic ingredient rows while keeping at least one row', () => {
    component.addIngredient();
    component.addIngredient();
    expect(component.ingredientsArray.length).toBe(3);

    component.removeIngredient(2);
    component.removeIngredient(1);
    expect(component.ingredientsArray.length).toBe(1);

    // Must never drop below 1 ingredient row
    component.removeIngredient(0);
    expect(component.ingredientsArray.length).toBe(1);
  });

  it('becomes valid and submits POST /api/recipes when required fields are filled', () => {
    component.form.patchValue({
      title: 'Herb Roasted Potatoes',
      categoryId: 3,
      steps: '1. Toss potatoes with olive oil and rosemary. 2. Roast for 30 minutes.',
      servings: 4
    });
    component.ingredientsArray.at(0).patchValue({
      name: 'Baby potatoes',
      quantity: 500,
      unit: 'g'
    });

    expect(component.form.valid).toBeTrue();

    component.onSubmit();

    const createReq = httpMock.expectOne(`${environment.apiUrl}/recipes`);
    expect(createReq.request.method).toBe('POST');
    expect(createReq.request.body.title).toBe('Herb Roasted Potatoes');
    expect(createReq.request.body.ingredients.length).toBe(1);
    createReq.flush({
      id: 42,
      ...createReq.request.body,
      categoryName: 'Dinner',
      categoryIcon: 'bi-moon-stars',
      createdAt: '2026-12-15T00:00:00Z',
      updatedAt: '2026-12-15T00:00:00Z'
    });
  });
});
