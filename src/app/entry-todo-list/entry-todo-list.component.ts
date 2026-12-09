import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

/**
 * Per-entry to-do list (staff only).
 *
 * Shown on the verification page after a new card entry is saved, and again
 * whenever the same record is reopened while logged in. Public visitors who
 * scan the QR never see it — the parent only renders this component when
 * the staff login flag is set.
 *
 * Ticks AND list edits are saved in THIS browser only (localStorage, one
 * key per card id: `zatca-todo-<cardId>`). They are deliberately NOT
 * written to Firestore: the `cards` documents are the public verification
 * records (readable by anyone who scans a QR), so staff workflow state
 * must not live in them, and the Firestore rules deny every collection
 * except `cards`.
 *
 * Stored shape: `{ done: boolean[], steps: TodoStep[] }`. Older saves that
 * only hold a boolean array are still read (steps fall back to defaults).
 */
export interface TodoStep {
  text: string;
  /** Where the step's button goes: 'preview' (print-ready card), 'download' (same page, print), 'verify' (verification page). Null = no button. */
  action: 'preview' | 'download' | 'verify' | null;
  actionLabel: string;
}

const DEFAULT_STEPS: TodoStep[] = [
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

function defaultSteps(): TodoStep[] {
  return DEFAULT_STEPS.map(s => ({ ...s }));
}

interface TodoSaved {
  done: boolean[];
  steps: TodoStep[];
}

@Component({
  selector: 'app-entry-todo-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './entry-todo-list.component.html',
  styleUrl: './entry-todo-list.component.css'
})
export class EntryTodoListComponent implements OnChanges {
  /** Card id from the URL (route param or ?id= token). Used as the storage key. */
  @Input() cardId: string | null = null;
  /** Title shown in the panel heading, e.g. the card title / owner name. */
  @Input() cardTitle = '';

  steps: TodoStep[] = defaultSteps();
  done: boolean[] = this.steps.map(() => false);

  /** Edit mode: step text can be changed, steps added or removed. */
  editing = false;

  ngOnChanges(): void {
    this.editing = false;
    this.load();
  }

  private storageKey(): string | null {
    if (!this.cardId) return null;
    return `zatca-todo-${this.cardId}`;
  }

  private load(): void {
    this.steps = defaultSteps();
    this.done = this.steps.map(() => false);
    const key = this.storageKey();
    if (!key) return;
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      const saved = JSON.parse(raw) as unknown;
      if (Array.isArray(saved)) {
        // Old format: ticks only.
        this.done = this.steps.map((_, i) => saved[i] === true);
        return;
      }
      const data = saved as Partial<TodoSaved>;
      if (Array.isArray(data.steps) && data.steps.length > 0) {
        this.steps = data.steps
          .filter(s => s && typeof s.text === 'string')
          .map(s => ({
            text: s.text,
            action: s.action === 'preview' || s.action === 'download' || s.action === 'verify' ? s.action : null,
            actionLabel: typeof s.actionLabel === 'string' ? s.actionLabel : ''
          }));
      }
      if (Array.isArray(data.done)) {
        this.done = this.steps.map((_, i) => data.done?.[i] === true);
      }
    } catch {
      localStorage.removeItem(key);
    }
  }

  /** Save ticks + steps to this browser. Called from the template on edit. */
  persist(): void {
    const key = this.storageKey();
    if (!key) return;
    try {
      const data: TodoSaved = { done: this.done, steps: this.steps };
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      // Storage full/blocked — ticks/edits just won't persist; nothing else breaks.
    }
  }

  toggle(index: number): void {
    this.done[index] = !this.done[index];
    this.persist();
  }

  /** Enter edit mode. */
  startEditing(): void {
    this.editing = true;
  }

  /** Leave edit mode, dropping any empty steps, then save. */
  finishEditing(): void {
    const kept: TodoStep[] = [];
    const keptDone: boolean[] = [];
    this.steps.forEach((step, i) => {
      if (step.text.trim()) {
        kept.push({ ...step, text: step.text.trim() });
        keptDone.push(this.done[i] === true);
      }
    });
    if (kept.length === 0) {
      // Never leave the list empty — restore the default steps.
      this.steps = defaultSteps();
      this.done = this.steps.map(() => false);
    } else {
      this.steps = kept;
      this.done = keptDone;
    }
    this.editing = false;
    this.persist();
  }

  /** Cancel editing and throw away unsaved text changes. */
  cancelEditing(): void {
    this.editing = false;
    this.load();
  }

  /** Add a new blank step at the end (tick starts unchecked). */
  addStep(): void {
    this.steps = [...this.steps, { text: '', action: null, actionLabel: '' }];
    this.done = [...this.done, false];
  }

  /** Remove one step (and its tick). */
  removeStep(index: number): void {
    this.steps = this.steps.filter((_, i) => i !== index);
    this.done = this.done.filter((_, i) => i !== index);
    this.persist();
  }

  /** Restore the original 5 steps (ticks are cleared too). */
  resetSteps(): void {
    this.steps = defaultSteps();
    this.done = this.steps.map(() => false);
    this.persist();
  }

  get doneCount(): number {
    return this.done.filter(Boolean).length;
  }

  get allDone(): boolean {
    return this.steps.length > 0 && this.doneCount === this.steps.length;
  }
}
