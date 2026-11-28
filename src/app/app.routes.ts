import { Routes } from '@angular/router';

import { VerificationCardComponent } from './verification-card/verification-card.component';
import { CardFormComponent } from './card-form/card-form.component';
import { PdfCardComponent } from './pdf-card/pdf-card.component';
import { LoginComponent } from './login/login.component';
import { authGuard, publicOrAuthGuard } from './auth.guard';

/**
 * Routes:
 *   'login'             - front-end-only login (default landing until authenticated)
 *   ''                  - verification page; public when ?id= is the 272-character card key
 *   'verification/:id'  - public verification view for one saved Firestore card
 *   'form'               - hidden admin form (no UI links anywhere; reachable only by URL)
 *   'download'           - print-ready PDF replica (no card loaded until an id is given)
 *   'download/:id'       - print-ready PDF replica of one saved Firestore card
 * If you ever want to gate the form behind a password, add a CanActivate guard
 * to the 'form' route — but right now the obscurity *is* the access control.
 */
export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: '', component: VerificationCardComponent, canActivate: [publicOrAuthGuard] },
  { path: 'verification/:id', component: VerificationCardComponent, canActivate: [publicOrAuthGuard] },
  { path: 'v/:id', component: VerificationCardComponent, canActivate: [publicOrAuthGuard] },
  { path: 'form', component: CardFormComponent, canActivate: [authGuard] },
  { path: 'download', component: PdfCardComponent, canActivate: [authGuard] },
  { path: 'download/:id', component: PdfCardComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: '' }
];
