import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';

import { Firestore, doc, getDoc } from '@angular/fire/firestore';
import { CardService, CustomsCard } from '../card.service';

import QRCodeStyling from 'qr-code-styling';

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
  private cardService = inject(CardService);
  private cardSub?: Subscription;

  card: CustomsCard | null = null;
  qrData: string = '';
  qrCode!: QRCodeStyling;
  ngOnInit(): void {
    document.body.classList.add('pdf-mode');
    this.loadCard();
  }

  ngOnDestroy(): void {
    document.body.classList.remove('pdf-mode');
    this.cardSub?.unsubscribe();
  }

  async loadCard() {
    const id = this.route.snapshot.paramMap.get('id');

    // No id in the URL — this is the generic print view, not a
    // scanned/shared download link, so fall back to the local
    // card-data.json / localStorage-backed card like the rest of the app.
    if (!id) {
      // QR carries the 'local' sentinel id so scanning it lands publicly on
      // '/?id=local' (the guard allows any id) and the landing view loads the
      // same local card instead of being bounced to /login.
      this.qrData = `${location.origin}/?id=local`;

this.cardSub = this.cardService.card$.subscribe(card => {
  this.card = card;

  setTimeout(() => {
    this.createQRCode();
  });
});
      return;
    }

    const docRef = doc(this.firestore, 'cards', id);
    const snap = await getDoc(docRef);

    if (snap.exists()) {
      this.card = snap.data() as CustomsCard;

      // QR points to the home page with the card id, so scanning it lands
      // on '/' directly and the landing view loads this card's saved data.
      this.qrData = `${location.origin}/?id=${id}`;
    }
  }

  print(): void {
    window.print();
  }

  createQRCode() {
  const container = document.getElementById('pdfQrCode');

  if (!container) {
    return;
  }

  container.innerHTML = '';

  this.qrCode = new QRCodeStyling({
    type: 'canvas',
    shape: 'square',

    width: 132,
    height: 132,

    data: this.qrData,   // <-- use your dynamic data

    margin: 0,

    qrOptions: {
      typeNumber: 14,
      mode: 'Byte',
      errorCorrectionLevel: 'H'
    },

    imageOptions: {
      saveAsBlob: true,
      hideBackgroundDots: true,
      imageSize: 0.4,
      margin: 0
    },

    dotsOptions: {
      type: 'square',
      color: '#2c1d62',
      roundSize: true
    },

    cornersSquareOptions: {
      type: 'square',
      color: '#2c1d62'
    },

    cornersDotOptions: {
      type: 'square',
      color: '#2a1b5f'
    },

    backgroundOptions: {
      color: '#ffffff',
      round: 0
    }
  });

  this.qrCode.append(container);
}

  // // fallback (not used now but safe)
  // qrUrl(): string {
  //   return `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(this.qrData)}`;
  // }
}