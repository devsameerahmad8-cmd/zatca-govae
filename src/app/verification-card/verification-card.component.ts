import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';

import { Firestore, doc, getDoc } from '@angular/fire/firestore';
import { CustomsCard } from '../card.service';

@Component({
  selector: 'app-verification-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './verification-card.component.html',
  styleUrl: './verification-card.component.css'
})
export class VerificationCardComponent {

  private route = inject(ActivatedRoute);
  private firestore = inject(Firestore);

  card: CustomsCard | null = null;

  constructor() {
    this.loadCard();
  }

  async loadCard() {
    const id = this.route.snapshot.paramMap.get('id');

    if (!id) return;

    const docRef = doc(this.firestore, 'cards', id);
    const snap = await getDoc(docRef);

    if (snap.exists()) {
      this.card = snap.data() as CustomsCard;
    } else {
      this.card = null;
      console.error('Card not found in Firebase');
    }
  }
}