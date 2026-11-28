import { Component, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';

import { Firestore, doc, getDoc } from '@angular/fire/firestore';
import { CardService, CustomsCard } from '../card.service';
import { cardFromToken } from '../card-link';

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

    // A scanned key opens this same home page. Use that card only —
    // never the card currently saved in this browser.
    if (id && id !== 'local' && id !== 'form') {
      const saved = cardFromToken(id);
      if (saved) {
        this.card = saved;
        return;
      }

      try {
        const snap = await getDoc(doc(this.firestore, 'cards', id));
        this.card = snap.exists() ? (snap.data() as CustomsCard) : null;
      } catch (error) {
        console.error(' Firebase load error:', error);
        this.card = null;
      }
      return;
    }

    this.cardSub = this.cardService.card$.subscribe(card => (this.card = card));
  }

  ngOnDestroy(): void {
    this.cardSub?.unsubscribe();
  }
}