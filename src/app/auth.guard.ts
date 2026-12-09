import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from './auth.service';

/**
 * Blocks a route unless the user has logged in; otherwise sends them to the
 * home page — never to /login. Login is reachable only by opening /login
 * directly (Sameer's own link); no button, link or guard in the app leads
 * there.
 */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.isLoggedIn ? true : router.createUrlTree(['/']);
};

/**
 * The home page ('') is public: anyone can open it and verify a card without
 * logging in. A verification link (route param /verification/:id or query
 * param /?id=...) is likewise public. No branch of this guard redirects to
 * /login.
 */
export const publicOrAuthGuard: CanActivateFn = () => {
  return true;
};
