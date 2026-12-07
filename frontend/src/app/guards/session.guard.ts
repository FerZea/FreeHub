import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = () =>
  Boolean(inject(AuthService).user()) || inject(Router).createUrlTree(['/login']);

export const adminGuard: CanActivateFn = () => {
  const user = inject(AuthService).user();
  const router = inject(Router);

  if (!user) return router.createUrlTree(['/login']);
  return user.role === 'admin' || router.createUrlTree(['/home'], { queryParams: { access: 'admin' } });
};
