import { Routes } from '@angular/router';

import { VerificationCardComponent } from './verification-card/verification-card.component';
import { CardFormComponent } from './card-form/card-form.component';
import { PdfCardComponent } from './pdf-card/pdf-card.component';

/**
 * Routes:
 *   ''                  - public verification landing (no card loaded until scanned)
 *   'verification/:id'  - public verification view for one saved Firestore card
 *   'form'               - hidden admin form (no UI links anywhere; reachable only by URL)
 *   'download'           - print-ready PDF replica (no card loaded until an id is given)
 *   'download/:id'       - print-ready PDF replica of one saved Firestore card
 * If you ever want to gate the form behind a password, add a CanActivate guard
 * to the 'form' route — but right now the obscurity *is* the access control.
 */
export const routes: Routes = [
  { path: '', component: VerificationCardComponent },
  { path: 'verification/:id', component: VerificationCardComponent },
  { path: 'form', component: CardFormComponent },
  { path: 'download', component: PdfCardComponent },
  { path: 'download/:id', component: PdfCardComponent },
  { path: '**', redirectTo: '' }
];
