import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from './auth.service';

/** Blocks a route unless the user has logged in; otherwise sends them to /login. */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.isLoggedIn ? true : router.createUrlTree(['/login']);
};

/**
 * Allows the route when the user is logged in OR when the request carries a
 * card id (as a route param /verification/:id or a query param /?id=...).
 * This lets a scanned QR / shared verification link open publicly without a
 * login, while the bare landing page still requires authentication.
 */
export const publicOrAuthGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const id =
    route.paramMap.get('id') ?? route.queryParamMap.get('id');

  if (id || auth.isLoggedIn) {
    return true;
  }

  return router.createUrlTree(['/login']);
};
