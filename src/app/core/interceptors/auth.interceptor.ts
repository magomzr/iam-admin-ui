import {
  HttpInterceptorFn,
  HttpRequest,
  HttpHandlerFn,
  HttpErrorResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { from, switchMap, catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Rutas públicas — no necesitan token
  const publicRoutes = ['/auth/login', '/auth/refresh', '/auth/register', '/auth/jwks'];
  const isPublic = publicRoutes.some((route) => req.url.includes(route));
  if (isPublic) return next(req);

  const token = authService.getAccessToken();

  // Sin token — redirigir a login
  if (!token) {
    router.navigate(['/login']);
    return throwError(() => new Error('No access token'));
  }

  // Token expirado — intentar refresh antes de continuar
  if (authService.isTokenExpired()) {
    return from(authService.refresh()).pipe(
      switchMap((success) => {
        if (!success) {
          router.navigate(['/login']);
          return throwError(() => new Error('Session expired'));
        }
        const freshToken = authService.getAccessToken()!;
        return next(addToken(req, freshToken));
      }),
    );
  }

  return next(addToken(req, token)).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401) {
        authService.logout();
      }
      return throwError(() => err);
    }),
  );
};

function addToken(req: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
  return req.clone({
    setHeaders: { Authorization: `Bearer ${token}` },
  });
}
