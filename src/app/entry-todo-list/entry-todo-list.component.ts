import { Component, Input, OnChanges, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';

import { CustomsCard } from '../card.service';
import { refreshSavedEntryMeta } from '../card-link';
import {
  clearLocalCardCopy,
  readLocalCardCopy,
  writeLocalCardCopy
} from '../local-card-copy';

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

/**
 * The saved entry's data fields, in English, for the staff Edit data
 * view (and the read-only view shown after saving). Same fields and labels as the new-entry form (minus the QR
 * link itself, which is not entry data and is never edited here).
 */
interface DataField {
  name: keyof CustomsCard;
  label: string;
  type?: 'text' | 'textarea';
}

const DATA_FIELDS: DataField[] = [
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
  { name: 'printDate',         label: 'Print date' }
];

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
  private route = inject(ActivatedRoute);

  /** Card id from the URL (route param or ?id= token). Used as the storage key. */
  @Input() cardId: string | null = null;
  /** Title shown in the panel heading, e.g. the card title / owner name. */
  @Input() cardTitle = '';
  /**
   * The saved entry as shown on the record page (the public record).
   * Only used to seed the staff-only editable copy the first time Edit
   * data is opened — the record itself is never changed here.
   */
  @Input() card: CustomsCard | null = null;

  steps: TodoStep[] = defaultSteps();
  done: boolean[] = this.steps.map(() => false);

  /** Edit mode: step text can be changed, steps added or removed. */
  editing = false;

  // ---- Staff Read / Edit data (saved entry data, this device only) ----

  /** Fields shown in the Read view and the Edit data form. */
  readonly dataFields = DATA_FIELDS;

  /** Read view open: shows the saved entry's data in English. */
  reading = false;
  /** Edit data form open: change the saved entry's data. */
  editingData = false;

  /**
   * The staff-edited copy of this entry (this browser only). Null until
   * staff first open Read or Edit data — then it is seeded from `card`.
   * The verification result NEVER reads this copy.
   */
  localCard: CustomsCard | null = null;

  /** Working copy for the Edit data form; saved only on Save. */
  editDraft: CustomsCard | null = null;

  /** Short confirmation shown after saving a data edit. */
  dataNote = '';

  ngOnChanges(): void {
    this.editing = false;
    this.load();
    // The Saved entries page links here with fragment 'edit-entry' so the
    // Edit button opens the editable saved-data form straight away.
    // ('read-entry' is kept as an alias for any older link.)
    if (this.route.snapshot.fragment === 'edit-entry' || this.route.snapshot.fragment === 'read-entry') {
      this.startDataEdit();
    }
  }

  /** The entry data the Read view shows: the edited copy, else the record. */
  get readCard(): CustomsCard | null {
    return this.localCard ?? this.card;
  }

  /** True once staff have edited this entry's data on this device. */
  get hasLocalEdits(): boolean {
    return this.localCard !== null;
  }

  /**
   * Seed the staff-only copy from the displayed record, the first time it
   * is needed. If an edited copy is already stored on this device, use
   * that — never re-seed over it, or a previous edit would be lost the
   * next time Edit data is opened after a reload.
   */
  private ensureLocalCopy(): CustomsCard | null {
    if (this.localCard) return this.localCard;
    const stored = readLocalCardCopy(this.cardId);
    if (stored) {
      this.localCard = stored;
      return stored;
    }
    if (!this.card) return null;
    const copy: CustomsCard = { ...this.card };
    writeLocalCardCopy(this.cardId, copy);
    this.localCard = copy;
    return copy;
  }

  /** Open the Read view for this saved entry's data. */
  openRead(): void {
    if (this.card) {
      this.localCard = readLocalCardCopy(this.cardId) ?? this.localCard;
      this.ensureLocalCopy();
    }
    this.reading = true;
    this.editingData = false;
    this.editing = false;
    this.dataNote = '';
  }

  /** Close the Read view and go back to the to-do steps. */
  closeRead(): void {
    this.reading = false;
    this.dataNote = '';
  }

  /** Open the Edit data form for this saved entry. */
  startDataEdit(): void {
    const copy = this.ensureLocalCopy() ?? this.readCard;
    if (!copy) return;
    this.editDraft = { ...copy };
    this.editingData = true;
    this.reading = false;
    this.editing = false;
    this.dataNote = '';
  }

  /**
   * Save the edited data — this browser only. It updates the staff copy
   * and the Saved entries list row, and nothing else: not Firestore, not
   * the saved record, not the QR link, not the public verification result.
   */
  saveDataEdit(): void {
    if (!this.editDraft) return;
    const saved: CustomsCard = { ...this.editDraft };
    writeLocalCardCopy(this.cardId, saved);
    this.localCard = saved;
    if (this.cardId) {
      refreshSavedEntryMeta(this.cardId, saved);
    }
    this.editDraft = null;
    this.editingData = false;
    this.reading = true;
    this.dataNote = 'Saved on this device only. The public verification result and the QR code are not changed.';
  }

  /**
   * The "To-do list" button next to Save data: save the edited data
   * first (same device-only save as Save data), then jump straight to
   * the to-do steps. The button is always there, next to Save data —
   * the form never shows Save data on its own.
   */
  saveDataAndShowTodo(): void {
    if (!this.editDraft) return;
    const saved: CustomsCard = { ...this.editDraft };
    writeLocalCardCopy(this.cardId, saved);
    this.localCard = saved;
    if (this.cardId) {
      refreshSavedEntryMeta(this.cardId, saved);
    }
    this.editDraft = null;
    this.editingData = false;
    this.reading = false;
    this.dataNote = '';
  }

  /** Cancel editing the data and throw the draft away. */
  cancelDataEdit(): void {
    this.editDraft = null;
    this.editingData = false;
    this.dataNote = '';
  }

  /**
   * Throw the staff-edited copy away; Read shows the saved entry again.
   * The saved record itself was never changed, so nothing is lost there.
   */
  discardLocalEdits(): void {
    clearLocalCardCopy(this.cardId);
    this.localCard = null;
    this.dataNote = 'Your edits on this device were discarded. Showing the saved entry again.';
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
