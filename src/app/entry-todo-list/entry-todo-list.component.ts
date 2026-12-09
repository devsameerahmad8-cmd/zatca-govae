import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

/**
 * Per-entry to-do list (staff only).
 *
 * Shown on the verification page after a new card entry is saved, and again
 * whenever the same record is reopened while logged in. Public visitors who
 * scan the QR never see it — the parent only renders this component when
 * the staff login flag is set.
 *
 * Ticks are saved in THIS browser only (localStorage, one key per card id:
 * `zatca-todo-<cardId>`). They are deliberately NOT written to Firestore:
 * the `cards` documents are the public verification records (readable by
 * anyone who scans a QR), so staff workflow state must not live in them,
 * and the Firestore rules deny every collection except `cards`.
 */
export interface TodoStep {
  text: string;
  /** Where the step's button goes: 'preview' (print-ready card), 'download' (same page, print), 'verify' (verification page). Null = no button. */
  action: 'preview' | 'download' | 'verify' | null;
  actionLabel: string;
}

@Component({
  selector: 'app-entry-todo-list',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './entry-todo-list.component.html',
  styleUrl: './entry-todo-list.component.css'
})
export class EntryTodoListComponent implements OnChanges {
  /** Card id from the URL (route param or ?id= token). Used as the storage key. */
  @Input() cardId: string | null = null;
  /** Title shown in the panel heading, e.g. the card title / owner name. */
  @Input() cardTitle = '';

  readonly steps: TodoStep[] = [
    {
      text: 'Check the entered details (name, vehicle type, card number, dates)',
      action: null,
      actionLabel: ''
    },
    {
      text: 'Preview the card (front and back)',
      action: 'preview',
      actionLabel: 'Preview card'
    },
    {
      text: 'Print / download the card',
      action: 'download',
      actionLabel: 'Download / print'
    },
    {
      text: 'Scan the QR code with your phone and check the verification page opens',
      action: 'verify',
      actionLabel: 'Open verification page'
    },
    {
      text: 'Check the verification result shows the right name, vehicle type and date',
      action: 'verify',
      actionLabel: 'Open verification page'
    }
  ];

  done: boolean[] = this.steps.map(() => false);

  ngOnChanges(): void {
    this.load();
  }

  private storageKey(): string | null {
    if (!this.cardId) return null;
    return `zatca-todo-${this.cardId}`;
  }

  private load(): void {
    const key = this.storageKey();
    this.done = this.steps.map(() => false);
    if (!key) return;
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      const saved = JSON.parse(raw) as unknown;
      if (Array.isArray(saved)) {
        this.done = this.steps.map((_, i) => saved[i] === true);
      }
    } catch {
      localStorage.removeItem(key);
    }
  }

  toggle(index: number): void {
    this.done[index] = !this.done[index];
    const key = this.storageKey();
    if (!key) return;
    try {
      localStorage.setItem(key, JSON.stringify(this.done));
    } catch {
      // Storage full/blocked — ticks just won't persist; nothing else breaks.
    }
  }

  get doneCount(): number {
    return this.done.filter(Boolean).length;
  }

  get allDone(): boolean {
    return this.steps.length > 0 && this.doneCount === this.steps.length;
  }
}
