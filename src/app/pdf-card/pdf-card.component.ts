import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardService, CustomsCard } from '../card.service';

/**
 * Print-ready replica of the official ZATCA customs card (the PDF at /download).
 * Every value comes from CardService so the document is fully dynamic — edit the
 * data at /form (or assets/card-data.json) and it flows straight into this page.
 *
 * The "Print / Save as PDF" button calls window.print(); a body-level `pdf-mode`
 * class (added in ngOnInit) lets the global @media print rules strip the app
 * chrome so only the A4 sheet is sent to the printer / PDF.
 */
@Component({
  selector: 'app-pdf-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './pdf-card.component.html',
  styleUrl: './pdf-card.component.css'
})
export class PdfCardComponent implements OnInit, OnDestroy {
  private cardService = inject(CardService);
  card$ = this.cardService.card$;

  ngOnInit(): void {
    document.body.classList.add('pdf-mode');
  }

  ngOnDestroy(): void {
    document.body.classList.remove('pdf-mode');
  }

  print(): void {
    window.print();
  }

  /** QR image URL — encodes the card's qrData, or the verification page by default. */
  qrUrl(card: CustomsCard): string {
    const data = card.qrData?.trim() || `${location.origin}/`;
    return `https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=0&data=${encodeURIComponent(data)}`;
  }
}
