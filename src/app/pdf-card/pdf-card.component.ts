import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';

import { Firestore, doc, getDoc } from '@angular/fire/firestore';
import { CustomsCard } from '../card.service';

@Component({
  selector: 'app-pdf-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './pdf-card.component.html',
  styleUrl: './pdf-card.component.css'
})
export class PdfCardComponent implements OnInit, OnDestroy {

  private firestore = inject(Firestore);
  private route = inject(ActivatedRoute);

  card: CustomsCard | null = null;
  qrData: string = '';

  ngOnInit(): void {
    document.body.classList.add('pdf-mode');
    this.loadCardFromFirebase();
  }

  ngOnDestroy(): void {
    document.body.classList.remove('pdf-mode');
  }

  // 🔥 FETCH DATA FROM FIREBASE
  async loadCardFromFirebase() {
    const id = this.route.snapshot.paramMap.get('id');

    if (!id) return;

    const docRef = doc(this.firestore, 'cards', id);
    const snap = await getDoc(docRef);

    if (snap.exists()) {
      this.card = snap.data() as CustomsCard;

      // QR should point to verification page
      this.qrData = `${location.origin}/verification/${id}`;
    }
  }

  print(): void {
    window.print();
  }

  // fallback (not used now but safe)
  qrUrl(): string {
    return `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(this.qrData)}`;
  }
}