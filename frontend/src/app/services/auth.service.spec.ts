import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService } from './auth.service';
import { authInterceptor } from '../interceptors/auth.interceptor';
import { AuthResponse } from '../models/auth.model';
import { environment } from '../../environments/environment';

describe('AuthService & authInterceptor', () => {
  let authService: AuthService;
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let router: Router;

  const mockAuthResponse: AuthResponse = {
    token: 'mock-jwt-token-123',
    expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    user: {
      id: 7,
      email: 'chef@example.com',
      displayName: 'Chef Marco',
      createdAt: new Date().toISOString()
    }
  };

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()
      ]
    });

    authService = TestBed.inject(AuthService);
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('persists session and updates signals on login', () => {
    expect(authService.isAuthenticated()).toBeFalse();

    authService.login({ email: 'chef@example.com', password: 'Password123!' }).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    req.flush(mockAuthResponse);

    expect(authService.isAuthenticated()).toBeTrue();
    expect(authService.currentUser()?.displayName).toBe('Chef Marco');
    expect(authService.getToken()).toBe('mock-jwt-token-123');
  });

  it('clears expired tokens automatically', () => {
    localStorage.setItem('rm_access_token', 'expired-token');
    localStorage.setItem('rm_token_expires', new Date(Date.now() - 10_000).toISOString());

    expect(authService.getToken()).toBeNull();
    expect(authService.isAuthenticated()).toBeFalse();
  });

  it('attaches Authorization Bearer header via authInterceptor', () => {
    authService.login({ email: 'chef@example.com', password: 'Password123!' }).subscribe();
    httpMock.expectOne(`${environment.apiUrl}/auth/login`).flush(mockAuthResponse);

    http.get(`${environment.apiUrl}/recipes`).subscribe();

    const protectedReq = httpMock.expectOne(`${environment.apiUrl}/recipes`);
    expect(protectedReq.request.headers.get('Authorization')).toBe('Bearer mock-jwt-token-123');
    protectedReq.flush([]);
  });

  it('logs out and redirects to /login on 401 Unauthorized from protected endpoints', () => {
    authService.login({ email: 'chef@example.com', password: 'Password123!' }).subscribe();
    httpMock.expectOne(`${environment.apiUrl}/auth/login`).flush(mockAuthResponse);

    http.get(`${environment.apiUrl}/recipes`).subscribe({ error: () => {} });

    const protectedReq = httpMock.expectOne(`${environment.apiUrl}/recipes`);
    protectedReq.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(authService.isAuthenticated()).toBeFalse();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});
