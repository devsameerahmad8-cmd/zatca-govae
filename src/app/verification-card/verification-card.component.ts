import { Component, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';

import { Firestore, doc, getDoc } from '@angular/fire/firestore';
import { CardService, CustomsCard } from '../card.service';

@Component({
  selector: 'app-verification-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './verification-card.component.html',
  styleUrl: './verification-card.component.css'
})
export class VerificationCardComponent implements OnDestroy {

  private route = inject(ActivatedRoute);
  private firestore = inject(Firestore);
  private cardService = inject(CardService);
  private cardSub?: Subscription;

  card: CustomsCard | null = null;

  constructor() {
    this.loadCard();
  }

  async loadCard() {
    // Accept the id either as a route param (/verification/:id) or as a
    // query param on the home page (/?id=...) — the PDF QR code uses the
    // latter so scanning it lands on '/' directly with the card loaded.
    const id =
      this.route.snapshot.paramMap.get('id') ??
      this.route.snapshot.queryParamMap.get('id');

    // No id in the URL — this is the generic landing page, not a
    // scanned/shared verification link, so fall back to the local
    // card-data.json / localStorage-backed card like the rest of the app.
    if (!id) {
      this.cardSub = this.cardService.card$.subscribe(card => (this.card = card));
      return;
    }

    const docRef = doc(this.firestore, 'cards', id);
    const snap = await getDoc(docRef);

    if (snap.exists()) {
      this.card = snap.data() as CustomsCard;
    } else {
      this.card = null;
      console.error('Card not found in Firebase');
    }
  }

  ngOnDestroy(): void {
    this.cardSub?.unsubscribe();
  }
}