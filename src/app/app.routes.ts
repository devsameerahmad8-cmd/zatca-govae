import { Routes } from '@angular/router';

import { VerificationCardComponent } from './verification-card/verification-card.component';
import { CardFormComponent } from './card-form/card-form.component';
import { PdfCardComponent } from './pdf-card/pdf-card.component';

/**
 * Routes:
 *   ''         - public verification view
 *   'form'     - hidden admin form (no UI links anywhere; reachable only by URL)
 *   'download' - print-ready PDF replica of the official customs card
 * If you ever want to gate the form behind a password, add a CanActivate guard
 * to the 'form' route — but right now the obscurity *is* the access control.
 */
export const routes: Routes = [
  { path: '', component: VerificationCardComponent },
  { path: 'form', component: CardFormComponent },
  { path: 'download', component: PdfCardComponent },
  { path: '**', redirectTo: '' }
];
