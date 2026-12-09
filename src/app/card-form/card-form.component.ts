import { Component, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { take } from 'rxjs/operators';

import { CardService, CustomsCard } from '../card.service';
import { cardScanLink } from '../card-link';

interface FieldDef {
  name: keyof CustomsCard;
  label: string;
  type?: 'text' | 'textarea';
}

@Component({
  selector: 'app-card-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './card-form.component.html',
  styleUrl: './card-form.component.css'
})
export class CardFormComponent implements OnDestroy {
  private fb = inject(FormBuilder);
  private cardService = inject(CardService);
  private router = inject(Router);

  fields: FieldDef[] = [
    { name: 'cardTitle',         label: 'Card title' },
    { name: 'port',              label: 'Port' },
    { name: 'cardNumber',        label: 'Card number' },
    { name: 'date',              label: 'Date' },
    { name: 'vehicleType',       label: 'Vehicle type (shape)' },
    { name: 'status',            label: 'Vehicle status' },
    { name: 'makeYear',          label: 'Year of manufacture' },
    { name: 'capacity',          label: 'Load capacity' },
    { name: 'sourceCountry',     label: 'Country of manufacture' },
    { name: 'enginePower',       label: 'Engine power' },
    { name: 'baseNumber',        label: 'Base number' },
    { name: 'weight',            label: 'Weight' },
    { name: 'engineNumber',      label: 'Engine number' },
    { name: 'ownerName',         label: 'Importer / owner name' },
    { name: 'color',             label: 'Colour' },
    { name: 'declarationNumber', label: 'Customs declaration number' },
    { name: 'declarationDate',   label: 'Declaration date' },
    { name: 'nationality',       label: 'Owner nationality' },
    { name: 'address',           label: 'Owner address' },
    { name: 'plateNumber',       label: 'Temporary plate' },
    { name: 'notes',             label: 'Vehicle notes', type: 'textarea' },
    { name: 'customsFees',       label: 'Customs fees' },
    { name: 'customsFeesText',   label: 'Customs fees (in words)', type: 'textarea' },
    { name: 'trafficDirector',   label: 'Traffic director' },
    { name: 'importerName',      label: 'Importer name (signature)' },
    { name: 'copyNumber',        label: 'Copy number' },
    { name: 'printDate',         label: 'Print date' },
    { name: 'qrData',            label: 'QR code data (link/text)' }
  ];

  form = this.buildForm();
  toast: { message: string; kind: 'success' | 'error' } | null = null;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.cardService.card$.pipe(take(2)).subscribe(card => {
      if (card) {
        this.form.patchValue(card as unknown as Record<string, string>);
      }
    });
  }

  private buildForm() {
    const controls: Record<string, [string, unknown?]> = {};
    for (const f of this.fields) {
      controls[f.name] = ['', f.name === 'cardTitle' ? Validators.required : undefined];
    }
    return this.fb.group(controls);
  }

  private currentCard(): CustomsCard {
    return this.form.getRawValue() as unknown as CustomsCard;
  }

  ngOnDestroy(): void {
    this.clearToastTimer();
  }

  dismissToast(): void {
    this.toast = null;
    this.clearToastTimer();
  }

  private showToast(message: string, kind: 'success' | 'error'): void {
    this.toast = { message, kind };
    this.clearToastTimer();
    this.toastTimer = setTimeout(() => {
      this.toast = null;
      this.toastTimer = null;
    }, 4000);
  }

  private clearToastTimer(): void {
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
  }

  async save(): Promise<string | null> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.showToast('Please fill in the required fields before saving.', 'error');
      return null;
    }

    const updating = this.cardService.hasLocalCopy();
    const card = this.currentCard();
    const link = await cardScanLink(card);
    card.qrData = link;
    this.form.patchValue({ qrData: link });

    try {
      this.cardService.persist(card);
    } catch {
      this.showToast('Could not save the data. Please try again.', 'error');
      return null;
    }

    this.showToast(
      updating ? 'Data updated successfully.' : 'Data added successfully.',
      'success'
    );

    const key = new URL(link).searchParams.get('id');
    // Do NOT wait for the cloud write before returning: the Firestore
    // setDoc can hang for a long time when the network is slow or
    // unreachable, and the old code awaited it before navigating — so
    // after Save the user only saw the toast and nothing happened.
    // The card is already saved in this browser (persist above) and
    // registered for its QR link (cardScanLink), so the record page can
    // open it straight away. The cloud write runs in the background.
    this.cardService.publish(card, key).catch(() => undefined);
    console.log('Saved link:', link);
    return key;
  }

  /**
   * The big Save button: save the entry, then take Sameer straight to the
   * record page where the card and the to-do list are shown. It never just
   * shows a message and stops on the form.
   */
  async saveAndView(): Promise<void> {
    const id = await this.save();
    if (id) {
      await this.router.navigateByUrl(`/verification/${id}`);
    }
  }

  /**
   * The "To-do list" button: save the entry, then open the record page
   * scrolled straight to the to-do list.
   */
  async showTodoList(): Promise<void> {
    const id = await this.save();
    if (id) {
      await this.router.navigate(['/verification', id], { fragment: 'todo-list' });
    }
  }

  download(): void {
    this.cardService.download(this.currentCard());
  }

  reset(): void {
    if (!confirm('Reset to defaults from card-data.json? Local edits will be lost.')) {
      return;
    }
    this.cardService.reset();
    this.cardService.card$.pipe(take(2)).subscribe(card => {
      if (card) this.form.patchValue(card as unknown as Record<string, string>);
    });
  }
}