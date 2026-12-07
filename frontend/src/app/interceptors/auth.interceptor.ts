import { HttpContextToken, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';

import { AuthService } from '../services/auth.service';

export const HANDLE_EXPIRED_SESSION = new HttpContextToken(() => false);

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.token();

  if (!token || !request.url.startsWith('/api/') ||
      request.url === '/api/auth/login' || request.url === '/api/auth/register') {
    return next(request);
  }

  return next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    tap({
      error: (error) => {
        if (error.status === 401 && auth.token() === token) {
          auth.logout();
          if (request.url !== '/api/auth/me' && !request.context.get(HANDLE_EXPIRED_SESSION)) {
            router.navigate(['/login']);
          }
        }
      },
    }),
  );
};
