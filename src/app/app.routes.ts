import { Routes } from '@angular/router';

import { VerificationCardComponent } from './verification-card/verification-card.component';
import { HomeComponent } from './home/home.component';
import { CardFormComponent } from './card-form/card-form.component';
import { SavedEntriesComponent } from './saved-entries/saved-entries.component';
import { PdfCardComponent } from './pdf-card/pdf-card.component';
import { LoginComponent } from './login/login.component';
import { authGuard, publicOrAuthGuard } from './auth.guard';

/**
 * Routes:
 *   'login'             - front-end-only login. Reachable ONLY by opening
 *                         /login directly (Sameer's own link). No button or
 *                         link anywhere on the site leads here, and no guard
 *                         redirects here either.
 *   ''                  - new default home page (green hero + service cards);
 *                         public, no login needed. With ?id=... it shows the
 *                         verification result instead, exactly as before.
 *   'verification/:id'  - public verification view for one saved Firestore card
 *   'form'               - hidden admin form (no UI links anywhere; reachable only by URL)
 *   'entries'            - staff-only list of saved entries in this browser
 *   'download'           - print-ready PDF replica (no card loaded until an id is given)
 *   'download/:id'       - print-ready PDF replica of one saved Firestore card
 * If you ever want to gate the form behind a password, add a CanActivate guard
 * to the 'form' route — but right now the obscurity *is* the access control.
 */
export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: '', component: HomeComponent, canActivate: [publicOrAuthGuard] },
  { path: 'verification/:id', component: VerificationCardComponent, canActivate: [publicOrAuthGuard] },
  { path: 'v/:id', component: VerificationCardComponent, canActivate: [publicOrAuthGuard] },
  { path: 'form', component: CardFormComponent, canActivate: [authGuard] },
  { path: 'entries', component: SavedEntriesComponent, canActivate: [authGuard] },
  { path: 'download', component: PdfCardComponent, canActivate: [authGuard] },
  { path: 'download/:id', component: PdfCardComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: '' }
];
