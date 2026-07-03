import { Injectable } from '@angular/core';

/**
 * Front-end-only auth. There is no backend: the single valid credential pair
 * is hard-coded below and login state is kept in sessionStorage so it survives
 * a page refresh but clears when the tab/browser is closed.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private static readonly EMAIL = 'zetca.services@gmail.com';
  private static readonly PASSWORD = 'zetca@services#892';
  private static readonly KEY = 'zatca-auth';

  /** True once the correct credentials have been entered this session. */
  get isLoggedIn(): boolean {
    return sessionStorage.getItem(AuthService.KEY) === 'true';
  }

  /** Validate credentials; on success persist the flag and return true. */
  login(email: string, password: string): boolean {
    const ok =
      email.trim().toLowerCase() === AuthService.EMAIL &&
      password === AuthService.PASSWORD;

    if (ok) {
      sessionStorage.setItem(AuthService.KEY, 'true');
    }
    return ok;
  }
}
